from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.agents.adaptive_agent import adaptive_agent
from app.agents.document_agent import document_agent
from app.agents.evaluation_agent import evaluation_agent
from app.agents.examiner_agent import examiner_agent, report_agent
from app.agents.llm_client import llm_client
from app.agents.question_agent import question_agent
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    LearningRecommendation,
    StudyMaterial,
    User,
    VivaAnswer,
    VivaQuestion,
    VivaSession,
)
from app.schemas.schemas import (
    CreateVivaRequest,
    QuestionWithAnswerOut,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
    UpdateSessionNotesRequest,
    VivaSessionOut,
)

router = APIRouter(prefix="/api/viva", tags=["Viva Examination"])


def _serialize_session(session: VivaSession) -> VivaSessionOut:
    questions_out: List[QuestionWithAnswerOut] = []
    for q in sorted(session.questions, key=lambda x: x.sequence_number):
        ans = q.answer
        questions_out.append(
            QuestionWithAnswerOut(
                id=q.id,
                question=q.question,
                concept=q.concept,
                difficulty=q.difficulty,
                question_type=q.question_type,
                sequence_number=q.sequence_number,
                examiner_context=q.examiner_context,
                answer_transcript=ans.transcript if ans else None,
                evaluation=ans.evaluation_json if ans else None,
                score=ans.score if ans else None,
            )
        )
    return VivaSessionOut(
        id=session.id,
        subject=session.subject,
        topic=session.topic,
        difficulty=session.difficulty,
        initial_difficulty=session.initial_difficulty,
        question_style=session.question_style,
        mode=session.mode,
        adaptive_difficulty=session.adaptive_difficulty,
        total_questions=session.total_questions,
        status=session.status,
        duration=session.duration,
        elapsed_seconds=session.elapsed_seconds,
        overall_score=session.overall_score,
        report_json=session.report_json,
        session_notes=session.session_notes or "",
        ai_mode_used=session.ai_mode_used,
        created_at=session.created_at,
        completed_at=session.completed_at,
        questions=questions_out,
    )


@router.post("/sessions", response_model=VivaSessionOut)
async def create_viva_session(
    payload: CreateVivaRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    material_id = payload.material_id
    source_chunks = []
    extracted_concepts = []

    if payload.notes_text and payload.notes_text.strip() and not material_id:
        chunks = document_agent.chunk_text(payload.notes_text.strip())
        concepts = document_agent.extract_concepts(payload.notes_text.strip())
        mat = StudyMaterial(
            user_id=current_user.id,
            title=f"{payload.subject}: {payload.topic} Notes",
            source_type="notes",
            extracted_text=payload.notes_text.strip(),
            chunks_json=chunks,
            concepts_json=concepts,
        )
        db.add(mat)
        db.flush()
        material_id = mat.id
        source_chunks = document_agent.retrieve_relevant_chunks(payload.topic, chunks, top_k=3)
        extracted_concepts = concepts
    elif material_id:
        mat = (
            db.query(StudyMaterial)
            .filter(StudyMaterial.id == material_id, StudyMaterial.user_id == current_user.id)
            .first()
        )
        if not mat:
            raise HTTPException(status_code=404, detail="Referenced study material not found.")
        source_chunks = document_agent.retrieve_relevant_chunks(payload.topic, mat.chunks_json or [], top_k=3)
        extracted_concepts = mat.concepts_json or []

    session = VivaSession(
        user_id=current_user.id,
        material_id=material_id,
        subject=payload.subject.strip(),
        topic=payload.topic.strip(),
        difficulty=payload.difficulty,
        initial_difficulty=payload.difficulty,
        question_style=payload.question_style,
        mode=payload.mode,
        adaptive_difficulty=payload.adaptive_difficulty,
        total_questions=payload.total_questions,
        duration=payload.duration,
        status="in_progress",
        ai_mode_used=llm_client.provider,
    )
    db.add(session)
    db.flush()

    first_q = await question_agent.generate_question(
        subject=session.subject,
        topic=session.topic,
        difficulty=session.difficulty,
        question_style=session.question_style,
        asked_questions=[],
        tested_concepts=[],
        source_chunks=source_chunks,
        extracted_concepts=extracted_concepts,
    )

    q_row = VivaQuestion(
        session_id=session.id,
        question=first_q.question,
        concept=first_q.concept,
        difficulty=first_q.difficulty,
        question_type=first_q.question_type,
        sequence_number=1,
        examiner_context=first_q.examiner_context,
    )
    db.add(q_row)
    db.commit()
    db.refresh(session)
    return _serialize_session(session)


@router.get("/sessions", response_model=List[VivaSessionOut])
def list_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(VivaSession)
        .filter(VivaSession.user_id == current_user.id)
        .order_by(VivaSession.created_at.desc())
        .all()
    )
    return [_serialize_session(s) for s in rows]


