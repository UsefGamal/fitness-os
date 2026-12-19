"""Drawn pictures for moves the public-domain photos don't show (Dec 2026).

Follow along, the Plan's warm-up list and the move's own page look for a
picture in this order:
  1. a photo from free-exercise-db (content/exercise_photos.py),
  2. a RepDB drawing (EXERCISE_DRAWINGS below),
  3. one of our own drawings (MOVE_ART below, drawn in
     mobile/src/components/MoveArt.jsx, so it follows the palette and theme).

RepDB (https://repdb.co) gives its free-tier drawings for use inside apps,
free or paid, as long as the app credits it ("Exercise data by RepDB",
Settings > About) and nobody republishes the set as a dataset. So the repo
only keeps the names below; scripts/fetch_exercise_drawings.py downloads
just these files at the pinned commit into the APK build (gitignored), like
the photos. Never feed the drawings to an image generator (their licence,
term 5). Each one was checked by eye: some RepDB drawings show the wrong
move ("Doorway Chest Stretch" is a flexing pose), so add new ones only
after looking at them.

Each EXERCISE_DRAWINGS row: our name (as a plan line spells it, without the
amount) -> the drawing files, start pose first. One file is a hold.
"""

REPDB_REPO = "https://github.com/RepDB/exercise-dataset"
REPDB_COMMIT = "240f80216db18050f19d9cd8402ca126476d2b96"
REPDB_CREDIT = "Exercise data by RepDB (repdb.co)"

EXERCISE_DRAWINGS = {
    "Pike Push-up": ["pike-push-ups-start", "pike-push-ups-peak"],
    "Incline Pike Push-up": ["pike-push-ups-start", "pike-push-ups-peak"],
    "Feet-elevated Pike Push-up": ["pike-push-ups-start", "pike-push-ups-peak"],
    "Wall Sit": ["wall-sit-main"],
    "Bird Dog": ["bird-dog-start", "bird-dog-peak"],
    "Knee Push-up": ["knee-push-ups-start", "knee-push-ups-peak"],
    "Wall Push-up": ["wall-push-ups-start", "wall-push-ups-peak"],
    "Archer Push-up": ["archer-push-ups-start", "archer-push-ups-peak"],
    "Copenhagen Plank": ["copenhagen-plank-main"],
    "Standing Torso Twist": ["torso-twists-main"],
    "Front Leg Swing": ["leg-swing-front-to-back-start", "leg-swing-front-to-back-peak"],
    "Leg swings": ["leg-swing-front-to-back-start", "leg-swing-front-to-back-peak"],
    "Pull-up Negative": ["negative-pull-ups-start", "negative-pull-ups-peak"],
    "Single-leg Calf Raise": ["single-leg-calf-raise-start", "single-leg-calf-raise-peak"],
    "Long-lever Plank": ["plank-main"],
    "Step-up": ["step-ups-start", "step-ups-peak"],
    "Side-lying Leg Raise": ["side-lying-hip-abduction-start", "side-lying-hip-abduction-peak"],
}

# Plan lines that are time, not a move ("5 min easy walk or bike"): only a
# line that gives minutes, and the pattern that comes first in it (lower
# case) picks the picture. A RepDB
# file name, or "art:<key>" for one of our own drawings.
TIMED_LINE_PICTURES = [
    ("jog", "art:jog"),
    ("breath", "art:breathe"),
    ("foam roll", "art:roll"),
    ("cycling", "stationary-bike-main"),
    ("bike", "stationary-bike-main"),
    ("walk", "walking-main"),
    ("easy pace", "walking-main"),
]

# Our own drawings, for moves neither picture set shows: name -> key in
# MoveArt.jsx (each key has a start and an end pose there).
MOVE_ART = {
    "Wall Slide": "wall-slide",
    "Forward Wall": "forward-wall",
    "Floor Slides": "floor-slides",
    "Y-Bench": "y-bench",
    "Scapula Push Plus": "scap-push-plus",
    "Scapular retractions": "scap-retraction",
    "Tibia Wall": "tibia-wall",
    "Reverse Snow Angel": "snow-angel",
    "Plank Shoulder Taps": "shoulder-taps",
    "Knee Plank": "knee-plank",
    "Hollow Body Hold": "hollow",
    "Hollow Hold": "hollow",
    "Shoulder Rolls": "shoulder-rolls",
    "Reach and Pull-down": "reach-pull",
    "Chest doorway stretch": "doorway",
    "Lower Body Warm-up": "lower-warmup",
    "Jog in place": "jog",
    # RepDB shows a free handstand and a full pistol: harder than these steps.
    "Wall Handstand Hold": "wall-handstand",
    "Box Pistol Squat": "box-pistol",
}


def drawing_files() -> list[str]:
    """Every RepDB file the app uses, once each, sorted."""
    files = {f for row in EXERCISE_DRAWINGS.values() for f in row}
    files |= {p for _, p in TIMED_LINE_PICTURES if not p.startswith("art:")}
    return sorted(files)
