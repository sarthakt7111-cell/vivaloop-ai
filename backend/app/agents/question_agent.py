import random
from typing import Dict, List, Optional
from app.agents.llm_client import llm_client
from app.schemas.schemas import GeneratedQuestion

DIFFICULTY_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"]

# Curated concept & question bank for rich Demo Mode when no external LLM key is configured.
CURATED_QUESTION_BANK: Dict[str, List[Dict[str, str]]] = {
    "REST APIs & Backend Architecture": [
        {
            "concept": "HTTP Methods & Semantics",
            "difficulty": "Beginner",
            "question": "Explain how a REST API works and what distinguishes idempotent HTTP methods like GET and PUT from POST.",
        },
        {
            "concept": "Idempotency & Duplicate Requests",
            "difficulty": "Intermediate",
            "question": "Suppose a client sends the exact same POST payment request twice due to a network timeout. What could happen, and how would you design the API to handle duplicate requests safely?",
        },
        {
            "concept": "Statelessness & Authentication",
            "difficulty": "Intermediate",
            "question": "Why is statelessness a core constraint of REST, and what trade-offs arise when scaling JWT-based authentication across distributed microservices?",
        },
        {
            "concept": "Rate Limiting & Backpressure",
            "difficulty": "Advanced",
            "question": "Design a distributed rate-limiting strategy for a high-throughput API gateway. How do token bucket and sliding window algorithms compare under bursty traffic?",
        },
        {
            "concept": "Eventual Consistency & Caching",
            "difficulty": "Expert",
            "question": "When introducing a read-through cache in front of a primary database, how do you prevent cache stampedes and stale reads during concurrent writes?",
        },
    ],
    "Data Structures & Algorithms": [
        {
            "concept": "Hash Tables & Collisions",
            "difficulty": "Beginner",
            "question": "How does a hash table achieve O(1) average lookup time, and what happens to its performance under adversarial hash collisions?",
        },
        {
            "concept": "Trees vs Graphs",
            "difficulty": "Intermediate",
            "question": "When would you choose a balanced binary search tree over a hash map, even though a hash map offers faster average lookups?",
        },
        {
            "concept": "Dynamic Programming",
            "difficulty": "Intermediate",
            "question": "What two properties must a problem exhibit for dynamic programming to apply, and how do memoization and tabulation differ in space and stack behavior?",
        },
        {
            "concept": "Graph Traversal & Shortest Path",
            "difficulty": "Advanced",
            "question": "Why does Dijkstra's algorithm fail with negative edge weights, and how does Bellman-Ford detect negative cycles?",
        },
        {
            "concept": "Amortized Analysis",
            "difficulty": "Expert",
            "question": "Explain amortized O(1) insertion in dynamic arrays using the potential method, and describe a scenario where worst-case latency still matters.",
        },
    ],
    "Machine Learning & Neural Networks": [
        {
            "concept": "Bias-Variance Tradeoff",
            "difficulty": "Beginner",
            "question": "Explain the bias-variance tradeoff in supervised learning. How do you diagnose high bias versus high variance from training and validation curves?",
        },
        {
            "concept": "Gradient Descent & Optimization",
            "difficulty": "Intermediate",
            "question": "Why does Adam often converge faster than vanilla SGD on deep networks, and in what regimes can SGD with momentum generalize better?",
        },
        {
            "concept": "Attention & Transformers",
            "difficulty": "Advanced",
            "question": "In scaled dot-product attention, why do we divide by the square root of the key dimension, and what is the computational bottleneck for long sequences?",
        },
        {
            "concept": "Regularization & Generalization",
            "difficulty": "Intermediate",
            "question": "How do L1 and L2 regularization geometrically affect model weights, and why does L1 encourage sparsity?",
        },
        {
            "concept": "Retrieval-Augmented Generation",
            "difficulty": "Expert",
            "question": "How would you evaluate and mitigate hallucination in a production RAG pipeline when retrieved chunks contain partially contradictory facts?",
        },
    ],
    "Operating Systems & Concurrency": [
        {
            "concept": "Processes vs Threads",
            "difficulty": "Beginner",
            "question": "What resources are shared among threads of the same process versus isolated across separate processes, and why is context switching between threads cheaper?",
        },
        {
            "concept": "Deadlocks & Synchronization",
            "difficulty": "Intermediate",
            "question": "State the four Coffman conditions required for a deadlock, and explain a practical lock-ordering strategy to prevent one.",
        },
        {
            "concept": "Virtual Memory & Paging",
            "difficulty": "Intermediate",
            "question": "How does a TLB speed up virtual-to-physical address translation, and what happens during a page fault?",
        },
        {
            "concept": "Lock-Free Concurrency",
            "difficulty": "Advanced",
            "question": "Explain how Compare-And-Swap (CAS) enables lock-free data structures and describe the ABA problem.",
        },
        {
            "concept": "CPU Scheduling & Starvation",
            "difficulty": "Expert",
            "question": "Compare Completely Fair Scheduler (CFS) virtual runtime accounting with multi-level feedback queues under mixed I/O-bound and CPU-bound workloads.",
        },
    ],
    "Database Internals & SQL": [
        {
            "concept": "ACID & Transactions",
            "difficulty": "Beginner",
            "question": "Explain what Isolation means in ACID transactions and how dirty reads differ from phantom reads.",
        },
        {
            "concept": "B-Tree Indexing",
            "difficulty": "Intermediate",
            "question": "Why do relational databases favor B+Trees over binary search trees for disk-based indexes, and when can an index hurt write throughput?",
        },
        {
            "concept": "MVCC & Concurrency Control",
            "difficulty": "Advanced",
            "question": "How does Multi-Version Concurrency Control (MVCC) allow readers and writers to operate concurrently without blocking each other?",
        },
        {
            "concept": "Query Optimization",
            "difficulty": "Intermediate",
            "question": "When would a query planner choose a sequential scan over an index scan even when an index exists on the filtered column?",
        },
        {
            "concept": "Distributed Consensus & Sharding",
            "difficulty": "Expert",
            "question": "Compare hash-based sharding and range-based sharding for a globally distributed database experiencing hot-key skew.",
        },
    ],
}


