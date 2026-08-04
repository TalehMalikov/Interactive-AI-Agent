from utils.session_manager import SessionManager


def test_new_session_starts_with_system_prompt():
    manager = SessionManager()
    session = manager.get_session("s1")
    assert len(session) == 1
    assert session[0]["role"] == "system"


def test_get_session_is_stable_across_calls():
    manager = SessionManager()
    manager.add_message("s1", "user", "hi")
    session = manager.get_session("s1")
    assert len(session) == 2
    assert session[1] == {"role": "user", "content": "hi"}


def test_sessions_are_isolated_by_id():
    manager = SessionManager()
    manager.add_message("a", "user", "from a")
    manager.add_message("b", "user", "from b")
    assert manager.get_session("a")[1]["content"] == "from a"
    assert manager.get_session("b")[1]["content"] == "from b"


def test_add_tool_message():
    manager = SessionManager()
    manager.add_tool_message("s1", "call_1", '{"ok": true}')
    session = manager.get_session("s1")
    assert session[-1] == {
        "role": "tool",
        "tool_call_id": "call_1",
        "content": '{"ok": true}',
    }


def test_clear_session_removes_only_that_session():
    manager = SessionManager()
    manager.add_message("a", "user", "hi")
    manager.add_message("b", "user", "hi")
    manager.clear_session("a")
    assert "a" not in manager._sessions
    assert "b" in manager._sessions


def test_clear_all_sessions():
    manager = SessionManager()
    manager.add_message("a", "user", "hi")
    manager.add_message("b", "user", "hi")
    manager.clear_all_sessions()
    assert manager._sessions == {}
