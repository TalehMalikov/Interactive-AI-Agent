"""
Configuration module for loading environment variables and app settings.
Centralizes all API keys and configuration in one place.
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """Application configuration class"""
    
    # OpenAI Configuration
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    if not OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is missing from environment variables")
    
    # Spotify Configuration
    SPOTIFY_CLIENT_ID = os.getenv("SPOTIFY_CLIENT_ID")
    SPOTIFY_CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET")

    # App Settings
    CORS_ORIGINS = ["*"]  # Configure this for production
    DEBUG = os.getenv("DEBUG", "False").lower() == "true"

# Create a singleton instance
config = Config()