"""
Tests for SpotifyService.format_results - pure parsing logic, no network
calls, so no Spotify credentials are needed.
"""

from services.spotify_service import spotify_service


def test_format_track_results():
    raw = {
        "tracks": {
            "items": [
                {
                    "name": "Song A",
                    "artists": [{"name": "Artist A"}],
                    "external_urls": {"spotify": "https://open.spotify.com/track/1"},
                }
            ]
        }
    }
    result = spotify_service.format_results(raw)
    assert result == [
        {"name": "Song A", "artist": "Artist A", "url": "https://open.spotify.com/track/1"}
    ]


def test_format_playlist_results():
    raw = {
        "playlists": {
            "items": [
                {
                    "name": "Chill Vibes",
                    "external_urls": {"spotify": "https://open.spotify.com/playlist/1"},
                },
                None,  # Spotify's API can return null items in a playlist search
            ]
        }
    }
    result = spotify_service.format_results(raw)
    assert result == [
        {"name": "Chill Vibes", "artist": "Playlist", "url": "https://open.spotify.com/playlist/1"}
    ]


def test_format_artist_results():
    raw = {
        "artists": {
            "items": [
                {"name": "Artist A", "external_urls": {"spotify": "https://open.spotify.com/artist/1"}}
            ]
        }
    }
    result = spotify_service.format_results(raw)
    assert result == [
        {"name": "Artist A", "artist": "Artist", "url": "https://open.spotify.com/artist/1"}
    ]


def test_format_album_results():
    raw = {
        "albums": {
            "items": [
                {
                    "name": "Album A",
                    "artists": [{"name": "Artist A"}],
                    "external_urls": {"spotify": "https://open.spotify.com/album/1"},
                }
            ]
        }
    }
    result = spotify_service.format_results(raw)
    assert result == [
        {"name": "Album A", "artist": "Artist A", "url": "https://open.spotify.com/album/1"}
    ]


def test_format_results_skips_items_without_url():
    raw = {"tracks": {"items": [{"name": "No URL", "artists": [{"name": "Artist"}], "external_urls": {}}]}}
    assert spotify_service.format_results(raw) == []


def test_format_results_limits_to_three():
    raw = {
        "tracks": {
            "items": [
                {
                    "name": f"Song {i}",
                    "artists": [{"name": "Artist"}],
                    "external_urls": {"spotify": f"https://open.spotify.com/track/{i}"},
                }
                for i in range(5)
            ]
        }
    }
    assert len(spotify_service.format_results(raw)) == 3


def test_format_results_empty_response():
    assert spotify_service.format_results({}) == []
