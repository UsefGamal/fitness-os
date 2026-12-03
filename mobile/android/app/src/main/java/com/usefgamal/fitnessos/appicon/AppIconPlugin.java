package com.usefgamal.fitnessos.appicon;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.usefgamal.fitnessos.widget.TodayWidget;
import com.usefgamal.fitnessos.widget.WaterWidget;
import com.usefgamal.fitnessos.widget.WeekWidget;

/** ICON-1: the colour palette for widgets and notifications, and the launcher
 * icon. Each palette's icon is an activity-alias in AndroidManifest.xml and
 * exactly one is enabled. Switching one makes many launchers (Samsung One UI
 * among them) drop the home-screen icon and can close the app, so set() only
 * remembers the wish; AppActivity applies it when the person leaves the app. */
@CapacitorPlugin(name = "AppIcon")
public class AppIconPlugin extends Plugin {
    static final String KEY_ICON = "icon_wanted";

    /** { palette }: widgets and notifications take the palette at once; the
     * launcher icon follows when the person next leaves the app. */
    @PluginMethod
    public void set(PluginCall call) {
        String palette = call.getString("palette", "lime");
        Context c = getContext();
        boolean known = false;
        for (String p : Accent.PALETTES) if (p.equals(palette)) known = true;
        if (!known) palette = "lime";
        prefs(c).edit()
            .putString(Accent.KEY_PALETTE, palette)
            .putString(KEY_ICON, palette)
            .apply();
        TodayWidget.refresh(c);
        WeekWidget.refresh(c);
        WaterWidget.refresh(c);
        call.resolve();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(TodayWidget.PREFS, Context.MODE_PRIVATE);
    }

    /** The alias class for a palette ("lime" is the old launcher name). */
    static String alias(Context c, String palette) {
        String pkg = c.getPackageName();
        if ("lime".equals(palette)) return pkg + ".MainActivity";
        return pkg + ".Icon" + Character.toUpperCase(palette.charAt(0)) + palette.substring(1);
    }

    private static boolean enabled(PackageManager pm, ComponentName cn, boolean byDefault) {
        int s = pm.getComponentEnabledSetting(cn);
        if (s == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT) return byDefault;
        return s == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
    }

    /** Swaps the launcher icon to the wanted one, if it isn't already. Call
     * only while the app is leaving the screen. Enables the new alias before
     * disabling the others, so there is never a moment with no icon. */
    public static void applyWanted(Activity a) {
        try {
            String wanted = prefs(a).getString(KEY_ICON, "lime");
            boolean known = false;
            for (String p : Accent.PALETTES) if (p.equals(wanted)) known = true;
            if (!known) wanted = "lime";
            PackageManager pm = a.getPackageManager();
            ComponentName target = new ComponentName(a, alias(a, wanted));
            boolean onlyTarget = enabled(pm, target, "lime".equals(wanted));
            for (String p : Accent.PALETTES) {
                if (p.equals(wanted)) continue;
                if (enabled(pm, new ComponentName(a, alias(a, p)), "lime".equals(p))) onlyTarget = false;
            }
            if (onlyTarget) return;
            pm.setComponentEnabledSetting(target, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String p : Accent.PALETTES) {
                if (p.equals(wanted)) continue;
                pm.setComponentEnabledSetting(new ComponentName(a, alias(a, p)),
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }
        } catch (RuntimeException e) {
            // A launcher icon is never worth a crash; the old one stays.
        }
    }
}
