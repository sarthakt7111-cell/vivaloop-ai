import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=True)
    auth_provider: Mapped[str] = mapped_column(String(32), default="email")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    preferences: Mapped[dict] = mapped_column(
        JSON,
        default=lambda: {
            "voice_enabled": True,
            "voice_rate": 1.0,
            "voice_pitch": 1.0,
            "voice_name": "default",
            "theme": "dark",
            "email_notifications": True,
            "weekly_goal_minutes": 90,
        },
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    materials = relationship("StudyMaterial", back_populates="user", cascade="all, delete-orphan")
    sessions = relationship("VivaSession", back_populates="user", cascade="all, delete-orphan")
    concepts = relationship("ConceptMastery", back_populates="user", cascade="all, delete-orphan")
    recommendations = relationship("LearningRecommendation", back_populates="user", cascade="all, delete-orphan")


class StudyMaterial(Base):
    __tablename__ = "study_materials"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    file_url: Mapped[str] = mapped_column(String(500), nullable=True)
    source_type: Mapped[str] = mapped_column(String(32), default="notes")  # pdf | docx | notes | topic
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    chunks_json: Mapped[list] = mapped_column(JSON, default=list)
    concepts_json: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="materials")


class VivaSession(Base):
    __tablename__ = "viva_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    material_id: Mapped[str] = mapped_column(String(36), ForeignKey("study_materials.id", ondelete="SET NULL"), nullable=True)
    subject: Mapped[str] = mapped_column(String(120), nullable=False)
    topic: Mapped[str] = mapped_column(String(255), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), default="Intermediate")
    initial_difficulty: Mapped[str] = mapped_column(String(32), default="Intermediate")
    question_style: Mapped[str] = mapped_column(String(32), default="Conceptual")
    mode: Mapped[str] = mapped_column(String(16), default="Text")  # Voice | Text
    adaptive_difficulty: Mapped[bool] = mapped_column(Boolean, default=True)
    total_questions: Mapped[int] = mapped_column(Integer, default=5)
    status: Mapped[str] = mapped_column(String(32), default="in_progress", index=True)  # in_progress | completed
    duration: Mapped[int] = mapped_column(Integer, default=15)  # minutes
    elapsed_seconds: Mapped[int] = mapped_column(Integer, default=0)
    overall_score: Mapped[float] = mapped_column(Float, nullable=True)
    report_json: Mapped[dict] = mapped_column(JSON, nullable=True)
    session_notes: Mapped[str] = mapped_column(Text, default="")
    ai_mode_used: Mapped[str] = mapped_column(String(32), default="demo")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="sessions")
    questions = relationship("VivaQuestion", back_populates="session", cascade="all, delete-orphan", order_by="VivaQuestion.sequence_number")


class VivaQuestion(Base):
    __tablename__ = "viva_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("viva_sessions.id", ondelete="CASCADE"), index=True)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    concept: Mapped[str] = mapped_column(String(180), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), nullable=False)
    question_type: Mapped[str] = mapped_column(String(32), default="primary")  # primary | followup | clarification | prerequisite
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False)
    examiner_context: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    session = relationship("VivaSession", back_populates="questions")
    answer = relationship("VivaAnswer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class VivaAnswer(Base):
    __tablename__ = "viva_answers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("viva_questions.id", ondelete="CASCADE"), unique=True, index=True)
    transcript: Mapped[str] = mapped_column(Text, nullable=False)
    evaluation_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    score: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    question = relationship("VivaQuestion", back_populates="answer")


class ConceptMastery(Base):
    __tablename__ = "concept_mastery"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject: Mapped[str] = mapped_column(String(120), nullable=False)
    concept: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    prerequisites_json: Mapped[list] = mapped_column(JSON, default=list)
    common_mistakes_json: Mapped[list] = mapped_column(JSON, default=list)
    score_history_json: Mapped[list] = mapped_column(JSON, default=list)
    mastery_score: Mapped[float] = mapped_column(Float, default=0.0)
    confidence: Mapped[float] = mapped_column(Float, default=0.0)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(32), default="not_tested")  # mastered | developing | weak | not_tested
    last_tested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="concepts")


class LearningRecommendation(Base):
    __tablename__ = "learning_recommendations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    concept: Mapped[str] = mapped_column(String(180), nullable=False)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(String(16), default="medium")
    status: Mapped[str] = mapped_column(String(32), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="recommendations")

