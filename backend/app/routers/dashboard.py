from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.agents.llm_client import llm_client
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import ConceptMastery, LearningRecommendation, User, VivaSession
from app.schemas.schemas import ConceptMasteryOut, DashboardSummaryOut

router = APIRouter(prefix="/api", tags=["Dashboard & Knowledge Map"])


@router.get("/dashboard/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(VivaSession)
        .filter(VivaSession.user_id == current_user.id)
        .order_by(VivaSession.created_at.desc())
        .all()
    )
    completed = [s for s in sessions if s.status == "completed" and s.overall_score is not None]
    avg_score = round(sum(s.overall_score for s in completed) / len(completed), 1) if completed else None

    concepts = db.query(ConceptMastery).filter(ConceptMastery.user_id == current_user.id).all()
    mastered_count = sum(1 for c in concepts if c.status == "mastered")
    needs_improvement = sum(1 for c in concepts if c.status in ("weak", "developing"))

    # Weekly activity (last 7 days)
    now = datetime.now(timezone.utc)
    day_buckets = {}
    for offset in range(6, -1, -1):
        d = (now - timedelta(days=offset)).date()
        day_buckets[d.isoformat()] = {"day": d.strftime("%a"), "sessions": 0, "minutes": 0}

    for s in sessions:
        created = s.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        key = created.date().isoformat()
        if key in day_buckets:
            day_buckets[key]["sessions"] += 1
            mins = max(1, round((s.elapsed_seconds or s.duration * 60) / 60))
            day_buckets[key]["minutes"] += mins

    # Subject-wise performance
    subj_scores = defaultdict(list)
    for s in completed:
        subj_scores[s.subject].append(s.overall_score)
    subject_perf = [
        {
            "subject": subj,
            "average_score": round(sum(vals) / len(vals), 1),
            "sessions": len(vals),
        }
        for subj, vals in subj_scores.items()
    ]

    # Recommended next viva
    weak_concepts = [c for c in concepts if c.status in ("weak", "developing")]
    weak_concepts.sort(key=lambda c: c.mastery_score)
    if weak_concepts:
        target = weak_concepts[0]
        recommended = {
            "subject": target.subject,
            "topic": target.concept,
            "difficulty": "Intermediate" if target.mastery_score >= 50 else "Beginner",
            "reason": f"Current mastery is {target.mastery_score}% across {target.attempts} attempt(s).",
        }
    elif completed:
        latest = completed[0]
        recommended = {
            "subject": latest.subject,
            "topic": latest.topic,
            "difficulty": "Advanced",
            "reason": "Ready to deepen mastery with higher-order edge cases.",
        }
    else:
        recommended = {
            "subject": "REST APIs & Backend Architecture",
            "topic": "HTTP Semantics & Idempotency",
            "difficulty": "Intermediate",
            "reason": "Start your first adaptive viva to calibrate your knowledge map.",
        }

    recent_out = [
        {
            "id": s.id,
            "subject": s.subject,
            "topic": s.topic,
            "difficulty": s.difficulty,
            "mode": s.mode,
            "status": s.status,
            "overall_score": s.overall_score,
            "duration": s.duration,
            "created_at": s.created_at.isoformat(),
        }
        for s in sessions[:6]
    ]

    return DashboardSummaryOut(
        total_sessions=len(sessions),
        completed_sessions=len(completed),
        average_score=avg_score,
        concepts_mastered=mastered_count,
        concepts_needing_improvement=needs_improvement,
        recent_sessions=recent_out,
        weekly_activity=list(day_buckets.values()),
        subject_performance=subject_perf,
        recommended_next_viva=recommended,
        ai_provider_mode=llm_client.provider,
        is_demo_user=current_user.is_demo,
    )


@router.get("/knowledge-map", response_model=List[ConceptMasteryOut])
def get_knowledge_map(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ConceptMastery)
        .filter(ConceptMastery.user_id == current_user.id)
        .order_by(ConceptMastery.subject, ConceptMastery.concept)
        .all()
    )
    return [
        ConceptMasteryOut(
            id=r.id,
            subject=r.subject,
            concept=r.concept,
            description=r.description or "",
            prerequisites=r.prerequisites_json or [],
            common_mistakes=r.common_mistakes_json or [],
            score_history=r.score_history_json or [],
            mastery_score=r.mastery_score,
            confidence=r.confidence,
            attempts=r.attempts,
            status=r.status,
            last_tested_at=r.last_tested_at,
        )
        for r in rows
    ]


@router.get("/recommendations")
def get_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(LearningRecommendation)
        .filter(LearningRecommendation.user_id == current_user.id)
        .order_by(LearningRecommendation.created_at.desc())
        .limit(10)
        .all()
    )
    return [
        {
            "id": r.id,
            "concept": r.concept,
            "recommendation": r.recommendation,
            "priority": r.priority,
            "status": r.status,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]

