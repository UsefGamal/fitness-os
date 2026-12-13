"""The warm-up drill table (content/warmup_drills.py, WUP-1)."""

import re
from pathlib import Path

from content.warmup_drills import WARMUP_DRILLS, WARMUP_MAX, WARMUP_OPENER

ROOT = Path(__file__).resolve().parents[1]
MUSCLE_KEYS = set(re.findall(r"\{ key: '([a-z ]+)'", (ROOT / "mobile" / "src" / "lib" / "muscles.js").read_text(encoding="utf-8")))


def test_muscles_are_app_keys():
    for name, (_amount, _floor, muscles) in WARMUP_DRILLS.items():
        assert muscles and set(muscles) <= MUSCLE_KEYS, name


def test_amounts_are_short_and_play_on_the_timer():
    for name, (amount, floor, _m) in WARMUP_DRILLS.items():
        assert re.fullmatch(r"\d{1,2}( reps| each way|/side)", amount), name
        assert isinstance(floor, bool)
        assert "," not in name and not re.search(r"\d", name), name


def test_standing_before_floor():
    floors = [floor for _a, floor, _m in WARMUP_DRILLS.values()]
    assert floors == sorted(floors)


def test_every_muscle_but_shins_has_a_drill():
    covered = {m for _a, _f, muscles in WARMUP_DRILLS.values() for m in muscles}
    assert MUSCLE_KEYS - covered == {"shins"}
    assert 3 <= WARMUP_MAX <= 8
    assert WARMUP_OPENER


def test_every_drill_can_be_picked():
    """Each row is the first-muscle pick for at least one muscle."""
    firsts = {}
    for name, (_a, _f, muscles) in WARMUP_DRILLS.items():
        firsts.setdefault(muscles[0], name)
    assert set(firsts.values()) == set(WARMUP_DRILLS)
