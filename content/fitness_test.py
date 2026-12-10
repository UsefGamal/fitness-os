# A fitness test to repeat every few weeks (Nov 2026): three bodyweight
# checks that show progress without a scale, so a friend who isn't trying
# to lose weight still sees how far they've come. Results are kept on the
# phone in data.fitness_tests (mobile/src/lib/fitnessTest.js).
#
# Each item names the moves it can be done with, easiest last, and the
# ladder in content/progressions.py they come from. A result only compares
# with earlier results on the same move.
#
# Safety (PRODUCT.md "Stay safe"): the test stops when form breaks, never
# at all-out failure. With the beginner_only gate on, the app asks people to
# stop with about 3 reps (or 10 seconds) left instead.

EVERY_DAYS = 28

ITEMS = [
    {
        "key": "pushups",
        "label": "Push-ups",
        "unit": "reps",
        "ladder": "push",
        "moves": ["Push-up", "Knee Push-up", "Incline Push-up"],
        "how": "As many as you can in one go. Stop when your hips sag or your chest stops getting close to the floor.",
        "max": 200,
    },
    {
        "key": "squats",
        "label": "Squats in 60 seconds",
        "unit": "reps",
        "ladder": "squat",
        "moves": ["Bodyweight Squat", "Box Squat"],
        "how": "Squat until your thighs are level with the floor, for one minute. Count only full reps.",
        "timer": {"kind": "countdown", "seconds": 60},
        "max": 150,
    },
    {
        "key": "plank",
        "label": "Plank hold",
        "unit": "seconds",
        "ladder": "core",
        "moves": ["Plank", "Knee Plank"],
        "how": "Forearm plank with your body in one line. Stop the clock when your hips drop or rise.",
        "timer": {"kind": "stopwatch"},
        "max": 900,
    },
]

# Mobility check (red-team 3c, Dec 2026): three self-tests that give the
# Mobility score something measured, not only practice. Each answer is a
# level, 0 (hardest to reach) to 2 (full range); `choices` are the answers
# from 0 up. Saved with the test as { value: 0-2, move: the item's move }.
# Gentle: stop before it hurts, no bouncing.
MOBILITY = [
    {
        "key": "toe_touch",
        "label": "Toe touch",
        "unit": "level",
        "moves": ["Toe touch"],
        "how": "Stand, knees straight, and reach down slowly. Stop before it pulls hard.",
        "choices": ["Shins", "Touched toes", "Past my toes"],
        "area": "hamstrings",
        "max": 2,
    },
    {
        "key": "deep_squat",
        "label": "Deep squat, 30 seconds",
        "unit": "level",
        "moves": ["Deep squat hold"],
        "how": "Feet shoulder width, sit as low as you can and stay there for 30 seconds.",
        "choices": ["Couldn't hold", "Heels lift", "Heels down"],
        "area": "hips and ankles",
        "max": 2,
    },
    {
        "key": "shoulder_reach",
        "label": "Shoulder reach",
        "unit": "level",
        "moves": ["Shoulder reach"],
        "how": "One hand over the shoulder, the other up your back. Try both sides and pick the harder one.",
        "choices": ["Bigger gap", "Gap under a hand", "Fingers touch"],
        "area": "shoulders",
        "max": 2,
    },
]

GUIDE = [
    "Warm up for 5 minutes first: march on the spot, arm circles, a few easy squats.",
    "Rest about 3 minutes between the three tests.",
    "Test at the same time of day and in the same order each time, so the numbers compare.",
    "Stop if anything hurts. Sharp pain is not a result.",
]

ITEMS_BY_KEY = {item["key"]: item for item in ITEMS}

# Fitness level from a test (Dec 2026): each result lands in one of three
# bands, Starting, Building or Strong, for the person's sex and age. The
# two numbers per age band are where Building and Strong begin. They are
# rough cut-offs, not a diagnosis, rounded from published tables:
#  - push-ups: the Canadian (CSEP) push-up norms, "fair" and "very good"
#    lower bounds; men on full push-ups, women on knee push-ups as that
#    protocol has it,
#  - squats in 60 s: the common one-minute squat test tables,
#    "average" and "good" lower bounds,
#  - plank: no agreed adult table, so the usual 30 s / 90 s coaching
#    marks, lower after 50.
# `norm_move` is the move each table was measured on (an index into the
# item's moves). Doing an easier move moves the band down by how many
# steps easier it is; doing a harder one moves it up (lib/fitnessLevel.js).
# Ages are the band's lowest age; under 20 uses the first band.
NORMS = {
    "pushups": {
        "male": {"norm_move": 0, "bands": [[20, 17, 29], [30, 12, 22], [40, 10, 17], [50, 7, 13], [60, 5, 11]]},
        "female": {"norm_move": 1, "bands": [[20, 10, 21], [30, 8, 20], [40, 5, 15], [50, 3, 11], [60, 3, 12]]},
    },
    "squats": {
        "male": {"norm_move": 0, "bands": [[18, 35, 44], [26, 31, 40], [36, 27, 35], [46, 22, 29], [56, 20, 28], [66, 18, 22]]},
        "female": {"norm_move": 0, "bands": [[18, 29, 37], [26, 25, 33], [36, 21, 27], [46, 17, 22], [56, 12, 18], [66, 11, 17]]},
    },
    "plank": {
        "male": {"norm_move": 0, "bands": [[18, 30, 90], [50, 20, 60]]},
        "female": {"norm_move": 0, "bands": [[18, 30, 90], [50, 20, 60]]},
    },
}

LEVELS = ["starting", "building", "strong"]
