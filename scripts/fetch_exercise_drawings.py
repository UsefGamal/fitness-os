"""Fetch the RepDB drawings the phone app bundles (content/exercise_drawings.py).

    python scripts/fetch_exercise_drawings.py mobile/public/exercise-art

Downloads only the files content/exercise_drawings.py names, from RepDB's
free tier at the pinned commit, and writes:
    <out>/<file>.webp   the drawings, as RepDB publishes them (about 10 KB each)
    <out>/NOTICE.txt    where they come from and the credit line
    <out>/stamp.json    the commit and file list, so a rebuild skips the download

The output is gitignored: RepDB's licence lets apps use the drawings but
not republish the set, so the repo keeps names only.
"""

import json
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from content.exercise_drawings import REPDB_COMMIT, REPDB_CREDIT, REPDB_REPO, drawing_files  # noqa: E402

RAW = "https://raw.githubusercontent.com/RepDB/exercise-dataset/{commit}/images/flat/{name}.webp"


def _get(url: str) -> bytes:
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return r.read()
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))
    raise AssertionError("unreachable")


def main() -> None:
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "exercise-art")
    files = drawing_files()
    stamp = {"commit": REPDB_COMMIT, "files": files}
    stamp_file = out / "stamp.json"
    if stamp_file.is_file() and all((out / f"{f}.webp").is_file() for f in files):
        try:
            if json.loads(stamp_file.read_text(encoding="utf-8")) == stamp:
                print(f"{out} already has the RepDB drawings at {REPDB_COMMIT[:7]}, skipping")
                return
        except ValueError:
            pass
    out.mkdir(parents=True, exist_ok=True)
    for name in files:
        data = _get(RAW.format(commit=REPDB_COMMIT, name=name))
        if not data.startswith(b"RIFF") or data[8:12] != b"WEBP":
            raise SystemExit(f"{name}: not a WebP file")
        (out / f"{name}.webp").write_bytes(data)
    (out / "NOTICE.txt").write_text(
        f"Exercise drawings: RepDB free tier, {REPDB_REPO} (commit {REPDB_COMMIT}).\n"
        f"Used inside the app under RepDB's free-tier licence (LICENSE-DATA.md): {REPDB_CREDIT}.\n"
        "Not for redistribution as a dataset.\n",
        encoding="utf-8",
    )
    stamp_file.write_text(json.dumps(stamp), encoding="utf-8")
    print(f"wrote {len(files)} RepDB drawings to {out}")


if __name__ == "__main__":
    main()
