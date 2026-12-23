from datetime import datetime

from pydantic import BaseModel, Field


class Route(BaseModel):
    id: str
    origin: str
    destination: str
    distance_km: float


class PredictionRequest(BaseModel):
    route_id: str
    arrival_time: datetime

    step_minutes: int = Field(
        default=5,
        ge=5,
        le=30
    )

    buffer_minutes: int = Field(
        default=10,
        ge=0,
        le=60
    )


class DepartureOption(BaseModel):
    departure_time: datetime
    estimated_minutes: int
    estimated_arrival: datetime
    meets_deadline: bool


class PredictionResponse(BaseModel):
    route: Route
    requested_arrival: datetime

    recommended_departure: datetime | None
    recommended_travel_minutes: int | None

    buffer_minutes: int
    options: list[DepartureOption]

    data_mode: str
    note: str