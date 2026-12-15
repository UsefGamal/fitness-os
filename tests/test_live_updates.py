"""Every Android 16 Live Update also carries Samsung's One UI flag.

One UI only shows a Live Update from an app outside Samsung's list (status
bar chip, Now Bar pill) when the notification has the extra
``android.ongoingActivityNoti.automation``. v1.1.162 missed it on the rest
timer, so the rest countdown never reached the lock screen.
"""

import re
from pathlib import Path

TIMER = Path(__file__).resolve().parent.parent / "mobile/android/app/src/main/java/com/usefgamal/fitnessos/timer"


def test_every_promoted_notification_has_the_samsung_flag():
    found = 0
    for java in sorted(TIMER.glob("*.java")):
        lines = java.read_text(encoding="utf-8").splitlines()
        for i, line in enumerate(lines):
            if ".setRequestPromotedOngoing(true)" not in line:
                continue
            found += 1
            near = "\n".join(lines[i : i + 3])
            assert re.search(r"\.addExtras\((RestTimerService\.)?samsungLive\(\)\)", near), f"{java.name}:{i + 1}"
    assert found >= 3  # rest, set clock, workout card


def test_the_flag_is_added_once_per_notification():
    for java in sorted(TIMER.glob("*.java")):
        text = java.read_text(encoding="utf-8")
        assert text.count("samsungLive())") == text.count(".setRequestPromotedOngoing(true)"), java.name
