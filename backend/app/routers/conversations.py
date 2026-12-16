from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.db_models import ConversationDB, UserDB
from app.dependencies import get_current_user_optional
from app.models import ConversationOut, MessageOut

router = APIRouter(prefix="/conversations", tags=["conversations"])


def _derive_title(conversation: ConversationDB) -> str:
    first_user_message = next((m for m in conversation.messages if m.role == "user"), None)
    if not first_user_message:
        return "New conversation"
    text = first_user_message.content.strip()
    return text if len(text) <= 60 else text[:57] + "..."


@router.get("", response_model=list[ConversationOut])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: UserDB | None = Depends(get_current_user_optional),
):
    # Unlike tickets, chat history is private even to agents/admins - everyone
    # only ever sees their OWN conversations here. An anonymous caller has no
    # identity to scope "their" conversations to, so there's nothing to list.
    if current_user is None:
        return []

    conversations = (
        db.query(ConversationDB)
        .filter(ConversationDB.user_id == current_user.id)
        .order_by(ConversationDB.id.desc())
        .all()
    )
    return [
        ConversationOut(id=c.id, created_at=c.created_at, title=_derive_title(c)) for c in conversations
    ]


@router.get("/{conversation_id}/messages", response_model=list[MessageOut])
def get_conversation_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: UserDB | None = Depends(get_current_user_optional),
):
    conversation = db.get(ConversationDB, conversation_id)
    # Same shape as the ownership check on GET /tickets/{id} - 404 either way
    # so a mismatched id doesn't reveal whether the conversation even exists.
    if not conversation or current_user is None or conversation.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation.messages
