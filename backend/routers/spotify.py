"""
Direct Spotify search, outside of the chat/tool-calling flow.
"""

import logging
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from services.spotify_service import spotify_service

logger = logging.getLogger("uvicorn.error")
router = APIRouter(prefix="/spotify", tags=["spotify"])


@router.get("/search")
def spotify_search(query: str, type_: str = "track"):
    """
    Direct Spotify search endpoint.

    Args:
        query: Search query
        type_: Search type (track, artist, playlist, album)

    Returns:
        JSON list of formatted results
    """
    try:
        raw_results = spotify_service.search(query, type_)
        formatted_results = spotify_service.format_results(raw_results)
        return formatted_results
    except Exception as e:
        logger.exception("Spotify search error")
        return JSONResponse(status_code=500, content={"error": str(e)})
