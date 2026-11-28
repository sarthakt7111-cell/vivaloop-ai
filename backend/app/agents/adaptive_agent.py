from datetime import datetime, timezone
from typing import Dict, List, Tuple
from sqlalchemy.orm import Session
from app.models.models import ConceptMastery

DIFFICULTIES = ["Beginner", "Intermediate", "Advanced", "Expert"]


class AdaptiveLearningAgent:
    """
    Adjusts examination difficulty dynamically and updates Bayesian/evidence-weighted
    concept mastery estimates. Never marks a concept 'mastered' from a single response alone.
    """

    def next_difficulty(self, current_difficulty: str, recent_scores: List[float], adaptive_enabled: bool) -> str:
        if not adaptive_enabled or not recent_scores:
            return current_difficulty

        idx = DIFFICULTIES.index(current_difficulty) if current_difficulty in DIFFICULTIES else 1
        latest = recent_scores[-1]

        if latest >= 82 and idx < len(DIFFICULTIES) - 1:
            # Step up if strong understanding demonstrated
            return DIFFICULTIES[idx + 1]
        if latest < 48 and idx > 0:
            # Step down to test prerequisite / rebuild foundation
            return DIFFICULTIES[idx - 1]
        return current_difficulty

    def decide_followup_or_next(
        self,
        score: float,
        followup_type: str,
        questions_asked: int,
        total_questions: int,
        consecutive_followups: int,
    ) -> Tuple[bool, str]:
        """
        Returns (should_ask_followup, question_type).
        Avoids infinite follow-up loops by capping consecutive follow-ups at 1-2.
        """
        if questions_asked >= total_questions:
            return False, "primary"

        if consecutive_followups >= 2:
            return False, "primary"

        if score < 48:
            return True, "prerequisite"
        if 48 <= score < 76 and followup_type in ("clarification", "application"):
            return True, followup_type
        if score >= 82 and consecutive_followups == 0 and (total_questions - questions_asked) >= 2:
            return True, "followup"
        return False, "primary"

    def update_concept_mastery(
        self,
        db: Session,
        user_id: str,
        subject: str,
        concept: str,
        score: float,
        eval_confidence: float,
        misconceptions: List[str],
    ) -> ConceptMastery:
        record = (
            db.query(ConceptMastery)
            .filter(
                ConceptMastery.user_id == user_id,
                ConceptMastery.subject == subject,
                ConceptMastery.concept == concept,
            )
            .first()
        )
        now = datetime.now(timezone.utc)

        if not record:
            record = ConceptMastery(
                user_id=user_id,
                subject=subject,
                concept=concept,
                description=f"Core concept in {subject}: {concept}",
                prerequisites_json=[],
                common_mistakes_json=[],
                score_history_json=[],
                mastery_score=0.0,
                confidence=0.0,
                attempts=0,
                status="not_tested",
            )
            db.add(record)

        history = list(record.score_history_json or [])
        history.append({"score": round(score, 1), "timestamp": now.isoformat()})
        record.score_history_json = history[-10:]
        record.attempts = (record.attempts or 0) + 1

        # Exponentially weighted moving average favoring recent performance
        if record.attempts == 1:
            record.mastery_score = round(score, 1)
        else:
            record.mastery_score = round(0.45 * record.mastery_score + 0.55 * score, 1)

        # Confidence grows with repeated evidence (never >= 0.72 from 1 attempt)
        evidence_factor = min(1.0, record.attempts / 3.0)
        consistency = 1.0
        if len(history) >= 2:
            diff = abs(history[-1]["score"] - history[-2]["score"])
            consistency = max(0.5, 1.0 - diff / 100.0)
        record.confidence = round(min(0.98, evidence_factor * 0.75 + eval_confidence * 0.25 * consistency), 3)

        mistakes = list(record.common_mistakes_json or [])
        for m in misconceptions:
            if m and m not in mistakes:
                mistakes.append(m)
        record.common_mistakes_json = mistakes[-5:]
        record.last_tested_at = now

        # Crucial rule: Do NOT label a concept 'mastered' from one response alone
        if record.attempts >= 2 and record.mastery_score >= 78 and record.confidence >= 0.68:
            record.status = "mastered"
        elif record.mastery_score >= 55:
            record.status = "developing"
        else:
            record.status = "weak"

        db.flush()
        return record


adaptive_agent = AdaptiveLearningAgent()

