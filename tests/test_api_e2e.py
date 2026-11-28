import unittest
from fastapi.testclient import TestClient
from app.main import app


class VivaLoopE2ETest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["service"], "VivaLoop API")

    def test_full_viva_lifecycle_and_knowledge_map(self):
        # 1. Start Demo Session
        auth_resp = self.client.post("/api/auth/demo-session")
        self.assertEqual(auth_resp.status_code, 200)
        token = auth_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Upload text study material
        mat_resp = self.client.post(
            "/api/materials/text",
            headers=headers,
            json={
                "title": "Distributed Consensus Notes",
                "content": (
                    "Raft achieves consensus through leader election and log replication. "
                    "A leader must receive heartbeats from a majority quorum to prevent split-brain."
                ),
                "source_type": "notes",
            },
        )
        self.assertEqual(mat_resp.status_code, 200)
        material_id = mat_resp.json()["id"]

        # 3. Create Viva Session
        create_resp = self.client.post(
            "/api/viva/sessions",
            headers=headers,
            json={
                "subject": "Distributed Systems",
                "topic": "Raft Consensus",
                "difficulty": "Intermediate",
                "duration": 10,
                "question_style": "Conceptual",
                "mode": "Text",
                "total_questions": 2,
                "adaptive_difficulty": True,
                "material_id": material_id,
            },
        )
        self.assertEqual(create_resp.status_code, 200)
        session = create_resp.json()
        session_id = session["id"]
        q1_id = session["questions"][0]["id"]

        # 4. Submit Answer 1
        a1_resp = self.client.post(
            f"/api/viva/sessions/{session_id}/answer",
            headers=headers,
            json={
                "question_id": q1_id,
                "transcript": "Raft elects a single leader using randomized election timeouts and requires a majority quorum so two leaders cannot commit conflicting entries.",
                "elapsed_seconds": 30,
            },
        )
        self.assertEqual(a1_resp.status_code, 200)
        a1_data = a1_resp.json()
        self.assertFalse(a1_data["session_completed"])
        self.assertIsNotNone(a1_data["next_question"])
        q2_id = a1_data["next_question"]["id"]

        # 5. Submit Answer 2 -> completes session
        a2_resp = self.client.post(
            f"/api/viva/sessions/{session_id}/answer",
            headers=headers,
            json={
                "question_id": q2_id,
                "transcript": "If a network partition isolates the old leader, it cannot reach a majority quorum so its writes stall while the majority side elects a new leader.",
                "elapsed_seconds": 75,
            },
        )
        self.assertEqual(a2_resp.status_code, 200)
        self.assertTrue(a2_resp.json()["session_completed"])

        # 6. Verify Dashboard & Knowledge Map
        dash_resp = self.client.get("/api/dashboard/summary", headers=headers)
        self.assertEqual(dash_resp.status_code, 200)
        self.assertGreaterEqual(dash_resp.json()["total_sessions"], 1)

        km_resp = self.client.get("/api/knowledge-map", headers=headers)
        self.assertEqual(km_resp.status_code, 200)
        self.assertGreaterEqual(len(km_resp.json()), 1)


if __name__ == "__main__":
    unittest.main()
