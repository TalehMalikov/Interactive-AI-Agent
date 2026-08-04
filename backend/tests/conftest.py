"""
Shared pytest fixtures.

Config and the service singletons are instantiated at import time
(config.py raises if OPENAI_API_KEY is missing; herdora_service.py raises
if HERDORA_API_KEY is missing). Dummy values here let the app import
cleanly in CI without real credentials - no outbound network calls happen
just from importing.
"""

import os

os.environ.setdefault("OPENAI_API_KEY", "test-key")
os.environ.setdefault("HERDORA_API_KEY", "test-key")
os.environ.setdefault("SPOTIFY_CLIENT_ID", "test-id")
os.environ.setdefault("SPOTIFY_CLIENT_SECRET", "test-secret")
