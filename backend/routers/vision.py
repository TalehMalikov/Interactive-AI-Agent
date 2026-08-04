"""
Camera snapshot + Herdora mood analysis. Together these formed the "idle
check-in" feature (currently disabled on the frontend - see frontend
App.js). /camera/snapshot only works when the backend runs somewhere with
a real webcam attached (local dev); it always fails on Render. See
backend/README.md.
"""

import base64
import logging
import cv2
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.openai_service import openai_service
from services.herdora_service import herdora_service

logger = logging.getLogger("uvicorn.error")
router = APIRouter(tags=["vision"])


class HerdoraRequest(BaseModel):
    image_base64: str
    prompt: str = "Describe this image."
    max_tokens: int = 256


class HerdoraTextRequest(BaseModel):
    hedora_text: str


@router.get("/camera/snapshot")
def camera_snapshot():
    """
    Capture a frame from the default camera.

    Returns:
        JSON with base64 encoded image
    """
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        raise HTTPException(status_code=500, detail="Cannot open camera")

    ret, frame = cap.read()
    cap.release()

    if not ret:
        raise HTTPException(status_code=500, detail="Failed to grab frame")

    ok, buf = cv2.imencode(".jpg", frame)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to encode frame")

    img_base64 = base64.b64encode(buf).decode("utf-8")
    return {"image_base64": img_base64}


@router.post("/get_hedora_text")
def get_herdora_text(body: HerdoraRequest):
    """
    Analyze an image using Herdora vision model.

    Args:
        body: Request with image_base64, prompt, and max_tokens

    Returns:
        JSON with analysis text
    """
    try:
        text = herdora_service.analyze_image(
            body.image_base64,
            body.prompt,
            body.max_tokens
        )
        return {"text": text}
    except Exception as e:
        logger.exception("Herdora analysis error")
        raise HTTPException(status_code=502, detail=f"Herdora request failed: {e}")


@router.post("/chat_from_hedora_text")
def chat_from_herdora_text(body: HerdoraTextRequest):
    """
    Convert Herdora mood description into friendly music-focused message.

    Args:
        body: Request with hedora_text (mood description)

    Returns:
        JSON with friendly conversational reply
    """
    try:
        reply = openai_service.create_friendly_message(body.hedora_text)
        return {"reply": reply}
    except Exception as e:
        logger.exception("Chat from Herdora text error")
        raise HTTPException(status_code=502, detail=f"OpenAI request failed: {e}")
