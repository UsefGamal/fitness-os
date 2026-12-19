"""The drawn pictures (content/exercise_drawings.py) and their fetch script."""

import re
import sys
from pathlib import Path

from content.exercise_drawings import (
    EXERCISE_DRAWINGS,
    MOVE_ART,
    REPDB_COMMIT,
    REPDB_CREDIT,
    TIMED_LINE_PICTURES,
    drawing_files,
)
from content.exercise_photos import EXERCISE_PHOTOS

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tests"))
sys.path.insert(0, str(ROOT / "scripts"))

from test_exercise_photos import _our_names  # noqa: E402

FILE = re.compile(r"^[a-z0-9-]+-(start|peak|main)$")


def test_commit_and_credit():
    assert len(REPDB_COMMIT) == 40
    assert "RepDB" in REPDB_CREDIT and "repdb.co" in REPDB_CREDIT


def test_files_are_repdb_names_start_first():
    for name, files in EXERCISE_DRAWINGS.items():
        assert 1 <= len(files) <= 2, name
        assert all(FILE.match(f) for f in files), name
        if len(files) == 2:
            assert files[0].endswith("-start") and files[1].endswith("-peak"), name
        else:
            assert files[0].endswith("-main"), name
    for _, pic in TIMED_LINE_PICTURES:
        assert pic.startswith("art:") or FILE.match(pic), pic


def test_only_names_moves_we_play():
    moves = _our_names()
    assert set(EXERCISE_DRAWINGS) <= moves
    assert set(MOVE_ART) <= moves


def test_a_photo_never_hides_a_drawing():
    # Photos come first, so a name in both tables would never show its drawing.
    low = {k.lower() for k in EXERCISE_PHOTOS}
    assert not [n for n in [*EXERCISE_DRAWINGS, *MOVE_ART] if n.lower() in low]


def test_every_art_key_is_drawn():
    js = (ROOT / "mobile" / "src" / "lib" / "moveArt.js").read_text(encoding="utf-8")
    keys = set(MOVE_ART.values()) | {p[4:] for _, p in TIMED_LINE_PICTURES if p.startswith("art:")}
    for key in keys:
        assert f"'{key}': [" in js, key


def test_drawing_files_are_unique_and_complete():
    files = drawing_files()
    assert files == sorted(set(files))
    assert {f for row in EXERCISE_DRAWINGS.values() for f in row} <= set(files)
