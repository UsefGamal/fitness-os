"""Delete everything clears every Android settings file the app writes.

The web view's data is cleared by store/wipe.js; what Android keeps on its
own (SharedPreferences) is cleared by appinfo/NativeWipe.java (audit
DATA-5). A new getSharedPreferences name that is not on NativeWipe's list
would survive Delete everything, so this test fails until it is added.
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JAVA = ROOT / "mobile/android/app/src/main/java/com/usefgamal/fitnessos"
WIPE = JAVA / "appinfo/NativeWipe.java"


def sources():
    return [p for p in JAVA.rglob("*") if p.suffix in {".java", ".kt"} and p != WIPE]


def wiped():
    body = re.search(r"PREFS = \{(.*?)\};", WIPE.read_text(), re.S).group(1)
    return set(re.findall(r'"([^"]+)"', body))


def consts_in(path):
    return dict(re.findall(r'(\w*PREFS\w*)\s*=\s*"([^"]+)"', path.read_text()))


def prefs_names():
    """Every name passed to getSharedPreferences: a literal, a PREFS constant
    of the same file, or Other.PREFS of another file."""
    by_class = {p.stem: p for p in sources()}
    found = {}
    for p in sources():
        for arg in re.findall(r"getSharedPreferences\(\s*([^,]+),", p.read_text()):
            arg = arg.strip()
            if arg.startswith('"'):
                value = arg.strip('"')
            else:
                owner, _, const = arg.rpartition(".")
                value = consts_in(by_class[owner] if owner else p).get(const)
            assert value, f"{p.name}: can't tell which prefs file {arg} is; use a *PREFS constant"
            found.setdefault(value, p.name)
    return found


def test_every_prefs_file_is_wiped():
    found = prefs_names()
    assert found, "no getSharedPreferences calls found: the scan is broken"
    missing = {name: where for name, where in found.items() if name not in wiped()}
    assert not missing, f"add these to NativeWipe.PREFS: {missing}"


def test_wipe_list_has_no_stale_names():
    assert wiped() <= set(prefs_names()), "NativeWipe.PREFS lists a file nothing writes"


def test_backup_key_alias_matches():
    alias = re.search(r'ALIAS = "([^"]+)"', (JAVA / "backup/BackupFolderPlugin.java").read_text()).group(1)
    assert f'BACKUP_KEY = "{alias}"' in WIPE.read_text()


def test_delete_everything_calls_the_native_wipe():
    assert "AppInfo.wipe()" in (ROOT / "mobile/src/store/wipe.js").read_text()
