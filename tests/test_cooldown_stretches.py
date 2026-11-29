"""The cool-down stretch table (content/cooldown_stretches.py, STR-1)."""

import re
from pathlib import Path

from content.cooldown_stretches import COOLDOWN_MAX, COOLDOWN_STRETCHES
from content.exercise_photos import EXERCISE_PHOTOS
from content.interval_program import SESSION_MUSCLES

ROOT = Path(__file__).resolve().parents[1]
MUSCLE_KEYS = set(re.findall(r"\{ key: '([a-z ]+)'", (ROOT / "mobile" / "src" / "lib" / "muscles.js").read_text(encoding="utf-8")))


def test_muscles_are_app_keys():
    for name, (_hold, _floor, muscles, _note) in COOLDOWN_STRETCHES.items():
        assert muscles and set(muscles) <= MUSCLE_KEYS, name


def test_every_stretch_has_a_photo_and_a_timer_hold():
    for name, (hold, floor, _m, note) in COOLDOWN_STRETCHES.items():
        assert name in EXERCISE_PHOTOS, name
        assert re.fullmatch(r"\d{2}s(/side)?", hold), name
        assert isinstance(floor, bool)
        assert note is None or ("," not in note and not re.search(r"\d", note))


def test_standing_before_floor():
    floors = [floor for _h, floor, _m, _n in COOLDOWN_STRETCHES.values()]
    assert floors == sorted(floors)


def test_sport_and_cardio_muscles_are_covered():
    covered = {m for _h, _f, muscles, _n in COOLDOWN_STRETCHES.values() for m in muscles}
    for _words, main, _helpers in SESSION_MUSCLES:
        assert set(main) <= covered, main


def test_every_muscle_but_shins_has_a_stretch():
    covered = {m for _h, _f, muscles, _n in COOLDOWN_STRETCHES.values() for m in muscles}
    assert MUSCLE_KEYS - covered == {"shins"}
    assert 3 <= COOLDOWN_MAX <= 8


def test_every_stretch_can_be_picked():
    """Each row is the first-muscle pick for at least one muscle."""
    firsts = {}
    for name, (_h, _f, muscles, _n) in COOLDOWN_STRETCHES.items():
        firsts.setdefault(muscles[0], name)
    assert set(firsts.values()) == set(COOLDOWN_STRETCHES)
