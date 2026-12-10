"""Recovery session (red-team 3c, option A, Dec 2026).

A light day built from the week: an easy walk, stretches for the muscles
the last 7 days worked hardest (the cool-down stretch table,
content/cooldown_stretches.py), optional foam rolling and slow breathing.
The person picks how long: each length says how many minutes of walk, roll
and breathing and how many stretches. Weeks with no training stretch the
whole body, in RECOVERY_ALL_OVER order. Lines are what the follow-along
timer plays ("Easy walk, 8 min" plays 8 minutes).
"""

RECOVERY_LENGTHS = {
    10: {"walk": 2, "stretches": 6, "roll": 0, "breathe": 2},
    20: {"walk": 8, "stretches": 8, "roll": 0, "breathe": 3},
    35: {"walk": 15, "stretches": 10, "roll": 5, "breathe": 5},
}
RECOVERY_DEFAULT = 20

# Stretch keys (mobile/src/lib/muscles.js) for a week with nothing logged,
# and to fill a longer session after the week's muscles are covered.
RECOVERY_ALL_OVER = [
    "hamstrings", "hip flexors", "chest", "middle back", "glutes", "lats",
    "calves", "quadriceps", "rear delts", "lower back", "adductors", "triceps",
]

RECOVERY_LINES = {
    "walk": "Easy walk, {n} min",
    "roll": "Foam roll quads and calves (optional), {n} min",
    "breathe": "Slow breathing, {n} min",
}
