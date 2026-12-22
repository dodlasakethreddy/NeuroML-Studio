from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import SupportMessage, User
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/support", tags=["Support"])

class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=120)
    category: str = Field(default="General", max_length=60)
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=4000)

class ContactResponse(BaseModel):
    ticket_id: str
    status: str
    created_at: datetime
    message: str
    model_config = ConfigDict(from_attributes=True)

class SupportTicketItem(BaseModel):
    ticket_id: str
    category: str
    subject: str
    status: str = "received"
    created_at: datetime

@router.post("/contact", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def submit_contact_message(req: ContactRequest, db: Session = Depends(get_db)):
    entry = SupportMessage(
        name=req.name.strip(),
        email=req.email.strip(),
        category=req.category.strip() or "General",
        subject=req.subject.strip(),
        message=req.message.strip(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    short_ref = f"SUP-{entry.id[:8].upper()}"
    return ContactResponse(
        ticket_id=short_ref,
        status="received",
        created_at=entry.created_at,
        message=f"Your message was saved under reference {short_ref}.",
    )

@router.get("/tickets", response_model=List[SupportTicketItem])
def get_my_support_tickets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SupportMessage)
        .filter(SupportMessage.email == current_user.email)
        .order_by(SupportMessage.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        SupportTicketItem(
            ticket_id=f"SUP-{r.id[:8].upper()}",
            category=r.category,
            subject=r.subject,
            status="received",
            created_at=r.created_at,
        )
        for r in rows
    ]
