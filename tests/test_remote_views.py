"""Notification and widget layouts may only use views a RemoteViews can draw.

A plain <View> (or any other view) in a notification layout makes Android
kill the app with "Bad notification posted" the moment it is shown; in a
widget the launcher shows "Can't load widget". Nothing else catches this
before a phone does (27 Nov 2026: a spacer <View> in notif_adjust.xml
crashed the app at the first rest after logging a set).
"""

import re
import xml.etree.ElementTree as ET
from pathlib import Path

LAYOUTS = Path(__file__).resolve().parent.parent / "mobile/android/app/src/main/res/layout"

# android.widget.RemoteViews' supported views (API 31 adds the last four).
ALLOWED = {
    "FrameLayout", "LinearLayout", "RelativeLayout", "GridLayout",
    "AnalogClock", "Button", "Chronometer", "ImageButton", "ImageView",
    "ProgressBar", "TextView", "ViewFlipper", "ListView", "GridView",
    "StackView", "AdapterViewFlipper", "include",
    "CheckBox", "RadioButton", "RadioGroup", "Switch",
}


def remote_layouts():
    return sorted(p for p in LAYOUTS.glob("*.xml") if p.name.startswith(("notif_", "widget_")))


def test_there_are_remote_layouts():
    assert len(remote_layouts()) >= 3  # the widgets


def test_no_custom_notification_layouts():
    # The workout notification uses Android's own templates on every phone
    # (WorkoutNotifier): a custom layout can't be promoted to a Live Update.
    assert not sorted(LAYOUTS.glob("notif_*.xml"))


def test_remote_layouts_use_only_remote_views():
    bad = []
    for path in remote_layouts():
        for el in ET.parse(path).iter():
            if el.tag not in ALLOWED:
                bad.append(f"{path.name}: <{el.tag}>")
    assert not bad, "views a notification or widget can't draw: " + ", ".join(bad)


# Added in API 31; the app still runs on Android 8 (minSdk 26), where
# these in a notification crash the same way. Only in layout-v31/.
API_31 = {"CheckBox", "RadioButton", "RadioGroup", "Switch"}


def test_no_api_31_views_below_android_12():
    bad = [f"{p.name}: <{el.tag}>" for p in remote_layouts() for el in ET.parse(p).iter() if el.tag in API_31]
    assert not bad, "move these to layout-v31/ or use a TextView: " + ", ".join(bad)


def test_includes_point_at_checked_layouts():
    """An <include> pulls in a layout the check above must also cover, so it
    has to be another notif_/widget_ layout."""
    bad = []
    for path in remote_layouts():
        for el in ET.parse(path).iter("include"):
            name = el.get("layout", "").removeprefix("@layout/")
            if not name.startswith(("notif_", "widget_")) or not (LAYOUTS / f"{name}.xml").exists():
                bad.append(f"{path.name} includes {name!r}")
    assert not bad, ", ".join(bad)


def test_remote_views_calls_use_typed_setters():
    """RemoteViews.setInt/setFloat/... with a method name call it by
    reflection on the phone; a method that isn't @RemotableViewMethod kills
    the app the same way a bad view does. Keep to the typed setters
    (setTextViewText, setViewVisibility, ...) or add the method here once it
    has been checked against the Android docs."""
    java = Path(__file__).resolve().parent.parent / "mobile/android/app/src/main/java"
    # setProgressTintList: @RemotableViewMethod on ProgressBar from API 31,
    # the reason RemoteViews.setColorStateList exists; only called behind SDK_INT >= 31.
    checked = {"setBackgroundResource", "setColorFilter", "setImageResource", "setTextColor", "setAlpha", "setProgressTintList"}
    bad = []
    for f in java.rglob("*.java"):
        for m in re.finditer(r"\.set(?:Int|Float|Boolean|String|Long|Uri|Bitmap|CharSequence|ColorStateList|Icon)\([^,]+,\s*\"(\w+)\"", f.read_text()):
            if m.group(1) not in checked:
                bad.append(f"{f.name}: {m.group(1)}")
    assert not bad, "unchecked reflective RemoteViews calls: " + ", ".join(bad)


def test_every_android_resource_xml_parses():
    """Android's resource merger is a strict XML parser: "--" inside a comment
    fails the APK build (30 Nov 2026, a "--nile" in a colours comment)."""
    res = LAYOUTS.parent
    bad = []
    for path in sorted(res.rglob("*.xml")):
        text = path.read_text(encoding="utf-8")
        for c in re.findall(r"<!--(.*?)-->", text, re.S):
            if "--" in c:
                bad.append(f"{path.relative_to(res)}: '--' in a comment")
        try:
            ET.fromstring(text)
        except ET.ParseError as e:
            bad.append(f"{path.relative_to(res)}: {e}")
    assert not bad, "; ".join(bad)


def test_shade_timer_buttons_have_talkback_labels():
    """T-40 (RT-Q83): every button on the workout notification is read out
    by TalkBack. Android's own template buttons are text, so each action
    needs a label in the app's language (WorkoutNotifier.label)."""
    timer = LAYOUTS.parent.parent / "java/com/usefgamal/fitnessos/timer"
    enum = (timer / "WorkoutNotif.java").read_text()
    actions = re.search(r"enum Action \{([^}]*)\}", enum).group(1)
    notifier = (timer / "WorkoutNotifier.java").read_text()
    label = notifier[notifier.index("private static String label("):notifier.index("private static PendingIntent intent(")]
    for a in [x.strip() for x in actions.split(",") if x.strip()]:
        assert f"case {a}:" in label or a == "OPEN", a
    assert 'default: return RestTimerService.tx("openWorkout"' in label


def test_today_widget_cannot_shrink_below_its_content():
    """T-37 (RT-Q159): shrunk to 110x70 dp the Today widget clipped its
    title and week row. Its smallest size holds the title block and all
    seven days."""
    info = LAYOUTS.parent / "xml/widget_today_info.xml"
    attrs = ET.parse(info).getroot().attrib
    dp = lambda k: int(attrs["{http://schemas.android.com/apk/res/android}" + k].removesuffix("dp"))  # noqa: E731
    assert dp("minResizeWidth") >= 180
    assert dp("minResizeHeight") >= 150
    assert dp("minResizeWidth") <= dp("minWidth") and dp("minResizeHeight") <= dp("minHeight")
