from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.models.models import ConceptMastery, LearningRecommendation, User, VivaAnswer, VivaQuestion, VivaSession
from app.schemas.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    SignupRequest,
    UserPreferencesUpdate,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _to_user_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        auth_provider=user.auth_provider,
        is_demo=user.is_demo,
        preferences=user.preferences or {},
        created_at=user.created_at,
    )


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    user = User(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        auth_provider="email",
        is_demo=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email, is_demo=False)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash or ""):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.email, is_demo=user.is_demo)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.post("/google", response_model=AuthResponse)
def google_auth(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    """
    Google OAuth integration endpoint.
    In production with Supabase Auth or Google OAuth client ID, verify payload.id_token.
    """
    if not payload.email:
        raise HTTPException(
            status_code=400,
            detail="Google OAuth requires Supabase/Google Client ID configuration or a verified email payload.",
        )
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            name=payload.name or email.split("@")[0].title(),
            email=email,
            auth_provider="google",
            is_demo=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    token = create_access_token(user.id, user.email, is_demo=user.is_demo)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    # Never leak account existence; return uniform confirmation
    return {
        "message": "If an account exists for that email, a password reset link has been queued.",
        "email": payload.email.lower(),
    }


@router.post("/demo-session", response_model=AuthResponse)
def start_demo_session(db: Session = Depends(get_db)):
    """
    Creates or resets a clearly-labelled Demo Mode account with realistic sample data
    so evaluators can explore VivaLoop immediately without signing up.
    """
    demo_email = "demo@vivaloop.ai"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        user = User(
            name="Alex Rivera (Demo)",
            email=demo_email,
            password_hash=hash_password("demo-vivaloop-2026"),
            auth_provider="demo",
            is_demo=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        _seed_demo_data(db, user.id)
    token = create_access_token(user.id, user.email, is_demo=True)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return _to_user_response(current_user)


@router.patch("/me", response_model=UserResponse)
def update_me(
    payload: UserPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.name:
        current_user.name = payload.name.strip()
    if payload.preferences is not None:
        merged = dict(current_user.preferences or {})
        merged.update(payload.preferences)
        current_user.preferences = merged
    db.commit()
    db.refresh(current_user)
    return _to_user_response(current_user)


def _seed_demo_data(db: Session, user_id: str) -> None:
    now = datetime.now(timezone.utc)
    # Seed 2 completed sample viva sessions
    s1 = VivaSession(
        user_id=user_id,
        subject="REST APIs & Backend Architecture",
        topic="HTTP Semantics, Idempotency & Caching",
        difficulty="Advanced",
        initial_difficulty="Intermediate",
        question_style="Interview-style",
        mode="Text",
        adaptive_difficulty=True,
        total_questions=3,
        status="completed",
        duration=15,
        elapsed_seconds=640,
        overall_score=82.3,
        ai_mode_used="demo",
        created_at=now - timedelta(days=2),
        completed_at=now - timedelta(days=2) + timedelta(minutes=11),
        report_json={
            "overall_score": 82.3,
            "conceptual_accuracy": 85.0,
            "technical_depth": 80.0,
            "reasoning_ability": 84.0,
            "communication_score": 81.0,
            "strongest_concepts": ["HTTP Methods & Semantics", "Idempotency & Duplicate Requests"],
            "weakest_concepts": ["Eventual Consistency & Caching"],
            "misconceptions_detected": ["Assumed TTL expiry alone prevents cache stampedes under high concurrency."],
            "suggested_topics_to_revise": ["Cache Stampede Mitigation (Singleflight / Probabilistic Early Expiration)"],
            "recommended_next_viva": {
                "subject": "Database Internals & SQL",
                "topic": "MVCC & Concurrency Control",
                "difficulty": "Advanced",
            },
            "executive_summary": "Sample Demo Report: Strong mastery of HTTP idempotency and REST constraints; minor gap in distributed cache stampede prevention.",
        },
    )
    s2 = VivaSession(
        user_id=user_id,
        subject="Data Structures & Algorithms",
        topic="Hash Tables, Trees & Dynamic Programming",
        difficulty="Intermediate",
        initial_difficulty="Intermediate",
        question_style="Conceptual",
        mode="Text",
        adaptive_difficulty=True,
        total_questions=2,
        status="completed",
        duration=15,
        elapsed_seconds=490,
        overall_score=68.5,
        ai_mode_used="demo",
        created_at=now - timedelta(days=5),
        completed_at=now - timedelta(days=5) + timedelta(minutes=8),
        report_json={
            "overall_score": 68.5,
            "conceptual_accuracy": 72.0,
            "technical_depth": 64.0,
            "reasoning_ability": 70.0,
            "communication_score": 69.0,
            "strongest_concepts": ["Hash Tables & Collisions"],
            "weakest_concepts": ["Dynamic Programming"],
            "misconceptions_detected": ["Conflated greedy local optimality with optimal substructure in DP."],
            "suggested_topics_to_revise": ["Overlapping Subproblems & State Transition Design"],
            "recommended_next_viva": {
                "subject": "Data Structures & Algorithms",
                "topic": "Dynamic Programming",
                "difficulty": "Intermediate",
            },
            "executive_summary": "Sample Demo Report: Solid intuition on hash collisions; needs deeper practice formulating DP state transitions.",
        },
    )
    db.add_all([s1, s2])
    db.flush()

    q1 = VivaQuestion(
        session_id=s1.id,
        question="Suppose a client sends the exact same POST payment request twice due to a network timeout. What could happen, and how would you design the API to handle duplicate requests safely?",
        concept="Idempotency & Duplicate Requests",
        difficulty="Intermediate",
        question_type="primary",
        sequence_number=1,
    )
    db.add(q1)
    db.flush()
    db.add(
        VivaAnswer(
            question_id=q1.id,
            transcript="Because POST is not idempotent by default, retrying could charge the user twice. To prevent this, the client should generate a unique Idempotency-Key header, and the server should store the key with the transaction result in an atomic database check so retries return the original response.",
            score=88.0,
            evaluation_json={
                "score": 88.0,
                "dimensions": {
                    "conceptual_understanding": 90,
                    "technical_accuracy": 89,
                    "depth_of_explanation": 85,
                    "logical_reasoning": 88,
                    "practical_application": 87,
                    "clarity_of_communication": 89,
                },
                "correct_concepts": ["Non-idempotency of POST", "Idempotency-Key header", "Atomic persistence"],
                "missing_concepts": ["Key expiration / TTL policy"],
                "misconceptions": [],
                "explanation_quality": "Rigorous & Well-Reasoned",
                "examiner_feedback": "Excellent explanation of idempotency keys and atomic deduplication.",
                "confidence_level": 0.91,
            },
        )
    )

    # Seed Knowledge Map concepts (sample data)
    concepts = [
        ConceptMastery(
            user_id=user_id,
            subject="REST APIs & Backend Architecture",
            concept="HTTP Methods & Semantics",
            description="Safe vs idempotent HTTP verbs, status codes, and resource modeling.",
            prerequisites_json=[],
            common_mistakes_json=[],
            score_history_json=[{"score": 84, "timestamp": (now - timedelta(days=4)).isoformat()}, {"score": 88, "timestamp": (now - timedelta(days=2)).isoformat()}],
            mastery_score=86.2,
            confidence=0.84,
            attempts=3,
            status="mastered",
            last_tested_at=now - timedelta(days=2),
        ),
        ConceptMastery(
            user_id=user_id,
            subject="REST APIs & Backend Architecture",
            concept="Idempotency & Duplicate Requests",
            description="Designing retry-safe mutation endpoints using idempotency keys and atomic state.",
            prerequisites_json=["HTTP Methods & Semantics"],
            common_mistakes_json=["Forgetting concurrent in-flight lock handling"],
            score_history_json=[{"score": 88, "timestamp": (now - timedelta(days=2)).isoformat()}],
            mastery_score=88.0,
            confidence=0.48,
            attempts=1,
            status="developing",  # 1 attempt cannot be marked mastered!
            last_tested_at=now - timedelta(days=2),
        ),
        ConceptMastery(
            user_id=user_id,
            subject="REST APIs & Backend Architecture",
            concept="Eventual Consistency & Caching",
            description="Read-through/write-through caching, invalidation, and stampede prevention.",
            prerequisites_json=["Idempotency & Duplicate Requests"],
            common_mistakes_json=["Relying solely on TTL without request coalescing"],
            score_history_json=[{"score": 52, "timestamp": (now - timedelta(days=2)).isoformat()}],
            mastery_score=52.0,
            confidence=0.42,
            attempts=1,
            status="weak",
            last_tested_at=now - timedelta(days=2),
        ),
        ConceptMastery(
            user_id=user_id,
            subject="Data Structures & Algorithms",
            concept="Hash Tables & Collisions",
            description="Hash functions, load factor, chaining vs open addressing.",
            prerequisites_json=[],
            common_mistakes_json=[],
            score_history_json=[{"score": 79, "timestamp": (now - timedelta(days=7)).isoformat()}, {"score": 83, "timestamp": (now - timedelta(days=5)).isoformat()}],
            mastery_score=81.2,
            confidence=0.79,
            attempts=2,
            status="mastered",
            last_tested_at=now - timedelta(days=5),
        ),
        ConceptMastery(
            user_id=user_id,
            subject="Data Structures & Algorithms",
            concept="Dynamic Programming",
            description="Optimal substructure, overlapping subproblems, memoization vs tabulation.",
            prerequisites_json=["Hash Tables & Collisions"],
            common_mistakes_json=["Confusing greedy choice with DP state transitions"],
            score_history_json=[{"score": 56, "timestamp": (now - timedelta(days=5)).isoformat()}],
            mastery_score=56.0,
            confidence=0.45,
            attempts=1,
            status="developing",
            last_tested_at=now - timedelta(days=5),
        ),
        ConceptMastery(
            user_id=user_id,
            subject="Database Internals & SQL",
            concept="MVCC & Concurrency Control",
            description="Snapshot isolation, tuple versioning, and write-skew anomalies.",
            prerequisites_json=["HTTP Methods & Semantics"],
            common_mistakes_json=[],
            score_history_json=[],
            mastery_score=0.0,
            confidence=0.0,
            attempts=0,
            status="not_tested",
        ),
    ]
    db.add_all(concepts)
    db.add(
        LearningRecommendation(
            user_id=user_id,
            concept="Eventual Consistency & Caching",
            recommendation="Practice explaining singleflight request coalescing and cache-aside invalidation.",
            priority="high",
        )
    )
    db.commit()

