# Quest board: three cadences so it isn't just a daily checklist that
# resets to zero every midnight.
#   "daily"  — the only cadence the user marks by hand. Resets every day.
#   "weekly" — resets once per week. Worked out by the app
#              (mobile/src/lib/quests.js) from logged activity (including the
#              daily habits above),
#              never toggled directly.
#   "once"   — completed a single time, ever, and then stays done.
#              System-evaluated by quest_engine.py, never toggled directly.
BONUS_TASKS = [
    {"key": "extra_walk", "label": "Extra 20-30 min walk", "points": 10, "icon": "footprints", "frequency": "daily"},
    # Retired (RETIRED_QUESTS in mobile/src/lib/quests.js): kept so old ticks
    # keep their label and points.
    {"key": "extra_cardio", "label": "Extra padel/cardio session", "points": 15, "icon": "heart-pulse", "frequency": "daily"},
    {"key": "meal_prep", "label": "Meal-prep tomorrow's meals ahead", "points": 10, "icon": "lunchbox", "frequency": "daily"},
    {"key": "mobility", "label": "10 min stretching/mobility", "points": 5, "icon": "activity", "frequency": "daily"},
    {"key": "hydration", "label": "Hit your water goal", "points": 5, "icon": "droplet", "frequency": "daily"},
    {"key": "sleep", "label": "7-8 hours sleep last night", "points": 5, "icon": "moon-stars", "frequency": "daily"},
    {"key": "no_processed", "label": "Ate planned meals, no takeaway today", "points": 10, "icon": "salad", "frequency": "daily"},
    # Daily quests the challenges ask for (content/challenges.py); also habits.
    {"key": "make_bed", "label": "Made my bed this morning", "points": 5, "icon": "sunrise", "frequency": "daily"},
    {"key": "day_review", "label": "Evening review: one win, one slip, one plan", "points": 5, "icon": "book", "frequency": "daily"},
    {"key": "small_discomfort", "label": "One small discomfort (stairs, walk, phone away)", "points": 5, "icon": "bolt", "frequency": "daily"},
    {"key": "meal_prep_week", "label": "Meal-prep the whole week ahead", "points": 20, "icon": "lunchbox", "frequency": "weekly"},
    # Retired (T-45): the plan already counts sessions; old ticks keep their
    # label and points.
    {"key": "three_sessions_week", "label": "3+ training sessions this week", "points": 25, "icon": "dumbbell", "frequency": "weekly"},
    {"key": "no_missed_week", "label": "Ticked a habit 6 days this week", "points": 15, "icon": "calendar", "frequency": "weekly"},
    # Retired: rewarded weight loss alone (PRODUCT.md). Old awards are kept.
    {"key": "first_5kg", "label": "Lose your first 5kg", "points": 50, "icon": "star", "frequency": "once"},
    {"key": "first_deload", "label": "Complete your first deload week", "points": 30, "icon": "snowflake", "frequency": "once"},
]

BONUS_TASKS_BY_KEY = {t["key"]: t for t in BONUS_TASKS}
