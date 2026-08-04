# Backend

FastAPI service behind DJ Vivian.

## Setup

```
cp .env.example .env   # fill in OPENAI_API_KEY, SPOTIFY_CLIENT_ID/SECRET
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
services/         # OpenAI, Spotify API clients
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

## Tests

```
pip install -r requirements.txt -r requirements-dev.txt
pytest
```

Tests cover the pure logic (text utils, session manager, Spotify result
parsing) and a health-check smoke test — no live OpenAI/Spotify calls.
`tests/conftest.py` sets dummy API keys so the app can import without
real credentials.
