from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import config
from routers import health, voice, chat, spotify, vision

app = FastAPI(title="DJ Vivian API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(voice.router)
app.include_router(chat.router)
app.include_router(spotify.router)
app.include_router(vision.router)
