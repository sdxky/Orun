from pydantic import BaseModel, Field
from datetime import datetime

class CvReading(BaseModel):
    vehicle_id: int = Field(gt=0)
    people_count: int = Field(ge=0)
    ts: datetime | None = None