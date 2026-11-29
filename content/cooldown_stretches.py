"""Stretches for the cool-down after a session (STR-1).

After a workout, padel match or run, the app builds a short cool-down from
the muscles that session worked: the main muscles first, then the helpers,
at most COOLDOWN_MAX stretches, standing ones before floor ones so nobody
gets up and down. Written for Tafra (Nov 2026) in our own words; the photos
come from free-exercise-db (public domain) through content/exercise_photos.py.

Each row: name -> (hold, on the floor?, muscles it stretches). The hold is
what the follow-along timer plays ("30s/side" plays each side). Muscle keys
match mobile/src/lib/muscles.js. Holds are gentle, 20-45 s, no bouncing.
"""

COOLDOWN_MAX = 6

# Standing first, then floor, in the order they play.
COOLDOWN_STRETCHES = {
    "Cross-body Shoulder Stretch": ("30s/side", False, ["rear delts", "side delts", "rotator cuff"]),
    "Hands-behind-back Chest Stretch": ("30s", False, ["chest", "front delts", "biceps"]),
    "Wall Lat Stretch": ("30s/side", False, ["lats"]),
    "Overhead Triceps Stretch": ("30s/side", False, ["triceps"]),
    "Side Neck Stretch": ("20s/side", False, ["traps", "neck"]),
    "Upper Back Stretch": ("30s", False, ["middle back"]),
    "Standing Side Bend": ("20s/side", False, ["obliques"]),
    "Standing Overhead Reach": ("30s", False, ["abdominals"]),
    "Wall Calf Stretch": ("30s/side", False, ["calves"]),
    "Kneeling Hip Flexor Stretch": ("30s/side", True, ["hip flexors", "quadriceps"]),
    "Side-lying Quad Stretch": ("30s/side", True, ["quadriceps"]),
    "Seated Hamstring Stretch": ("30s/side", True, ["hamstrings"]),
    "Figure-four Glute Stretch": ("30s/side", True, ["glutes"]),
    "Lying Knee-across Stretch": ("30s/side", True, ["abductors", "glutes", "lower back"]),
    "Side-lying Groin Stretch": ("30s/side", True, ["adductors"]),
    "Kneeling Forearm Stretch": ("30s", True, ["forearms"]),
    "Child's Pose": ("45s", True, ["lower back", "lats"]),
}
