"""
Smoke test: confirms the FastAPI app builds and boots without hitting any
real external API. No live OpenAI/Spotify/Herdora calls happen here.
"""

from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


def test_health_check():
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"


def test_tts_rejects_empty_text():
    response = client.post("/tts", data={"text": ""})
    assert response.status_code == 400
