package com.usefgamal.fitnessos.appicon;

import android.content.Context;
import android.graphics.Color;

import com.usefgamal.fitnessos.R;
import com.usefgamal.fitnessos.widget.TodayWidget;

/** The chosen colour palette (Settings > Look > Colours) for the parts of the
 * app the web view doesn't draw: widgets and the rest timer notification.
 * Dark-theme values of --accent / --accent-fill / --on-accent in styles.css
 * (those surfaces are always dark). */
public final class Accent {
    public static final String KEY_PALETTE = "palette";
    public static final String[] PALETTES = {"lime", "ocean", "gold", "mono", "desert"};

    /** Green-ish text on dark (--accent). */
    public final int text;
    /** Button fill (--accent-fill). */
    public final int fill;
    /** Text on the fill (--on-accent). */
    public final int onFill;
    /** A rounded button background in the fill colour. */
    public final int buttonRes;

    private Accent(String text, String fill, String onFill, int buttonRes) {
        this.text = Color.parseColor(text);
        this.fill = Color.parseColor(fill);
        this.onFill = Color.parseColor(onFill);
        this.buttonRes = buttonRes;
    }

    public static String palette(Context context) {
        return known(context.getSharedPreferences(TodayWidget.PREFS, Context.MODE_PRIVATE).getString(KEY_PALETTE, "lime"));
    }

    /** A saved palette name, or "lime" when it is missing or unknown. */
    static String known(String p) {
        for (String k : PALETTES) if (k.equals(p)) return p;
        return "lime";
    }

    public static Accent of(Context context) {
        switch (palette(context)) {
            case "ocean": return new Accent("#6fb1ff", "#1f6fe0", "#ffffff", R.drawable.notif_btn_go_ocean);
            case "gold": return new Accent("#ffc94d", "#ffc233", "#000000", R.drawable.notif_btn_go_gold);
            case "mono": return new Accent("#f2f2f2", "#f2f2f2", "#000000", R.drawable.notif_btn_go_mono);
            case "desert": return new Accent("#ffa463", "#ff8a3d", "#000000", R.drawable.notif_btn_go_desert);
            default: return new Accent("#c6f432", "#c6f432", "#000000", R.drawable.notif_btn_go);
        }
    }
}
