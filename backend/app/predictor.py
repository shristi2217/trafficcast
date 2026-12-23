import json

from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo


DATA_FILE = (
    Path(__file__).parent
    / "data"
    / "demo_routes.json"
)

INDIA_TZ = ZoneInfo("Asia/Kolkata")


def load_routes() -> list[dict[str, Any]]:
    """
    Load the available routes from our JSON dataset.
    """

    with DATA_FILE.open(
        "r",
        encoding="utf-8"
    ) as file:

        data = json.load(file)

    return data["routes"]


def estimate_minutes(
    route: dict[str, Any],
    departure: datetime
) -> int:
    """
    Estimate journey duration using synthetic
    time-of-day traffic multipliers.

    This is a baseline demonstration, not ML.
    """

    local_departure = departure.astimezone(
        INDIA_TZ
    )

    hour = (
        local_departure.hour
        + local_departure.minute / 60
    )

    multiplier = 1.0

    for profile in route["profiles"]:

        if (
            profile["start"]
            <= hour
            < profile["end"]
        ):

            multiplier = profile["multiplier"]
            break

    estimated_minutes = (
        route["base_minutes"] * multiplier
    )

    return max(1, round(estimated_minutes))


def recommend_departure(
    route: dict[str, Any],
    arrival_time: datetime,
    step_minutes: int = 5,
    buffer_minutes: int = 10
) -> dict[str, Any]:
    """
    Find the latest departure slot that meets
    the requested arrival deadline.
    """

    options = []
    recommended = None

    total_steps = (4 * 60) // step_minutes

    for i in range(total_steps, -1, -1):

        departure = arrival_time - timedelta(
            minutes=i * step_minutes
        )

        travel_minutes = estimate_minutes(
            route,
            departure
        )

        estimated_arrival = departure + timedelta(
            minutes=travel_minutes + buffer_minutes
        )

        meets_deadline = (
            estimated_arrival <= arrival_time
        )

        options.append({
            "departure_time": departure,
            "estimated_minutes": travel_minutes,
            "estimated_arrival": estimated_arrival,
            "meets_deadline": meets_deadline
        })

        if meets_deadline:

            recommended = {
                "departure_time": departure,
                "travel_minutes": travel_minutes
            }

    return {
        "recommended": recommended,
        "options": sorted(
            options,
            key=lambda option: option["departure_time"]
        )
    }