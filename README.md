# DJ Vivian

[![CI](https://github.com/TalehMalikov/Interactive-AI-Agent/actions/workflows/ci.yml/badge.svg)](https://github.com/TalehMalikov/Interactive-AI-Agent/actions/workflows/ci.yml)

Voice-driven music-recommendation AI avatar. Talk or type, Vivian replies with
GPT, pulls real tracks/playlists/artists/albums from Spotify, and speaks back
via OpenAI TTS. Can also read a photo's mood (Herdora vision) and turn it into
a music-flavored chat message.

## Flow

![Flow diagram](docs/architecture/flow.svg)

## Stack

FastAPI backend (OpenAI Whisper/TTS/GPT-4o-mini, Spotify Web API, Herdora
vision) + React frontend. Deployed on Render — see `render.yaml`.

## Run it

**Backend:**
```
cd backend
cp .env.example .env   # fill in OPENAI_API_KEY, SPOTIFY_CLIENT_ID/SECRET, HERDORA_API_KEY
pip install -r requirements.txt
uvicorn app:app --reload
```
Visit `/docs` for the OpenAPI UI. More detail: `backend/README.md`.

**Frontend:**
```
cd frontend
npm install
npm start
```
Points at the deployed backend by default — copy `.env.example` to
`.env.local` and set `REACT_APP_API_BASE` to run against your local backend.

## Tests

```
cd backend && pip install -r requirements.txt -r requirements-dev.txt && pytest
cd frontend && npm test
```
Both run automatically on every push via GitHub Actions.

## Repo layout

```
backend/
  app.py                # FastAPI app + router registration
  config.py              # env-based settings
  routers/                # one module per feature area
  services/                # OpenAI, Spotify, Herdora clients
  utils/                    # session state, text helpers
  tests/
frontend/
  src/App.js              # single-page UI
render.yaml                # Render deploy config
```

See `backend/README.md` for the full endpoint list and `ROADMAP.md` for
what's planned next.
