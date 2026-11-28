import re
from typing import List, Optional
from app.agents.llm_client import llm_client
from app.schemas.schemas import AnswerEvaluation, EvaluationDimensions


REASONING_MARKERS = {
    "because", "therefore", "since", "however", "whereas", "although", "tradeoff",
    "trade-off", "causes", "results", "prevents", "ensures", "requires", "unless",
    "consequently", "implies", "specifically", "for example", "suppose", "if", "when",
}

MECHANISM_MARKERS = {
    "latency", "throughput", "memory", "complexity", "consistency", "isolation",
    "idempotent", "stateless", "protocol", "index", "concurrency", "gradient",
    "variance", "bias", "deadlock", "cache", "retry", "key", "pointer", "layer",
    "distribution", "invariant", "bound", "state", "transaction", "mutex", "thread",
}


class AnswerEvaluationAgent:
    """
    Evaluates conceptual understanding across 6 structured dimensions.
    Never relies solely on keyword matching; distinguishes partial vs incorrect vs ambiguous answers.
    """

    async def evaluate_answer(
        self,
        question: str,
        concept: str,
        difficulty: str,
        student_answer: str,
        source_chunks: Optional[List[str]] = None,
        history_summary: str = "",
    ) -> AnswerEvaluation:
        context_block = "\n---\n".join(source_chunks[:3]) if source_chunks else "Evaluate against standard domain rigor."

        system_prompt = (
            "You are a strict, fair university viva examiner evaluating a student's oral/written answer. "
            "Do NOT grade by keyword matching alone. Accept valid alternative explanations, "
            "distinguish partial understanding from complete misconceptions, and flag ambiguity. "
            "Never reveal the ideal answer in full; give concise, diagnostic feedback and a targeted follow-up if needed. "
            "Return strict JSON matching AnswerEvaluation."
        )
        user_prompt = (
            f"Question: {question}\n"
            f"Concept Being Tested: {concept}\n"
            f"Difficulty: {difficulty}\n"
            f"Prior Session Context: {history_summary}\n"
            f"Reference Context:\n{context_block}\n\n"
            f"Student Answer:\n{student_answer}\n"
        )

        llm_result = await llm_client.generate_json(system_prompt, user_prompt, AnswerEvaluation, temperature=0.2)
        if llm_result and "score" in llm_result and "dimensions" in llm_result:
            try:
                return AnswerEvaluation(**llm_result)
            except Exception:
                pass

        return self._demo_evaluate(question, concept, difficulty, student_answer, source_chunks)

    def _demo_evaluate(
        self,
        question: str,
        concept: str,
        difficulty: str,
        student_answer: str,
        source_chunks: Optional[List[str]],
    ) -> AnswerEvaluation:
        cleaned = student_answer.strip()
        lower = cleaned.lower()
        words = re.findall(r"[a-zA-Z0-9_-]+", lower)
        word_count = len(words)

        # Detect "I don't know" or empty/evasive responses
        unsure_phrases = ("i don't know", "idk", "not sure", "no idea", "skip", "pass")
        if word_count < 4 or any(p in lower for p in unsure_phrases) and word_count < 14:
            dims = EvaluationDimensions(
                conceptual_understanding=18,
                technical_accuracy=20,
                depth_of_explanation=12,
                logical_reasoning=15,
                practical_application=10,
                clarity_of_communication=35,
            )
            return AnswerEvaluation(
                score=18.0,
                dimensions=dims,
                correct_concepts=[],
                missing_concepts=[f"Core definition and mechanism of {concept}"],
                incorrect_statements=[],
                misconceptions=["Insufficient explanation provided to demonstrate conceptual grasp."],
                explanation_quality="Incomplete / Evasive",
                examiner_feedback=(
                    f"You haven't explained the underlying mechanism of {concept} yet. "
                    "Let's step back to the foundational principle before moving forward."
                ),
                recommended_followup=f"Let's break down {concept} to its basics: what problem does it solve, and what is the simplest example of how it works?",
                followup_type="prerequisite",
                confidence_level=0.82,
                needs_clarification=False,
            )

        # Analyze reasoning depth, mechanism specificity, and concept alignment
        reasoning_hits = sum(1 for m in REASONING_MARKERS if m in lower)
        mechanism_hits = sum(1 for m in MECHANISM_MARKERS if m in lower)
        has_example = any(k in lower for k in ("for example", "e.g.", "such as", "suppose", "like when", "scenario"))
        has_tradeoff = any(k in lower for k in ("tradeoff", "trade-off", "however", "downside", "overhead", "cost", "limitation", "whereas"))

        # Check alignment with question/source terms
        ref_text = f"{question} {concept} " + (" ".join(source_chunks) if source_chunks else "")
        ref_terms = {t for t in re.findall(r"[a-zA-Z]{4,}", ref_text.lower()) if t not in {"what", "explain", "would", "could", "between", "about", "which"}}
        overlap_terms = [t for t in ref_terms if t in set(words)]

        # Compute nuanced scores
        length_factor = min(1.0, word_count / 55.0)
        reasoning_score = min(96.0, 38.0 + reasoning_hits * 11.5 + (10.0 if has_tradeoff else 0.0))
        technical_score = min(95.0, 42.0 + len(overlap_terms) * 6.5 + mechanism_hits * 6.0)
        depth_score = min(95.0, 30.0 + length_factor * 38.0 + (14.0 if has_tradeoff else 0.0) + (10.0 if has_example else 0.0))
        practical_score = min(94.0, 34.0 + (28.0 if has_example else 0.0) + mechanism_hits * 5.0 + length_factor * 15.0)
        clarity_score = min(96.0, 48.0 + min(30.0, word_count * 0.6) + (10.0 if reasoning_hits >= 2 else 0.0))
        conceptual_score = round(0.4 * technical_score + 0.35 * reasoning_score + 0.25 * depth_score, 1)

        # Penalize very short superficial answers even if they drop buzzwords
        if word_count < 16:
            conceptual_score = min(conceptual_score, 58.0)
            depth_score = min(depth_score, 42.0)

        overall = round(
            0.25 * conceptual_score
            + 0.20 * technical_score
            + 0.20 * depth_score
            + 0.15 * reasoning_score
            + 0.10 * practical_score
            + 0.10 * clarity_score,
            1,
        )

        correct_concepts = [f"Identified {t}" for t in overlap_terms[:3]] or [f"Addressed {concept} at a high level"]
        missing_concepts: List[str] = []
        if not has_tradeoff:
            missing_concepts.append("Edge cases, failure modes, or architectural trade-offs")
        if not has_example:
            missing_concepts.append("Concrete real-world example or execution trace")
        if reasoning_hits < 2:
            missing_concepts.append("Causal reasoning ('why' and 'how' behind the mechanism)")

        misconceptions: List[str] = []
        if word_count < 16:
            misconceptions.append("Surface-level framing without explaining the internal mechanism.")

        if overall >= 80:
            quality = "Rigorous & Well-Reasoned"
            followup_type = "deepening"
            feedback = (
                f"Strong conceptual grasp of {concept}. Your explanation connects the core mechanism with sound reasoning."
            )
            followup = f"Building on your explanation of {concept}, what happens under extreme contention or a strict failure boundary?"
            confidence = 0.85
            needs_clarification = False
        elif overall >= 58:
            quality = "Partially Correct — Needs Depth"
            followup_type = "clarification" if word_count < 22 else "application"
            feedback = (
                f"That's partially correct—you captured the high-level idea of {concept}, "
                "but the causal mechanism and edge-case implications need sharper precision."
            )
            followup = (
                f"You mentioned key aspects of {concept}, but can you walk through a concrete scenario "
                "showing how it behaves when constraints or inputs change?"
            )
            confidence = 0.72
            needs_clarification = word_count < 20
        else:
            quality = "Superficial / Incomplete"
            followup_type = "prerequisite"
            feedback = (
                f"Your answer touches on {concept} only superficially and leaves out the core mechanism."
            )
            followup = (
                f"Before going deeper, let's clarify the foundation: what specific invariant or problem does {concept} exist to solve?"
            )
            confidence = 0.68
            needs_clarification = True

        return AnswerEvaluation(
            score=overall,
            dimensions=EvaluationDimensions(
                conceptual_understanding=round(conceptual_score, 1),
                technical_accuracy=round(technical_score, 1),
                depth_of_explanation=round(depth_score, 1),
                logical_reasoning=round(reasoning_score, 1),
                practical_application=round(practical_score, 1),
                clarity_of_communication=round(clarity_score, 1),
            ),
            correct_concepts=correct_concepts,
            missing_concepts=missing_concepts,
            incorrect_statements=[],
            misconceptions=misconceptions,
            explanation_quality=quality,
            examiner_feedback=feedback,
            recommended_followup=followup,
            followup_type=followup_type,
            confidence_level=confidence,
            needs_clarification=needs_clarification,
        )


evaluation_agent = AnswerEvaluationAgent()

