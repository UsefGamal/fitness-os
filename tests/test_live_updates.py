"""The workout notification stays one genuine Android Live Update.

17 Dec 2026 audit of v1.1.164: the workout was split over two notification
ids (rest timer vs workout card and Rest over), Rest over and every phone
before Android 16 used custom dark cards (which Android can't promote), and
#364 added Samsung's ``android.ongoingActivityNoti.automation`` extra, which
is One UI's lane for Gemini acting in an app (the pill showed Gemini's name).
These checks keep those from coming back.
"""

import re
from pathlib import Path

ANDROID = Path(__file__).resolve().parent.parent / "mobile/android/app/src/main"
TIMER = ANDROID / "java/com/usefgamal/fitnessos/timer"


def sources():
    return {p.name: p.read_text(encoding="utf-8") for p in sorted(TIMER.glob("*.java"))}


def test_one_place_builds_the_notification():
    found = {name: text.count("setRequestPromotedOngoing(true)") for name, text in sources().items()}
    assert found == {**{n: 0 for n in found}, "WorkoutNotifier.java": 1}
    for name, text in sources().items():
        if name != "WorkoutNotifier.java":
            assert "new NotificationCompat.Builder(" not in text, name


def test_no_custom_views_or_colorized_cards():
    for name, text in sources().items():
        for banned in ("RemoteViews", "setColorized", "setCustomContentView", "setCustomBigContentView", "DecoratedCustomViewStyle"):
            assert banned not in text, f"{name}: {banned}"


def test_no_samsung_private_extras():
    for name, text in sources().items():
        assert "ongoingActivityNoti" not in text, name


def test_one_notification_id_for_the_workout():
    for name, text in sources().items():
        # The old id is only ever cancelled (a copy left by v1.1.164), never posted.
        assert not re.search(r"notify\(\s*(RestTimerService\.)?ID_DONE", text), name
        assert not re.search(r"notify\(\s*OLD_ID", text), name


def test_promotion_is_checked_after_posting():
    text = sources()["WorkoutNotifier.java"]
    for needed in ("canPostPromotedNotifications", "hasPromotableCharacteristics", "FLAG_PROMOTED_ONGOING", "ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS"):
        assert needed in text, needed


def test_manifest_asks_for_promoted_notifications():
    manifest = (ANDROID / "AndroidManifest.xml").read_text(encoding="utf-8")
    assert "android.permission.POST_PROMOTED_NOTIFICATIONS" in manifest


def test_every_exercise_symbol_has_a_drawable():
    enum = sources()["ExerciseSymbol.java"]
    names = re.search(r"enum ExerciseSymbol \{\s*([A-Z_,\s]+);", enum).group(1)
    for sym in [n.strip() for n in names.split(",") if n.strip()]:
        assert (ANDROID / f"res/drawable/ic_ex_{sym.lower()}.xml").exists(), sym
        assert f"R.drawable.ic_ex_{sym.lower()}" in sources()["WorkoutNotifier.java"], sym


def test_rest_done_cue_does_not_wait_for_the_screen():
    """18 Dec 2026: with the screen locked the 3-2-1 beeps played but Rest
    over was silent and didn't buzz, because the service chimed only while
    the app was on screen and left the rest to the notification update.
    The service now chimes and buzzes itself, with alarm usage."""
    src = sources()
    service = src["RestTimerService.java"]
    finish = service[service.index("private void finish()"):]
    finish = finish[:finish.index("\n    }\n")]
    assert "DoneCue.play(this, sound)" in finish
    assert "foreground" not in finish
    cue = src["DoneCue.java"]
    assert "USAGE_ALARM" in cue
    assert "TonePlayer.play(" in cue
