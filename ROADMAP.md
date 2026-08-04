# Roadmap

Not doing DDD/onion architecture here - the app is too small for that.
Keeping it simple (routers/services/utils) so it stays easy to extend as
NVIDIA/ElevenLabs get added.

## 1. Clean up + tidy structure — done
- Removed broken Audio2Face submodule reference, dead files, unused config
- Backend split into `routers/` (one module per feature) instead of one
  340-line `app.py`
- Backend test suite (pytest) + frontend test fixed
- Fixed a real deploy bug: `render.yaml`'s uvicorn command couldn't boot

## 2. Documentation — done, ongoing
- README (root/backend/frontend), flow diagram, this roadmap
- Keep updating as the app changes, not a one-time pass

## 3. Deploy and verify it actually works end-to-end — in progress
- CI (GitHub Actions) now runs backend + frontend on every push
- Next: confirm a live deploy on Render (backend) works with real API keys,
  full mic -> chat -> Spotify -> TTS loop. Consider Vercel for the frontend
  if Render's free tier frontend hosting is limiting.

## 4. Auth + Postgres + memory-fed recommendations
- Moved up ahead of "better recommendations" below, since real
  recommendations need stored listening/chat history to work from
- User accounts, session history persisted (not just in-memory per
  `session_manager.py`), feed history back into the chat prompt

## 5. Better recommendation logic
- Depends on #4. Once there's real history to work with, decide the
  actual mechanism (embeddings? collaborative filtering? better prompting
  with retrieved history?)

## 6. Real avatar face (NVIDIA Audio2Face)
- The hard one - real-time facial animation/lip-sync, likely needs GPU +
  streaming. Revisit the Audio2Face-3D-Samples repo (removed from this
  repo as a broken reference, but the actual NVIDIA project is still
  where this would start)

## 7. ElevenLabs voice
- Swap/extend the TTS provider behind `openai_service.text_to_speech` -
  straightforward once there's a clean service interface to swap
