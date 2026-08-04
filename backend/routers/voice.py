"""
Speech-to-text and text-to-speech, both backed by OpenAI.
"""

import logging
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse, Response
from services.openai_service import openai_service
from utils.text_utils import strip_links_for_tts

logger = logging.getLogger("uvicorn.error")
router = APIRouter(tags=["voice"])


@router.post("/stt")
async def speech_to_text(file: UploadFile = File(...)):
    """
    Convert audio to text using OpenAI Whisper.

    Args:
        file: Audio file upload

    Returns:
        JSON with transcribed text
    """
    try:
        audio_bytes = await file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty audio file")

        text = openai_service.transcribe_audio(
            audio_bytes,
            filename=file.filename or "audio.webm"
        )
        return {"text": text}

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("STT error")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/tts")
async def text_to_speech(text: str = Form(...)):
    """
    Convert text to speech using OpenAI TTS.
    Removes Spotify links before processing.

    Args:
        text: Text to convert to speech

    Returns:
        Audio file (MP3)
    """
    # Clean text (remove Spotify links)
    clean_text = strip_links_for_tts(text)

    if not clean_text.strip():
        raise HTTPException(status_code=400, detail="Missing or empty text")

    try:
        audio_bytes = openai_service.text_to_speech(clean_text)

        if not audio_bytes:
            raise HTTPException(status_code=502, detail="Empty audio from TTS")

        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": 'inline; filename="speech.mp3"',
                "Cache-Control": "no-store",
                "Accept-Ranges": "bytes",
                "Content-Length": str(len(audio_bytes)),
            },
        )

    except Exception as e:
        logger.exception("TTS error")
        raise HTTPException(status_code=500, detail=f"TTS error: {str(e)}")
