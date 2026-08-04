# Backend

FastAPI service behind DJ Vivian.

## Setup

```
cp .env.example .env   # fill in OPENAI_API_KEY, SPOTIFY_CLIENT_ID/SECRET, HERDORA_API_KEY
pip install -r requirements.txt
uvicorn app:app --reload
```

Imports inside the app (`from config import config`, etc.) are relative to
this directory, so run uvicorn with `backend/` as the working directory —
or from elsewhere with `--app-dir backend` (that's what `render.yaml` does).

## Structure

```
app.py         # FastAPI app, CORS, router registration only
routers/        # one module per feature area
  health.py
  voice.py       # /stt, /tts
  chat.py         # /chat
  spotify.py       # /spotify/search
  vision.py         # /camera/snapshot, /get_hedora_text, /chat_from_hedora_text
services/         # OpenAI, Spotify, Herdora API clients
utils/             # session state, text helpers
```

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /` | health check |
| `POST /stt` | audio → text (Whisper) |
| `POST /tts` | text → speech (mp3) |
| `POST /chat` | chat with Vivian; can call Spotify search as a tool |
| `GET /spotify/search` | direct Spotify search |
| `POST /get_hedora_text` | describe an image's mood (Herdora vision) |
| `POST /chat_from_hedora_text` | turn a mood description into a chat reply |
| `GET /camera/snapshot` | grab a frame from the server's webcam |

`/camera/snapshot` only works when the backend runs somewhere with a real
camera attached (local dev) — it always fails on Render. The frontend
feature that used it (auto mood check-in) is currently disabled; the
endpoint itself is left in place for local experimentation.

## Tests

```
pip install -r requirements.txt -r requirements-dev.txt
pytest
```

Tests cover the pure logic (text utils, session manager, Spotify result
parsing) and a health-check smoke test — no live OpenAI/Spotify/Herdora
calls. `tests/conftest.py` sets dummy API keys so the app can import
without real credentials.
