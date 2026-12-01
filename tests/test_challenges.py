"""Challenge content (content/challenges.py): every ask is a daily quest,
training or the picked habit; safe lengths; notes for first/middle/last."""

from content.bonus_tasks import BONUS_TASKS
from content.challenges import CHALLENGES

DAILY = {t["key"] for t in BONUS_TASKS if t["frequency"] == "daily"} - {"extra_cardio"}


def test_ids_unique_and_lengths_sane():
    ids = [c["id"] for c in CHALLENGES]
    assert len(ids) == len(set(ids))
    for c in CHALLENGES:
        assert 7 <= c["days"] <= 31, c["id"]
        assert c["name"] and c["line"] and c["about"] and c["icon"]


def test_asks_are_known():
    for c in CHALLENGES:
        assert c["asks"] and all(c["asks"]), c["id"]
        for week in c["asks"]:
            for ask in week:
                assert ask == "training" or ask in DAILY or (ask == "pick" and c.get("pick")), (c["id"], ask)


def test_notes_for_first_middle_last():
    for c in CHALLENGES:
        assert set(c["notes"]) == {"first", "middle", "last"}, c["id"]


def test_no_unsafe_challenges():
    # No fixed water amounts, food rules, fasting outside Ramadan, cold or weight.
    text = " ".join(c["about"] + c["line"] for c in CHALLENGES).lower()
    for word in ("gallon", "litre", "cold shower", "weigh", "kg", "two workouts"):
        assert word not in text, word
    assert [c["id"] for c in CHALLENGES if c.get("ramadan_only")] == ["fast_and_strong"]
