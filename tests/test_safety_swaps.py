"""Safety swaps only name exercises the app knows (SAFE-2)."""

from content.exercise_targets import EXERCISE_TARGETS
from content.interval_program import INTERVAL_MOVES, PRESET_MOVES
from content.safety_swaps import AREAS, JUMPS, SWAPS


def test_limits_are_pregnancy_and_the_areas():
    assert set(SWAPS) == {"pregnancy", *AREAS, "impact"}


def test_every_name_is_a_known_exercise():
    for limit, table in SWAPS.items():
        for name, options in table.items():
            assert name in EXERCISE_TARGETS, f"{limit}: {name}"
            for o in options:
                assert o in EXERCISE_TARGETS, f"{limit}: {name} -> {o}"
                assert o != name, f"{limit}: {name} swaps to itself"


def test_a_swap_is_not_itself_unsafe_for_the_same_limit():
    for limit, table in SWAPS.items():
        for name, options in table.items():
            for o in options:
                assert o not in table, f"{limit}: {name} -> {o}, which is swapped too"


def test_pregnancy_knee_and_ankle_swap_every_jump():
    for limit in ("pregnancy", "knee", "ankle"):
        for name in JUMPS:
            assert SWAPS[limit].get(name), f"{limit}: {name} is not swapped"


def test_every_jumping_interval_move_has_a_swap():
    jumpy = [m for m in INTERVAL_MOVES if "Jump" in m or m == "Butt Kicks"]
    assert jumpy and set(jumpy) <= set(JUMPS)


def test_hiit_and_tabata_presets_keep_moves_with_no_jumping():
    for key in ("hiit", "tabata", "hiit45"):
        for m in PRESET_MOVES[key]:
            if m in SWAPS["impact"]:
                assert SWAPS["impact"][m], f"{key}: {m} would be left out"

