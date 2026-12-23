from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .predictor import (
    load_routes,
    recommend_departure
)

from .schemas import (
    PredictionRequest,
    PredictionResponse,
    Route
)


app = FastAPI(
    title="TrafficCast API",
    description="Arrival-time-based commute planning API",
    version="0.1.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


ROUTES = load_routes()


@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "service": "trafficcast-api"
    }


@app.get("/routes", response_model=list[Route])
def get_routes():

    return [
        Route(
            id=route["id"],
            origin=route["origin"],
            destination=route["destination"],
            distance_km=route["distance_km"]
        )
        for route in ROUTES
    ]


@app.post(
    "/predict",
    response_model=PredictionResponse
)
def predict(request: PredictionRequest):

    route = next(
        (
            route
            for route in ROUTES
            if route["id"] == request.route_id
        ),
        None
    )

    if route is None:

        raise HTTPException(
            status_code=404,
            detail="Route not found"
        )

    if request.arrival_time.tzinfo is None:

        raise HTTPException(
            status_code=400,
            detail="arrival_time must include a timezone"
        )

    result = recommend_departure(
        route=route,
        arrival_time=request.arrival_time,
        step_minutes=request.step_minutes,
        buffer_minutes=request.buffer_minutes
    )

    recommendation = result["recommended"]

    return PredictionResponse(
        route=Route(
            id=route["id"],
            origin=route["origin"],
            destination=route["destination"],
            distance_km=route["distance_km"]
        ),

        requested_arrival=request.arrival_time,

        recommended_departure=(
            recommendation["departure_time"]
            if recommendation else None
        ),

        recommended_travel_minutes=(
            recommendation["travel_minutes"]
            if recommendation else None
        ),

        buffer_minutes=request.buffer_minutes,

        options=result["options"],

        data_mode="synthetic_demo",

        note=(
            "Demo estimate only. Uses synthetic "
            "time-of-day multipliers, not live traffic "
            "data or a trained prediction model."
        )
    )