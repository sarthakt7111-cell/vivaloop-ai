from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & User Schemas ---
class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleAuthRequest(BaseModel):
    id_token: Optional[str] = None
    email: Optional[EmailStr] = None
    name: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserPreferencesUpdate(BaseModel):
    name: Optional[str] = None
    preferences: Optional[Dict[str, Any]] = None


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    auth_provider: str
    is_demo: bool
    preferences: Dict[str, Any]
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Study Material Schemas ---
class TextMaterialCreate(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    content: str = Field(min_length=30)
    source_type: Literal["notes", "topic"] = "notes"


class MaterialResponse(BaseModel):
    id: str
    title: str
    source_type: str
    extracted_preview: str
    chunk_count: int
    concepts: List[str]
    created_at: datetime


# --- AI Evaluation & Question Schemas ---
class EvaluationDimensions(BaseModel):
    conceptual_understanding: float = Field(ge=0, le=100)
    technical_accuracy: float = Field(ge=0, le=100)
    depth_of_explanation: float = Field(ge=0, le=100)
    logical_reasoning: float = Field(ge=0, le=100)
    practical_application: float = Field(ge=0, le=100)
    clarity_of_communication: float = Field(ge=0, le=100)


class AnswerEvaluation(BaseModel):
    score: float = Field(ge=0, le=100)
    dimensions: EvaluationDimensions
    correct_concepts: List[str] = Field(default_factory=list)
    missing_concepts: List[str] = Field(default_factory=list)
    incorrect_statements: List[str] = Field(default_factory=list)
    misconceptions: List[str] = Field(default_factory=list)
    explanation_quality: str
    examiner_feedback: str
    recommended_followup: Optional[str] = None
    followup_type: Literal["none", "clarification", "deepening", "prerequisite", "application"] = "none"
    confidence_level: float = Field(ge=0.0, le=1.0)
    needs_clarification: bool = False


class GeneratedQuestion(BaseModel):
    question: str
    concept: str
    difficulty: Literal["Beginner", "Intermediate", "Advanced", "Expert"]
    question_type: Literal["primary", "followup", "clarification", "prerequisite"] = "primary"
    examiner_context: Optional[str] = None


# --- Viva Session Schemas ---
class CreateVivaRequest(BaseModel):
    subject: str = Field(min_length=2, max_length=120)
    topic: str = Field(min_length=2, max_length=255)
    difficulty: Literal["Beginner", "Intermediate", "Advanced", "Expert"] = "Intermediate"
    duration: int = Field(default=15, ge=5, le=60)
    question_style: Literal["Conceptual", "Practical", "Analytical", "Interview-style"] = "Conceptual"
    mode: Literal["Voice", "Text"] = "Text"
    total_questions: int = Field(default=5, ge=2, le=15)
    adaptive_difficulty: bool = True
    material_id: Optional[str] = None
    notes_text: Optional[str] = None


class SubmitAnswerRequest(BaseModel):
    question_id: str
    transcript: str = Field(min_length=1)
    elapsed_seconds: Optional[int] = None


class UpdateSessionNotesRequest(BaseModel):
    session_notes: str
    elapsed_seconds: Optional[int] = None


class QuestionWithAnswerOut(BaseModel):
    id: str
    question: str
    concept: str
    difficulty: str
    question_type: str
    sequence_number: int
    examiner_context: Optional[str] = None
    answer_transcript: Optional[str] = None
    evaluation: Optional[Dict[str, Any]] = None
    score: Optional[float] = None


class VivaSessionOut(BaseModel):
    id: str
    subject: str
    topic: str
    difficulty: str
    initial_difficulty: str
    question_style: str
    mode: str
    adaptive_difficulty: bool
    total_questions: int
    status: str
    duration: int
    elapsed_seconds: int
    overall_score: Optional[float] = None
    report_json: Optional[Dict[str, Any]] = None
    session_notes: str
    ai_mode_used: str
    created_at: datetime
    completed_at: Optional[datetime] = None
    questions: List[QuestionWithAnswerOut] = Field(default_factory=list)


class SubmitAnswerResponse(BaseModel):
    evaluation: AnswerEvaluation
    examiner_reply: str
    next_question: Optional[QuestionWithAnswerOut] = None
    session_completed: bool
    updated_difficulty: str
    current_average_score: float


# --- Dashboard, Knowledge Map & Results Schemas ---
class ConceptMasteryOut(BaseModel):
    id: str
    subject: str
    concept: str
    description: str
    prerequisites: List[str]
    common_mistakes: List[str]
    score_history: List[Dict[str, Any]]
    mastery_score: float
    confidence: float
    attempts: int
    status: str
    last_tested_at: Optional[datetime] = None


class DashboardSummaryOut(BaseModel):
    total_sessions: int
    completed_sessions: int
    average_score: Optional[float]
    concepts_mastered: int
    concepts_needing_improvement: int
    recent_sessions: List[Dict[str, Any]]
    weekly_activity: List[Dict[str, Any]]
    subject_performance: List[Dict[str, Any]]
    recommended_next_viva: Dict[str, Any]
    ai_provider_mode: str
    is_demo_user: bool

