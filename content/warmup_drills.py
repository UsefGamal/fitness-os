"""Warm-up drills picked from the muscles a session trains (WUP-1, Dec 2026).

Before a gym day the app plays the day's opener (an easy walk or bike), then
short moving drills for the muscles today's exercises work. The drills come
from the day's actual exercises, so a swap, a safety change or an own
workout changes them too. A plan's own warm-up items stay when they still
fit today's muscles; this table fills the muscles they leave out, up to
WARMUP_MAX lines in all. Written for Tafra in our own words.

Each row: name -> (amount, on the floor?, muscles it warms). The amount is
what the follow-along shows ("10/side" plays each side). The first muscle
is the one the drill is for: the picker takes that row for the muscle before
a row that only also reaches it. Muscle keys match mobile/src/lib/muscles.js.
Easy, controlled, no weights: the warm-up sets on the first lift do the rest.
"""

WARMUP_MAX = 6

# For a day with no opener of its own (an own workout).
WARMUP_OPENER = "5 min easy walk or bike"

# Standing first, then floor, in the order they play.
WARMUP_DRILLS = {
    "Arm Circles": ("10 each way", False, ["side delts", "front delts", "rotator cuff"]),
    "Wall Push-up": ("10 reps", False, ["chest", "triceps", "front delts"]),
    "Reverse Snow Angel": ("10 reps", False, ["rear delts", "traps", "middle back"]),
    "Reach and Pull-down": ("10 reps", False, ["lats", "biceps", "middle back"]),
    "Shoulder Rolls": ("10 reps", False, ["traps", "neck"]),
    "Elbow Circles": ("10 each way", False, ["biceps", "triceps", "forearms"]),
    "Wrist Circles": ("10 each way", False, ["forearms"]),
    "Standing Torso Twist": ("10/side", False, ["obliques", "abdominals", "lower back"]),
    "Bodyweight Squat": ("10 reps", False, ["quadriceps", "glutes", "adductors"]),
    "Front Leg Swing": ("10/side", False, ["hamstrings", "hip flexors", "glutes"]),
    "Side Leg Swing": ("10/side", False, ["adductors", "abductors"]),
    "Hip Circles": ("8 each way", False, ["hip flexors", "abductors", "lower back"]),
    "Walking Lunge": ("6/side", False, ["glutes", "quadriceps", "hip flexors"]),
    "Calf Raise": ("15 reps", False, ["calves"]),
    "Cat-Cow": ("8 reps", True, ["lower back", "middle back", "abdominals"]),
    "Dead Bug": ("8/side", True, ["abdominals", "hip flexors"]),
}
