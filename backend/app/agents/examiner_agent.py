from typing import Dict, List
from app.agents.llm_client import llm_client
from app.schemas.schemas import AnswerEvaluation


class ExaminerAgent:
    """
    Maintains the authoritative, Socratic university examiner persona.
    Never gives away the full answer before the student responds; bridges evaluations
    into the next probing question naturally.
    """

    async def compose_examiner_reply(
        self,
        evaluation: AnswerEvaluation,
        next_question: str,
        is_final: bool,
        difficulty_changed_to: str = "",
    ) -> str:
        if is_final:
            return (
                f"{evaluation.examiner_feedback} "
                "That concludes our examination. I am compiling your full conceptual evaluation report now."
            )

        transition_note = ""
        if difficulty_changed_to:
            transition_note = f" (Adjusting examination rigor to {difficulty_changed_to}.)"

        return f"{evaluation.examiner_feedback}{transition_note}\n\nNext question: {next_question}"


class ReportGenerationAgent:
    """
    Synthesizes the final comprehensive viva report with 4 core sub-scores,
    strongest/weakest concepts, misconceptions, and revision recommendations.
    """

    async def generate_report(
        self,
        subject: str,
        topic: str,
        questions_data: List[Dict],
    ) -> Dict:
        if not questions_data:
            return {
                "overall_score": 0.0,
                "conceptual_accuracy": 0.0,
                "technical_depth": 0.0,
                "reasoning_ability": 0.0,
                "communication_score": 0.0,
                "strongest_concepts": [],
                "weakest_concepts": [],
                "misconceptions_detected": [],
                "suggested_topics_to_revise": [topic],
                "recommended_next_viva": {"subject": subject, "topic": topic, "difficulty": "Beginner"},
                "executive_summary": "No questions were answered in this session.",
            }

        scores = [q["score"] for q in questions_data if q.get("score") is not None]
        overall = round(sum(scores) / len(scores), 1) if scores else 0.0

        conceptual_vals, tech_vals, depth_vals, reason_vals, comm_vals = [], [], [], [], []
        concept_scores: Dict[str, List[float]] = {}
        misconceptions: List[str] = []

        for item in questions_data:
            ev = item.get("evaluation") or {}
            dims = ev.get("dimensions") or {}
            if dims:
                conceptual_vals.append(dims.get("conceptual_understanding", item.get("score", 0)))
                tech_vals.append(dims.get("technical_accuracy", item.get("score", 0)))
                depth_vals.append(dims.get("depth_of_explanation", item.get("score", 0)))
                reason_vals.append(dims.get("logical_reasoning", item.get("score", 0)))
                comm_vals.append(dims.get("clarity_of_communication", item.get("score", 0)))

            concept = item.get("concept", topic)
            if item.get("score") is not None:
                concept_scores.setdefault(concept, []).append(item["score"])

            for m in ev.get("misconceptions", []):
                if m and m not in misconceptions:
                    misconceptions.append(m)

        avg = lambda arr: round(sum(arr) / len(arr), 1) if arr else overall

        concept_avgs = sorted(
            [(c, round(sum(v) / len(v), 1)) for c, v in concept_scores.items()],
            key=lambda x: x[1],
            reverse=True,
        )
        strongest = [c for c, s in concept_avgs if s >= 70][:3]
        weakest = [c for c, s in reversed(concept_avgs) if s < 70][:3]

        conceptual_accuracy = round((avg(conceptual_vals) + avg(tech_vals)) / 2, 1)
        technical_depth = avg(depth_vals)
        reasoning_ability = avg(reason_vals)
        communication_score = avg(comm_vals)

        next_diff = "Advanced" if overall >= 80 else ("Intermediate" if overall >= 55 else "Beginner")
        summary = (
            f"Candidate achieved an overall understanding score of {overall}/100 in {subject} ({topic}). "
            + (
                f"Demonstrated solid command of {', '.join(strongest)}. "
                if strongest
                else ""
            )
            + (
                f"Priority revision is recommended for {', '.join(weakest)}."
                if weakest
                else "Performance was balanced across all tested concepts."
            )
        )

        # Optional LLM polish for executive summary
        llm_summary = await llm_client.generate_json(
            "Summarize a viva examination concisely. Return JSON: {\"executive_summary\": \"...\"}",
            f"Subject: {subject}, Topic: {topic}, Overall: {overall}, Strongest: {strongest}, Weakest: {weakest}, Misconceptions: {misconceptions}",
            temperature=0.3,
        )
        if llm_summary and isinstance(llm_summary.get("executive_summary"), str):
            summary = llm_summary["executive_summary"]

        return {
            "overall_score": overall,
            "conceptual_accuracy": conceptual_accuracy,
            "technical_depth": technical_depth,
            "reasoning_ability": reasoning_ability,
            "communication_score": communication_score,
            "strongest_concepts": strongest,
            "weakest_concepts": weakest,
            "misconceptions_detected": misconceptions,
            "suggested_topics_to_revise": weakest if weakest else [f"Advanced edge cases in {topic}"],
            "recommended_next_viva": {
                "subject": subject,
                "topic": weakest[0] if weakest else f"Advanced {topic}",
                "difficulty": next_diff,
            },
            "executive_summary": summary,
        }


examiner_agent = ExaminerAgent()
report_agent = ReportGenerationAgent()