@router.get("/sessions/{session_id}", response_model=VivaSessionOut)
def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(VivaSession)
        .filter(VivaSession.id == session_id, VivaSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Viva session not found.")
    return _serialize_session(session)


@router.patch("/sessions/{session_id}/notes")
def update_session_notes(
    session_id: str,
    payload: UpdateSessionNotesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(VivaSession)
        .filter(VivaSession.id == session_id, VivaSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Viva session not found.")
    session.session_notes = payload.session_notes
    if payload.elapsed_seconds is not None:
        session.elapsed_seconds = max(session.elapsed_seconds, payload.elapsed_seconds)
    db.commit()
    return {"status": "saved"}


@router.post("/sessions/{session_id}/answer", response_model=SubmitAnswerResponse)
async def submit_answer(
    session_id: str,
    payload: SubmitAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(VivaSession)
        .filter(VivaSession.id == session_id, VivaSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Viva session not found.")
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="This viva session is already completed.")

    question = (
        db.query(VivaQuestion)
        .filter(VivaQuestion.id == payload.question_id, VivaQuestion.session_id == session.id)
        .first()
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this session.")
    if question.answer:
        raise HTTPException(status_code=400, detail="This question has already been answered.")

    if payload.elapsed_seconds is not None:
        session.elapsed_seconds = max(session.elapsed_seconds, payload.elapsed_seconds)

    # Retrieve RAG context if study material attached
    source_chunks = []
    extracted_concepts = []
    if session.material_id:
        mat = db.query(StudyMaterial).filter(StudyMaterial.id == session.material_id).first()
        if mat:
            source_chunks = document_agent.retrieve_relevant_chunks(
                f"{question.concept} {question.question}", mat.chunks_json or [], top_k=3
            )
            extracted_concepts = mat.concepts_json or []

    # Build concise prior context
    ordered_qs = sorted(session.questions, key=lambda x: x.sequence_number)
    prior_summary = "; ".join(
        f"Q{q.sequence_number}({q.concept}): {q.answer.score}/100"
        for q in ordered_qs
        if q.answer is not None
    )

    # Evaluate answer
    evaluation = await evaluation_agent.evaluate_answer(
        question=question.question,
        concept=question.concept,
        difficulty=question.difficulty,
        student_answer=payload.transcript.strip(),
        source_chunks=source_chunks,
        history_summary=prior_summary,
    )

    ans_row = VivaAnswer(
        question_id=question.id,
        transcript=payload.transcript.strip(),
        evaluation_json=evaluation.model_dump(),
        score=evaluation.score,
    )
    db.add(ans_row)
    db.flush()

    # Update concept mastery evidence
    adaptive_agent.update_concept_mastery(
        db=db,
        user_id=current_user.id,
        subject=session.subject,
        concept=question.concept,
        score=evaluation.score,
        eval_confidence=evaluation.confidence_level,
        misconceptions=evaluation.misconceptions,
    )

    # Refresh answered scores
    answered_scores = [q.answer.score for q in ordered_qs if q.answer is not None] + [evaluation.score]
    avg_score = round(sum(answered_scores) / len(answered_scores), 1)
    questions_asked = len(ordered_qs)

    # Adaptive difficulty adjustment
    old_difficulty = session.difficulty
    new_difficulty = adaptive_agent.next_difficulty(old_difficulty, answered_scores, session.adaptive_difficulty)
    session.difficulty = new_difficulty
    diff_changed_note = new_difficulty if new_difficulty != old_difficulty else ""

    # Determine if session is complete or generate next question
    next_q_out = None
    session_completed = questions_asked >= session.total_questions

    if not session_completed:
        consecutive_followups = 0
        for q in reversed(ordered_qs):
            if q.question_type != "primary":
                consecutive_followups += 1
            else:
                break

        should_followup, next_q_type = adaptive_agent.decide_followup_or_next(
            score=evaluation.score,
            followup_type=evaluation.followup_type,
            questions_asked=questions_asked,
            total_questions=session.total_questions,
            consecutive_followups=consecutive_followups,
        )

        asked_texts = [q.question for q in ordered_qs]
        tested_concepts = [q.concept for q in ordered_qs]

        if should_followup and evaluation.recommended_followup and evaluation.recommended_followup not in asked_texts:
            next_q_row = VivaQuestion(
                session_id=session.id,
                question=evaluation.recommended_followup,
                concept=question.concept,
                difficulty=new_difficulty,
                question_type=next_q_type,
                sequence_number=questions_asked + 1,
                examiner_context=f"Adaptive {next_q_type} probe",
            )
        else:
            gen_q = await question_agent.generate_question(
                subject=session.subject,
                topic=session.topic,
                difficulty=new_difficulty,
                question_style=session.question_style,
                asked_questions=asked_texts,
                tested_concepts=tested_concepts,
                source_chunks=source_chunks,
                extracted_concepts=extracted_concepts,
            )
            next_q_row = VivaQuestion(
                session_id=session.id,
                question=gen_q.question,
                concept=gen_q.concept,
                difficulty=gen_q.difficulty,
                question_type="primary",
                sequence_number=questions_asked + 1,
                examiner_context=gen_q.examiner_context,
            )

        db.add(next_q_row)
        db.flush()
        next_q_out = QuestionWithAnswerOut(
            id=next_q_row.id,
            question=next_q_row.question,
            concept=next_q_row.concept,
            difficulty=next_q_row.difficulty,
            question_type=next_q_row.question_type,
            sequence_number=next_q_row.sequence_number,
            examiner_context=next_q_row.examiner_context,
        )
        examiner_reply = await examiner_agent.compose_examiner_reply(
            evaluation=evaluation,
            next_question=next_q_row.question,
            is_final=False,
            difficulty_changed_to=diff_changed_note,
        )
    else:
        await _finalize_session(db, session, current_user.id)
        examiner_reply = await examiner_agent.compose_examiner_reply(
            evaluation=evaluation,
            next_question="",
            is_final=True,
        )

    db.commit()
    return SubmitAnswerResponse(
        evaluation=evaluation,
        examiner_reply=examiner_reply,
        next_question=next_q_out,
        session_completed=session_completed,
        updated_difficulty=new_difficulty,
        current_average_score=avg_score,
    )


@router.post("/sessions/{session_id}/complete", response_model=VivaSessionOut)
async def complete_session_early(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(VivaSession)
        .filter(VivaSession.id == session_id, VivaSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Viva session not found.")
    if session.status != "completed":
        await _finalize_session(db, session, current_user.id)
        db.commit()
        db.refresh(session)
    return _serialize_session(session)


async def _finalize_session(db: Session, session: VivaSession, user_id: str) -> None:
    db.refresh(session)
    q_data = []
    for q in session.questions:
        if q.answer:
            q_data.append(
                {
                    "concept": q.concept,
                    "difficulty": q.difficulty,
                    "score": q.answer.score,
                    "evaluation": q.answer.evaluation_json,
                }
            )
    report = await report_agent.generate_report(session.subject, session.topic, q_data)
    session.status = "completed"
    session.completed_at = datetime.now(timezone.utc)
    session.overall_score = report.get("overall_score", 0.0)
    session.report_json = report

    for weak_concept in report.get("weakest_concepts", []):
        db.add(
            LearningRecommendation(
                user_id=user_id,
                concept=weak_concept,
                recommendation=f"Revisit {weak_concept} in {session.subject} and practice explaining failure modes.",
                priority="high",
            )
        )

