from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class CvReading(BaseModel):
    vehicle_id: int = Field(gt=0)
    people_count: int = Field(ge=0)
    ts: Optional[datetime] = None