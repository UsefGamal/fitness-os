MILESTONES = [
    (100, "Getting Started", "bronze"),
    (250, "Consistency Builder", "silver"),
    (500, "Habit Master", "gold"),
    (1000, "Iron Will", "emerald"),
    # Was "Transformation Elite" (T-45): no body-change promise. Names are
    # worked out from points each time, never stored, so nothing to migrate.
    (2000, "Built to Last", "diamond"),
]


def badge_progress(total_points: int):
    """Returns (current_badge_or_None, next_milestone_or_None).
    Each is (threshold, name, tier), or None if not yet reached / already maxed."""
    current_badge = None
    next_milestone = None
    for threshold, name, icon in MILESTONES:
        if total_points >= threshold:
            current_badge = (threshold, name, icon)
        else:
            next_milestone = (threshold, name, icon)
            break
    return current_badge, next_milestone


def level_for_points(total_points: int) -> int:
    """Simple level number: +1 every 50 points, no cap."""
    return 1 + total_points // 50
