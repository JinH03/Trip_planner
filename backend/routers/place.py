from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from sqlalchemy.orm import Session

from backend.database import get_db
from backend.dependencies.auth import get_current_user
from backend.dependencies.ownership import get_owned_trip

from backend.dependencies.rate_limit import (
    enforce_place_search_rate_limit,
)

from backend.models import User

from backend.schemas.place import (
    PlaceCreate,
    PlaceResponse,
    PlaceSearchResult,
)

from backend.services.place import (
    create_place_service,
    resolve_destination_coordinates,
    search_places_service,
)

from backend.services.place_details import (
    get_google_place_details,
)


router = APIRouter(
    prefix="/places",
    tags=["places"],
)


@router.post(
    "",
    response_model=PlaceResponse,
    status_code=201,
    dependencies=[
        Depends(enforce_place_search_rate_limit),
    ],
)
def create_place(
    place: PlaceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_place_service(
        db=db,
        place_data=place,
    )


@router.get(
    "/search",
    response_model=list[PlaceSearchResult],
    dependencies=[
        Depends(enforce_place_search_rate_limit),
    ],
)
def search_places(
    query: str = Query(
        min_length=1,
        max_length=100,
    ),
    trip_id: int | None = Query(
        default=None,
        gt=0,
    ),
    latitude: float | None = Query(
        default=None,
        ge=-90,
        le=90,
    ),
    longitude: float | None = Query(
        default=None,
        ge=-180,
        le=180,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=400,
            detail="Both latitude and longitude are required",
        )

    if trip_id is not None:
        trip = get_owned_trip(
            db=db,
            trip_id=trip_id,
            user_id=current_user.id,
        )

        if latitude is None and longitude is None:
            try:
                latitude, longitude = (
                    resolve_destination_coordinates(
                        trip.destination
                    )
                )

            except HTTPException as exc:
                if exc.status_code not in (502, 503, 504):
                    raise

                latitude = None
                longitude = None

    return search_places_service(
        query=query,
        latitude=latitude,
        longitude=longitude,
    )


@router.get(
    "/details",
    response_model=PlaceSearchResult,
    dependencies=[
        Depends(enforce_place_search_rate_limit),
    ],
)
def get_place_details(
    external_place_id: str = Query(
        min_length=1,
        max_length=255,
    ),
    current_user: User = Depends(get_current_user),
):
    return get_google_place_details(
        external_place_id
    )