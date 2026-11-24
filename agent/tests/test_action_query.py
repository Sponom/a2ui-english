from agent_executor import action_to_query


def test_start_session_carries_level_and_topic():
    q = action_to_query("start_session", {"level": ["B1"], "topic": "travel"})
    assert q.startswith("START_SESSION") and "B1" in q and "travel" in q


def test_free_reply_carries_typed_text():
    q = action_to_query("free_reply", {"text": "I goes to the station"})
    assert q.startswith("FREE_REPLY") and "I goes to the station" in q


def test_choose_reply_carries_reply():
    q = action_to_query("choose_reply", {"reply": "Could I get a coffee?"})
    assert "Could I get a coffee?" in q


def test_check_answers_marks_empty_answers():
    q = action_to_query("check_answers", {"q1": ["b"], "q2": ""})
    assert q.startswith("CHECK_ANSWERS") and "q1: b" in q and "q2: (no answer)" in q


def test_check_answers_marks_unselected_choice():
    assert "q1: (no answer)" in action_to_query("check_answers", {"q1": [], "q2": "went"})


def test_next_exercise():
    assert action_to_query("next_exercise", {}).startswith("NEXT_EXERCISE")


def test_unknown_action_falls_back():
    assert action_to_query("unknown_thing", {"a": 1}) == "UNKNOWN_THING a: 1"