class QuestionGenerationAgent:
    """
    Generates non-redundant, difficulty-calibrated examination questions grounded
    in the selected topic and optional RAG source chunks.
    """

    async def generate_question(
        self,
        subject: str,
        topic: str,
        difficulty: str,
        question_style: str,
        asked_questions: List[str],
        tested_concepts: List[str],
        source_chunks: Optional[List[str]] = None,
        extracted_concepts: Optional[List[str]] = None,
    ) -> GeneratedQuestion:
        context_block = "\n---\n".join(source_chunks[:3]) if source_chunks else "No external document provided; test core domain principles."

        system_prompt = (
            "You are an expert university viva and technical interview question designer. "
            "Generate ONE rigorous, open-ended question that tests deep conceptual understanding rather than rote memorization. "
            "Never repeat previously asked questions. Return strict JSON with keys: "
            "question, concept, difficulty, question_type ('primary'), examiner_context."
        )
        user_prompt = (
            f"Subject: {subject}\n"
            f"Topic: {topic}\n"
            f"Target Difficulty: {difficulty}\n"
            f"Question Style: {question_style}\n"
            f"Previously Asked Questions (do NOT repeat): {asked_questions}\n"
            f"Already Tested Concepts: {tested_concepts}\n"
            f"Candidate Concepts from Material: {extracted_concepts or []}\n"
            f"Source Material Context:\n{context_block}\n"
        )

        llm_result = await llm_client.generate_json(system_prompt, user_prompt, GeneratedQuestion, temperature=0.4)
        if llm_result and "question" in llm_result:
            return GeneratedQuestion(
                question=llm_result["question"],
                concept=llm_result.get("concept", topic),
                difficulty=llm_result.get("difficulty", difficulty)
                if llm_result.get("difficulty") in DIFFICULTY_LEVELS
                else difficulty,
                question_type="primary",
                examiner_context=llm_result.get("examiner_context"),
            )

        return self._demo_generate(
            subject=subject,
            topic=topic,
            difficulty=difficulty,
            question_style=question_style,
            asked_questions=asked_questions,
            tested_concepts=tested_concepts,
            source_chunks=source_chunks,
            extracted_concepts=extracted_concepts,
        )

    def _demo_generate(
        self,
        subject: str,
        topic: str,
        difficulty: str,
        question_style: str,
        asked_questions: List[str],
        tested_concepts: List[str],
        source_chunks: Optional[List[str]],
        extracted_concepts: Optional[List[str]],
    ) -> GeneratedQuestion:
        asked_set = {q.lower().strip() for q in asked_questions}

        # 1. Check curated bank for matching subject or topic
        for bank_key, items in CURATED_QUESTION_BANK.items():
            if bank_key.lower() in subject.lower() or bank_key.lower() in topic.lower() or any(
                kw in (subject + " " + topic).lower()
                for kw in bank_key.lower().split()
                if len(kw) > 3
            ):
                candidates = [i for i in items if i["question"].lower().strip() not in asked_set]
                diff_matches = [i for i in candidates if i["difficulty"] == difficulty]
                chosen = (diff_matches or candidates or items)[0]
                return GeneratedQuestion(
                    question=chosen["question"],
                    concept=chosen["concept"],
                    difficulty=difficulty,
                    question_type="primary",
                    examiner_context=f"Demo Bank ({bank_key})",
                )

        # 2. Grounded generation from uploaded study material / notes
        if source_chunks and extracted_concepts:
            untested = [c for c in extracted_concepts if c not in tested_concepts]
            concept = untested[0] if untested else random.choice(extracted_concepts)
            templates = {
                "Beginner": f"In the context of {topic}, explain the core mechanism behind {concept} in your own words and why it matters.",
                "Intermediate": f"How does {concept} interact with other components in {topic}? Walk through a concrete example and highlight one common pitfall.",
                "Advanced": f"Analyze the trade-offs of {concept} within {topic}. Under what edge cases or constraints does its standard assumption break down?",
                "Expert": f"If you had to redesign a system around {concept} in {topic} for high scale or strict reliability, what architectural changes would you make and why?",
            }
            return GeneratedQuestion(
                question=templates.get(difficulty, templates["Intermediate"]),
                concept=concept,
                difficulty=difficulty,
                question_type="primary",
                examiner_context="Source-grounded concept probe",
            )

        # 3. General rigorous topic-based generation
        angle_map = {
            "Conceptual": [
                f"What is the foundational principle behind {topic} in {subject}, and what problem would remain unsolved without it?",
                f"Compare two competing approaches or mental models within {topic}. When does one outperform the other?",
                f"Explain a subtle misconception learners often have about {topic}, and demonstrate why it is flawed.",
            ],
            "Practical": [
                f"Walk through how you would apply {topic} to solve a real-world {subject} problem from scratch, including key failure modes.",
                f"Suppose your implementation of {topic} behaves correctly on small inputs but degrades in production. How would you diagnose the root cause?",
            ],
            "Analytical": [
                f"Analyze the key assumptions and invariants required for {topic} to work reliably in {subject}.",
                f"What happens when one of the core constraints of {topic} is violated? Trace the downstream effects.",
            ],
            "Interview-style": [
                f"Imagine you are explaining {topic} to a senior engineer reviewing your design. How would you justify your approach and its trade-offs?",
                f"Given a sudden 10x increase in scale or complexity, how does {topic} in {subject} adapt or break?",
            ],
        }
        pool = angle_map.get(question_style, angle_map["Conceptual"])
        unused = [q for q in pool if q.lower().strip() not in asked_set]
        question_text = unused[0] if unused else f"[{difficulty}] Deepen your analysis of {topic}: how do edge cases and trade-offs shape real-world decisions?"
        return GeneratedQuestion(
            question=question_text,
            concept=f"{topic} ({question_style})",
            difficulty=difficulty,
            question_type="primary",
            examiner_context="Topic-grounded adaptive prompt",
        )


question_agent = QuestionGenerationAgent()

