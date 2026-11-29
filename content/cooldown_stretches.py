"""Stretches for the cool-down after a session (STR-1).

After a workout, padel match or run, the app builds a short cool-down from
the muscles that session worked: the main muscles first, then the helpers,
at most COOLDOWN_MAX stretches, standing ones before floor ones so nobody
gets up and down. Written for Tafra (Nov 2026) in our own words; the photos
come from free-exercise-db (public domain) through content/exercise_photos.py.

Each row: name -> (hold, on the floor?, muscles it stretches, note). The
hold is what the follow-along timer plays ("30s/side" plays each side). The
first muscle is the one the stretch is for: the picker takes that row for
the muscle before a row that only also reaches it. Muscle keys match
mobile/src/lib/muscles.js. Holds are gentle, 20-45 s, no bouncing.
"""

COOLDOWN_MAX = 6

# Standing first, then floor, in the order they play.
COOLDOWN_STRETCHES = {
    "Cross-body Shoulder Stretch": ("30s/side", False, ["rear delts", "side delts", "rotator cuff"], None),
    "Hands-behind-back Chest Stretch": ("30s", False, ["chest", "front delts", "biceps"], None),
    "Wall Lat Stretch": ("30s/side", False, ["lats"], None),
    "Overhead Triceps Stretch": ("30s/side", False, ["triceps"], None),
    "Side Neck Stretch": ("20s/side", False, ["traps", "neck"], "no pulling on the head"),
    "Upper Back Stretch": ("30s", False, ["middle back"], None),
    "Standing Side Bend": ("20s/side", False, ["obliques"], None),
    "Standing Overhead Reach": ("30s", False, ["abdominals"], None),
    "Wall Calf Stretch": ("30s/side", False, ["calves"], None),
    "Kneeling Hip Flexor Stretch": ("30s/side", True, ["hip flexors", "quadriceps"], None),
    "Side-lying Quad Stretch": ("30s/side", True, ["quadriceps"], None),
    "Seated Hamstring Stretch": ("30s/side", True, ["hamstrings"], None),
    "Figure-four Glute Stretch": ("30s/side", True, ["glutes"], None),
    "Lying Knee-across Stretch": ("30s/side", True, ["abductors", "glutes", "lower back"], None),
    "Side-lying Groin Stretch": ("30s/side", True, ["adductors"], None),
    "Kneeling Forearm Stretch": ("30s", True, ["forearms"], "lean back only a little"),
    "Child's Pose": ("45s", True, ["lower back", "lats"], None),
}
