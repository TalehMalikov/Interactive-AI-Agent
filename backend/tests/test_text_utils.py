from utils.text_utils import strip_links_for_tts, ensure_data_url


def test_strip_links_for_tts_removes_spotify_link():
    text = "Check out this song (https://open.spotify.com/track/123)"
    assert strip_links_for_tts(text) == "Check out this song"


def test_strip_links_for_tts_keeps_text_without_links():
    text = "Just a normal message"
    assert strip_links_for_tts(text) == "Just a normal message"


def test_strip_links_for_tts_removes_multiple_links():
    text = "Track one (https://open.spotify.com/track/1) and track two (https://open.spotify.com/track/2)"
    assert strip_links_for_tts(text) == "Track one  and track two"


def test_ensure_data_url_adds_prefix():
    result = ensure_data_url("iVBORw0KGgo...")
    assert result == "data:image/jpeg;base64,iVBORw0KGgo..."


def test_ensure_data_url_keeps_existing_prefix():
    already_prefixed = "data:image/png;base64,iVBORw0KGgo..."
    assert ensure_data_url(already_prefixed) == already_prefixed


def test_ensure_data_url_strips_whitespace():
    result = ensure_data_url("  iVBORw0KGgo...  ")
    assert result == "data:image/jpeg;base64,iVBORw0KGgo..."
