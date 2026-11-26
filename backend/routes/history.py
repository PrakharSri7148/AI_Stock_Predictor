"""
routes/history.py
=================
GET /api/history  -- the last N predictions stored in SQLite (newest first).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database.db import Prediction, get_db
from database.schemas import HistoryResponse

router = APIRouter(prefix="/api", tags=["history"])


@router.get("/history", response_model=HistoryResponse)
def history_endpoint(
    limit: int = Query(20, ge=1, le=100, description="Max rows to return"),
    db: Session = Depends(get_db),
) -> HistoryResponse:
    rows = (
        db.query(Prediction)
        .order_by(Prediction.timestamp.desc())
        .limit(limit)
        .all()
    )
    return HistoryResponse(count=len(rows), items=[r.as_dict() for r in rows])
