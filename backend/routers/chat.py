"""
Chat with DJ Vivian - GPT conversation with Spotify search as a tool call.
"""

import json
import logging
from fastapi import APIRouter, Form
from fastapi.responses import JSONResponse
from services.openai_service import openai_service
from services.spotify_service import spotify_service
from utils.session_manager import session_manager

logger = logging.getLogger("uvicorn.error")
router = APIRouter(tags=["chat"])

CHAT_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "search_spotify",
            "description": "Search for songs, artists, or playlists on Spotify",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Search query like artist or song"
                    },
                    "type_": {
                        "type": "string",
                        "enum": ["track", "artist", "playlist", "album"],
                        "description": "Type of search"
                    }
                },
                "required": ["query"]
            }
        }
    }
]


@router.post("/chat")
async def chat(
    prompt: str = Form(...),
    session_id: str = Form("default")
):
    """
    Chat with DJ Vivian. Supports Spotify tool calling.

    Args:
        prompt: User message
        session_id: Session identifier for conversation history

    Returns:
        JSON with assistant's reply
    """
    try:
        # Get session and add user message
        messages = session_manager.get_session(session_id)
        session_manager.add_message(session_id, "user", prompt)

        # Get initial GPT response
        response = openai_service.chat_completion(messages, tools=CHAT_TOOLS)
        choice = response.choices[0]
        message = choice.message

        # Track the most recent Spotify results so the frontend can render
        # a "Now Playing" card (with a real embed) instead of just parsing
        # the reply text for a link.
        spotify_results = []

        # Handle tool calls (Spotify search)
        if message.tool_calls:
            # Add assistant's tool request to session
            messages.append(message)

            # Process each tool call
            for tool_call in message.tool_calls:
                try:
                    logger.info(
                        f"Tool call: {tool_call.function.name} "
                        f"with args {tool_call.function.arguments}"
                    )

                    if tool_call.function.name == "search_spotify":
                        # Parse arguments
                        args = json.loads(tool_call.function.arguments)
                        query = args["query"]
                        search_type = args.get("type_", "track")

                        # Search Spotify
                        raw_results = spotify_service.search(query, search_type)
                        formatted_results = spotify_service.format_results(raw_results)
                        spotify_results = formatted_results

                        # Add tool response to session
                        session_manager.add_tool_message(
                            session_id,
                            tool_call.id,
                            json.dumps(formatted_results)
                        )
                    else:
                        # Unknown tool
                        session_manager.add_tool_message(
                            session_id,
                            tool_call.id,
                            json.dumps({"error": f"Unknown tool {tool_call.function.name}"})
                        )

                except Exception as e:
                    logger.exception("Tool handling error")
                    session_manager.add_tool_message(
                        session_id,
                        tool_call.id,
                        json.dumps({"error": str(e)})
                    )

            # Get final response after tool calls
            response = openai_service.chat_completion(messages)
            reply = response.choices[0].message.content
        else:
            # Normal conversation (no tools)
            reply = message.content

        # Save assistant's reply
        session_manager.add_message(session_id, "assistant", reply)

        return {"reply": reply, "tracks": spotify_results}

    except Exception as e:
        logger.exception("Chat error")
        return JSONResponse(status_code=500, content={"error": str(e)})
