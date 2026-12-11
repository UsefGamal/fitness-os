"""Ready-made routines (E4-S18): every template is a plan the app can run."""

import pytest

from content import gym_exercises, routines
from tests.test_content_contract import GYM_ONLY, GYM_WORDS

SEEDED = {name for _group, name, _kit in gym_exercises.SEED_EXERCISES}
BY_ID = {r["id"]: r for r in routines.ROUTINES}


def test_the_templates():
    assert list(BY_ID) == [
        "starter-3", "starter-2", "full-body-3", "full-body-2", "upper-lower-4", "ppl-3", "ul-ppl-5", "ul-ppl", "body-part-5", "home-3",
        "strength-5x5", "strength-size-4", "three-tier-4", "bar-floor-3", "circuit-20", "walk-to-run-3", "cardio-fitness-3",
        "padel-2", "football-2", "runner-2",
    ]


@pytest.mark.parametrize("routine", routines.ROUTINES, ids=lambda r: r["id"])
def test_schedule_names_real_sessions(routine):
    keys = {d["key"] for d in routine["program"]}
    on = [e["session"] for e in routine["schedule"] if e["session"] != "rest"]
    assert len(routine["schedule"]) == 7
    assert set(on) == keys, "every session is on the week and every day names a session"
    assert routine["days"] == len(on)


@pytest.mark.parametrize("routine", routines.ROUTINES, ids=lambda r: r["id"])
def test_never_to_failure(routine):
    for day in routine["program"]:
        for ex in day["exercises"]:
            assert ex.get("rir") != "0", (day["key"], ex["name"])
            assert ex["rest_sec"], (day["key"], ex["name"])


@pytest.mark.parametrize("routine", [r for r in routines.ROUTINES if r["place"] == "gym"], ids=lambda r: r["id"])
def test_gym_moves_are_loggable(routine):
    missing = [ex["name"] for day in routine["program"] for ex in day["exercises"] if ex["name"] not in SEEDED and not ex.get("equipment") and not ex.get("bodyweight")]
    assert missing == []


def test_extra_kit_is_only_for_unseeded_moves():
    assert not set(routines.EXTRA_KIT) & SEEDED
    kits = {kit for _g, _n, kit in gym_exercises.SEED_EXERCISES}
    assert set(routines.EXTRA_KIT.values()) <= kits


@pytest.mark.parametrize("routine", [r for r in routines.ROUTINES if r["place"] == "home"], ids=lambda r: r["id"])
def test_home_routines_need_no_gym(routine):
    for day in routine["program"]:
        for ex in day["exercises"]:
            assert ex["name"] not in GYM_ONLY, ex["name"]
            assert not any(w in f" {ex['name'].lower()} " for w in GYM_WORDS), ex["name"]
            assert ex.get("bodyweight") is True


def test_body_part_split_has_one_muscle_a_day():
    labels = [d["label"] for d in BY_ID["body-part-5"]["program"]]
    assert labels == ["Chest", "Back", "Legs", "Shoulders", "Arms"]


def test_no_brand_names():
    """RT-2: routines are named by what they are, never after a programme brand."""
    brands = ("stronglifts", "starting strength", "gzcl", "phul", "phat", "couch to 5k", "c25k", "recommended routine", "darebee", "5/3/1", "madcow", "nsuns")
    for r in routines.ROUTINES:
        text = f"{r['name']} {r['about']}".lower()
        assert not any(b in text for b in brands), r["id"]


def test_routine_names_are_unique():
    """T-12: two plans with one name read as the same plan."""
    names = [r["name"] for r in routines.ROUTINES]
    assert len(names) == len(set(names)), sorted(n for n in names if names.count(n) > 1)


@pytest.mark.parametrize("routine", routines.ROUTINES, ids=lambda r: r["id"])
def test_no_promises_the_content_does_not_keep(routine):
    """T-10: no "injury-free", no "5 km" the plan doesn't reach."""
    text = f"{routine['name']} {routine.get('about', '')}".lower()
    assert "injury-free" not in text and "injury free" not in text
    assert "5 km" not in text and "5k " not in text

def test_every_routine_has_a_shelf():
    shelves = {r["id"]: r["shelf"] for r in routines.ROUTINES}
    assert set(shelves.values()) <= {"gym", "home", "sport", "cardio"}
    assert set(routines.SHELVES) <= set(shelves)
    for r in routines.ROUTINES:
        if r["id"] not in routines.SHELVES:
            assert r["shelf"] == ("home" if r["place"] == "home" else "gym")
