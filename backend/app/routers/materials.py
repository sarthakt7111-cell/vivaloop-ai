from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.agents.document_agent import document_agent
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import StudyMaterial, User
from app.schemas.schemas import MaterialResponse, TextMaterialCreate

router = APIRouter(prefix="/api/materials", tags=["Study Materials"])
settings = get_settings()

ALLOWED_EXTENSIONS = (".pdf", ".docx", ".txt", ".md")


@router.post("/upload", response_model=MaterialResponse)
async def upload_material(
    file: UploadFile = File(...),
    title: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "document"
    if not filename.lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Upload PDF, DOCX, TXT, or MD.",
        )

    raw = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(raw) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds {settings.max_upload_size_mb}MB limit.",
        )
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        extracted = document_agent.extract_text_from_bytes(filename, raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to parse document: {exc}") from exc

    chunks = document_agent.chunk_text(extracted)
    concepts = document_agent.extract_concepts(extracted, max_concepts=10)
    source_type = "pdf" if filename.lower().endswith(".pdf") else ("docx" if filename.lower().endswith(".docx") else "notes")

    material = StudyMaterial(
        user_id=current_user.id,
        title=title.strip() or filename,
        source_type=source_type,
        extracted_text=extracted,
        chunks_json=chunks,
        concepts_json=concepts,
    )
    db.add(material)
    db.commit()
    db.refresh(material)

    return MaterialResponse(
        id=material.id,
        title=material.title,
        source_type=material.source_type,
        extracted_preview=extracted[:320] + ("..." if len(extracted) > 320 else ""),
        chunk_count=len(chunks),
        concepts=concepts,
        created_at=material.created_at,
    )


@router.post("/text", response_model=MaterialResponse)
def create_text_material(
    payload: TextMaterialCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chunks = document_agent.chunk_text(payload.content)
    concepts = document_agent.extract_concepts(payload.content, max_concepts=10)

    material = StudyMaterial(
        user_id=current_user.id,
        title=payload.title.strip(),
        source_type=payload.source_type,
        extracted_text=payload.content.strip(),
        chunks_json=chunks,
        concepts_json=concepts,
    )
    db.add(material)
    db.commit()
    db.refresh(material)

    return MaterialResponse(
        id=material.id,
        title=material.title,
        source_type=material.source_type,
        extracted_preview=material.extracted_text[:320] + ("..." if len(material.extracted_text) > 320 else ""),
        chunk_count=len(chunks),
        concepts=concepts,
        created_at=material.created_at,
    )


@router.get("", response_model=List[MaterialResponse])
def list_materials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(StudyMaterial)
        .filter(StudyMaterial.user_id == current_user.id)
        .order_by(StudyMaterial.created_at.desc())
        .all()
    )
    return [
        MaterialResponse(
            id=m.id,
            title=m.title,
            source_type=m.source_type,
            extracted_preview=m.extracted_text[:240] + ("..." if len(m.extracted_text) > 240 else ""),
            chunk_count=len(m.chunks_json or []),
            concepts=m.concepts_json or [],
            created_at=m.created_at,
        )
        for m in rows
    ]

