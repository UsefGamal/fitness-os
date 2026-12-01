# Challenges (discipline plan, 1 Dec 2026): a fixed set of habits for a
# fixed number of days, one challenge at a time, all offline. Inspired by
# well-known regimens but safe for everyone the screening lets train: no
# fixed water amounts, no food rules, no deficit, no weight, no extra
# training volume, and never back to day 1 after a miss.
#
# Each day's asks are ticked from what the app already logs where it can:
#   "training"  a planned session finished (a rest day doesn't ask it)
#   "<quest>"   a daily quest tick from content/bonus_tasks.py (water ticks
#               itself once the log reaches the goal)
#   "pick"      the one daily quest chosen when the challenge starts
# `asks` is one list for every day, or one list per week (index = week).
# The miss rule ("bend, don't break") lives in mobile/src/lib/challenges.js.
# Notes show on the first day, the middle day and the last day.
CHALLENGES = [
    {
        "id": "first_thing",
        "name": "First Thing",
        "days": 21,
        "icon": "sunrise",
        "line": "Bed made, then your session",
        "about": "Make your bed, then train. A small win before 7 AM sets up the day. On rest days the bed is the whole ask.",
        "source": "From the 'make your bed' speech by a retired US Navy admiral.",
        "asks": [["make_bed", "training"]],
        "notes": {
            "first": "Day 1. Bed first, then the session. That's the whole plan.",
            "middle": "The middle is where most people drift. You don't need a great day, just a done one.",
            "last": "Last day. You've started 21 mornings with a win. Keep the bed.",
        },
    },
    {
        "id": "evening_ledger",
        "name": "Evening Ledger",
        "days": 21,
        "icon": "book",
        "line": "One win, one slip, one plan",
        "about": "Each evening, look back on the day: one thing that went well, one that didn't, and what you'll do tomorrow.",
        "source": "From the Stoics' evening review (Seneca, Marcus Aurelius) and Benjamin Franklin's daily chart.",
        "asks": [["day_review"]],
        "notes": {
            "first": "Two minutes tonight: one win, one slip, one plan. No essay needed.",
            "middle": "Look back at last week's slips. Did one stop repeating? That's the point.",
            "last": "Three weeks of honest evenings. Keep the habit if it helps you sleep on a plan.",
        },
    },
    {
        "id": "four_steady_weeks",
        "name": "Four Steady Weeks",
        "days": 28,
        "icon": "steps",
        "line": "Add one habit each week",
        "about": "Start with water. Each week adds one more: sleep, then a walk, then mobility. Small enough that week 1 feels easy.",
        "source": "From habit journeys that add one habit at a time, and Tiny Habits.",
        "asks": [["hydration"], ["hydration", "sleep"], ["hydration", "sleep", "extra_walk"], ["hydration", "sleep", "extra_walk", "mobility"]],
        "notes": {
            "first": "Week 1 is only water. Easy on purpose: the habit is showing up.",
            "middle": "Halfway. Two habits now feel normal. The walk joins this week.",
            "last": "Four habits, four weeks. Keep the ones that stuck as habits.",
        },
    },
    {
        "id": "thirty_of_one",
        "name": "Thirty of One",
        "days": 30,
        "icon": "calendar",
        "line": "One habit you pick, 30 days",
        "about": "Pick one daily habit and keep it for 30 days. One miss a week is fine; it never sends you back to day 1.",
        "source": "From 30-day challenges and the 'don't break the chain' calendar, made forgiving.",
        "asks": [["pick"]],
        "pick": True,
        "notes": {
            "first": "One habit, 30 days. Today counts as much as day 30.",
            "middle": "Day 15. Missed one? It's in the past. Today is the one that counts.",
            "last": "Thirty days. Most habits take about two months to feel automatic, so keep going.",
        },
    },
    {
        "id": "senecas_week",
        "name": "Seneca's Week",
        "days": 7,
        "icon": "bolt",
        "line": "One small discomfort a day",
        "about": "Choose one small, safe discomfort each day: take the stairs, walk instead of riding, phone away at meals. Practice for harder days.",
        "source": "From Seneca's letters on voluntary discomfort.",
        "asks": [["small_discomfort"]],
        "notes": {
            "first": "Pick something small and safe. Stairs count.",
            "middle": "Halfway. Notice how the small things got easier.",
            "last": "A week of choosing a little hard. Keep the one you liked.",
        },
    },
    {
        "id": "show_up",
        "name": "Show Up",
        "days": 28,
        "icon": "dumbbell",
        "line": "Every planned session, 4 weeks",
        "about": "Do every session your plan asks for, for four weeks. Rest days are part of it. One missed session a week is fine.",
        "source": "From the idea that the habit is showing up, not the perfect workout.",
        "asks": [["training"]],
        "notes": {
            "first": "Four weeks. Just turn up for each planned session.",
            "middle": "Halfway. On a low day, a lighter session still counts as showing up.",
            "last": "Four weeks of showing up. That is what someone who trains does.",
        },
    },
    {
        "id": "fast_and_strong",
        "name": "Fast and Strong",
        "days": 30,
        "icon": "moon",
        "line": "Train and drink well through Ramadan",
        "about": "Through Ramadan: your planned sessions and your water goal between iftar and suhoor. Shown only while Ramadan mode is on, and never with a calorie cut.",
        "source": "From the discipline of Ramadan fasting.",
        "asks": [["training", "hydration"]],
        "ramadan_only": True,
        "notes": {
            "first": "Ramadan Kareem. Train after iftar and spread your water through the night.",
            "middle": "Halfway through the month. Keep sessions steady, not heavier.",
            "last": "The last day. You kept training through the fast. Eid Mubarak in advance.",
        },
    },
]
