# Audit results: 400 questions checked against the code

Date: 10 Dec 2026. Main at v1.1.119 (commit 6b749c8). Read-only: no code was changed and nothing was run on a phone.

Two question banks are covered:
- **Part A, RT-Q1 to RT-Q200:** the 200-question red-team audit. First answered on 7 Dec (v1.1.105), then re-checked one by one on v1.1.119 by 4 reviewers. Fixes merged since 7 Dec (#304 to #315) are marked.
- **Part B, PS-Q1 to PS-Q200:** the 200 product story and opportunity questions. Answered by 8 specialists (strategy, users, journeys, coach, dietitian, motivation, privacy, process), then challenged by 2 cross-reviewers whose corrections win.

The questions are prompts, not proof of defects. Every status below comes from reading the code. Anything that needs a real phone or real users is "Insufficient evidence".

Related docs: [GAP_REGISTER](GAP_REGISTER.md), [PRIORITIZED_BACKLOG](PRIORITIZED_BACKLOG.md), [OWNER_DECISIONS](OWNER_DECISIONS.md), [IMPLEMENTATION_ROADMAP](IMPLEMENTATION_ROADMAP.md), [PRODUCT_STORY](PRODUCT_STORY.md).

## Legend

- **Status:** Confirmed issue, Partially addressed, Already implemented, Not applicable, Needs product decision, Potential improvement, Insufficient evidence.
- **Priority:** P0 safety harm or data loss. P1 core journey blocker or wrong calculation. P2 reliability or confusing UX. P3 nice to have. "-" when nothing is needed.
- **Effort:** XS (under an hour), S (half a day), M (1-2 days), L (a week), XL (more).
- Paths are under `mobile/src/` unless they start with `content/`, `tests/` or `android/`.

## Summary

Questions evaluated: 400 of 400 (200 + 200).

| Status | Part A | Part B | Total |
|---|---|---|---|
| Already implemented | 74 | 30 | 104 |
| Partially addressed | 38 | 116 | 154 |
| Confirmed issue | 26 | 14 | 40 |
| Potential improvement | 33 | 11 | 44 |
| Needs product decision | 10 | 11 | 21 |
| Insufficient evidence | 16 | 13 | 29 |
| Not applicable | 3 | 5 | 8 |

Confirmed issues by priority: P0 none. P1 4 (RT-Q105, plus 3 in Part B). P2 11. P3 25.

No P0 is left: the 7 Dec safety and data blockers were fixed by #304 to #315. Part B is mostly "Partially addressed" because the app has the pieces but the journey around them is incomplete.

Entries with any P1 (wherever the status sits): RT-Q105, PS-Q26, PS-Q28, PS-Q29, PS-Q31, PS-Q87, PS-Q90, PS-Q101, PS-Q102, PS-Q105, PS-Q111, PS-Q119, PS-Q121, PS-Q129, PS-Q133, PS-Q150, PS-Q168, PS-Q189. Most map to backlog tasks T-01 to T-12.

# Part A: red-team audit (RT-Q1 to RT-Q200)

## Product truth, positioning, and scope

### RT-Q1. Can a first-time user explain in one sentence what Tafra does better than a generic workout tracker, or is the product still a pile of loosely connected screens?
**Insufficient evidence | P2 | S**
The pitch (plan + food + safety, offline) is clear in PRODUCT.md. New installs now start with Quests off (lib/setup.js:questsOffForNew), and #312 makes "off" also hide the streak, Badges and pop-ups. That cuts the clutter for new people. Since 7 Dec: partly better (#312).
Rec: in the pilot, ask 3 friends to explain the app in one sentence after week 1. AC: at least 2 of 3 mention food/meal plan + training without prompting.

### RT-Q2. Does the app consistently prioritize nutrition as its differentiator, or do gym-tracking features visually and functionally dominate the experience?
**Partially addressed | P2 | S**
#307 moved the 7-day meal grid to Stats Overview (views/Stats.jsx:103 MealWeek), and Meals is now one calm list. Stats tabs are still training only (lib/statsView.js:statsTabs), and body scores have no protein-hit measure. Since 7 Dec: partly fixed by #307.
Rec: add one "protein hit N of 7 days" line to the MealWeek card. AC: Stats Overview shows protein-hit days for the last 7 days whenever Meals is on.

### RT-Q3. Which user problem is each major screen solving, and what evidence proves that the screen solves it?
**Needs product decision | P3 | S**
32+ routes (App.jsx, e2e/harness.mjs ROUTES). No screen has a stated problem or evidence of use, and with no telemetry the only evidence can come from asking pilot friends. Since 7 Dec: unchanged.
Rec: owner picks 3 screens to ask about in the pilot interview (Quests, Challenges, Habits). AC: a pilot note lists which screens each friend opened in week 2.

### RT-Q4. Are any features present because they were easy to build rather than because users need them?
**Needs product decision | P2 | M**
Off-core extras are still there: Challenges ("Made my bed", Seneca), points tiers "Habit Master"/"Transformation Elite" (content/milestones.py:4-6), ranks E-S and unlocks. They are softened because Quests is off for new installs (setup.js:questsOffForNew) and off now hides streak/badges (#312). Since 7 Dec: partly better (#312).
Rec: owner decides whether to drop the off-core challenges and points tiers. AC: content/ has no challenge or tier that isn't tied to training, food, sleep or water.

### RT-Q5. Can a beginner complete the core loop—choose a routine, train, eat toward a goal, and review progress—without reading external instructions?
**Insufficient evidence | P2 | M**
Setup, GuidedTour (App.jsx tourDue), the Home today card and the "Finish your setup" banner (views/Today.jsx:239) are all in place. No unaided usability run has been recorded. Needs a phone test. Since 7 Dec: unchanged.
Rec: an unaided first-run test with one pilot friend on their own phone. AC: they reach a finished workout, a meal tick and Stats with no help.

### RT-Q6. Does the app make its offline, private, no-account nature clear without making users think their data is disposable?
**Already implemented | - | -**
Setup and Privacy say data is only on this phone (i18n/en.js setup.private, set.privacyLine). #304 added Send backup to the share sheet. The reminder now counts only copies that left the phone, and Help has a lost-phone answer (en.js:375-376 help.lost). Since 7 Dec: fixed by #304.
Rec: none, keep as is.

### RT-Q7. Are v1 boundaries respected, or have hidden dependencies on accounts, network access, telemetry, or external services crept in?
**Already implemented | - | -**
android/app/src/main/AndroidManifest.xml:188 removes INTERNET. The only fetch calls are local (store/catalogue.js:11, store/share.js:102). No accounts or SDKs. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q8. Can every feature be tied to a user outcome and a measurable acceptance criterion?
**Potential improvement | P3 | S**
PRODUCT.md lists the features but gives no outcome or acceptance line for any of them. Per-feature criteria exist only in PR notes and tests. Since 7 Dec: unchanged.
Rec: add one testable outcome line per "What v1 does" bullet in PRODUCT.md. AC: each of its 7 bullets has an "Done when" line linked to a test or a phone check.

### RT-Q9. Does the product work for someone with an irregular schedule, not just an ideal Monday-to-Friday gym routine?
**Already implemented | P3 | XS**
Covered: Move session, "Train today instead", the missed-yesterday prompt and help.move (en.js:377-378). A week counts when all sessions but one are done (help.missed). One nit: the "Early bird" badge needs workouts before 8 AM (lib/achievements.js:35), which shift workers can't earn. Since 7 Dec: unchanged.
Rec: none needed. Optional: make Early bird "first 2 h after you wake", or drop it.

### RT-Q10. Is the app useful after the novelty of setup wears off, or does it become a dashboard users stop opening?
**Insufficient evidence | P2 | -**
Daily hooks exist: water, meal ticks, today card, weigh-in, Start lists every session (#313). Whether people keep opening the app is pilot data, and there's no telemetry by decision. Since 7 Dec: unchanged.
Rec: ask about week-3 use in the pilot exit interview.

### RT-Q11. Which screens could be removed or merged without reducing user value?
**Needs product decision | P2 | M**
Quests, Habits, Challenges, points tiers, Badges, ranks and unlocks still overlap. Daily quests re-tick logged data (water, meals, sleep). #312 plus Quests off for new installs hides most of this by default. Since 7 Dec: partly better (#312). Owner decision: "Points and levels rework" is deferred in REMAINING.
Rec: after the pilot, merge Habits + one Challenge into one page and drop the quest ticks that repeat logged data. AC: no daily quest duplicates a Water, meal-tick or sleep log.

### RT-Q12. Does the app explain what it will not do, such as generate personalized plans, clearly enough to prevent false expectations?
**Confirmed issue | P3 | XS**
Help (en.js:367-391) never says what Tafra won't do (no food database, no plan generator, not medical advice). grep "medical advice" finds nothing; only ftest.levelSub says "not a medical check". Since 7 Dec: unchanged.
Rec: add a Help Q&A "What Tafra doesn't do". AC: Help lists no food search, no custom plan generator, and "not medical advice; ask a doctor if the safety check flagged you".

### RT-Q13. Are the app name, icon, store description, screenshots, and in-app language consistently branded as Tafra rather than Fitness OS?
**Confirmed issue | P3 | XS**
The app name is Tafra (strings.xml:3), but the install guide card says the file is 'fitness-os.apk' (en.js:761, lib/installGuide.js:8). The release asset is actually fitness-os-<version>.apk (.github/workflows/android.yml:172), so the card matches neither name nor brand. Since 7 Dec: unchanged.
Rec: name the release asset tafra-<version>.apk and make the card match. App id stays. AC: the asset uploaded by android.yml and install.card.file share the same "tafra" prefix.

### RT-Q14. Are empty states purposeful and instructive, or do they look like unfinished features?
**Partially addressed | P3 | XS**
EmptyState is used across views, and body scores say what to log. Search empty is still bare: "No exercise matches." (en.js:2199, views/Catalogue.jsx:96), with no next step. #314 aliases make empty results rarer. Since 7 Dec: partly better (#314).
Rec: add a next step to empty search ("Try a shorter word, or pick a muscle"). AC: an empty catalogue search shows one suggestion line and a clear-search button.

### RT-Q15. Does every major feature have a clear entry point, a clear exit, and a sensible next action?
**Already implemented | - | -**
Every page has Back or a tab. #313 Start now lists every session type, closing the main entry-point gap. Challenges are reachable only from Quests, which is fine with Quests off by default. Since 7 Dec: improved by #313.
Rec: none, keep as is.

### RT-Q16. Is the product understandable to someone who has never used a fitness app?
**Potential improvement | P2 | S**
Shipped names are still jargon: "NG Lat Pulldown", "HG Incline Curl", "DB Chest Press", "TVA" (content/). RIR, deload and e1RM also appear. Help explains RIR, and #314 lets search find the full words, but the display names are unchanged. Since 7 Dec: unchanged (search part fixed by #314).
Rec: spell out display names in content/ (Neutral-grip, Hammer-grip, Dumbbell, Transverse abdominis) and keep the short forms as search aliases. AC: no exercise display name starts with NG/HG/DB/TVA (pytest).

### RT-Q17. Do feature names describe user outcomes, or are they internal product terminology?
**Potential improvement | P3 | XS**
"Habit" still means four things: Habits ("Your habits", en.js:1920), quest ticks ("Today's habits", en.js:1542), the 12-week badge "Habit" (achievements.js:30) and the tier "Habit Master" (content/milestones.py:4). Since 7 Dec: unchanged.
Rec: rename the badge ("12 weeks strong") and the tier, and call quest ticks "Today's quests". AC: "habit" appears only in the Habits feature strings.


## Onboarding, profile, goals, and safety

### RT-Q18. Can a user skip setup and still reach a coherent app state, or do skipped answers create silent defaults that later produce nonsense?
**Already implemented | - | -**
lib/setup.js:skipSetup (176-179) runs skipScreening (gated), hides kcal, sets needs_body and turns Quests off. Home shows the "Finish your setup" banner (Today.jsx:239). Tested in setup.test.js:21,81. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q19. What happens if the user enters an age, height, weight, or training frequency that is implausible, extreme, or accidentally mistyped?
**Partially addressed | P3 | S**
Setup is bounded (setup.js:75 LIMITS age 16-90, height 120-230, weight 35-250). Profile checks height 100-250 and weights 30-300, but DOB only has to be in the past (Profile.jsx:62). The weigh-in accepts 20-400 kg (WeighInSheet.jsx:13-14) with no "far from last one" check, so a digit-swap typo is saved silently (#308 Undo only covers deletes). Since 7 Dec: unchanged.
Rec: a confirm line when a weigh-in is more than 5 kg from the last one within 7 days. AC: logging 78.0 after 87.0 two days earlier shows "That's 9 kg off your last weigh-in: save anyway?".

### RT-Q20. Are units explicit and consistent, and can users switch between kg/lb and cm/ft without corrupting existing records?
**Not applicable | - | -**
Kg only and cm by decision (CLAUDE.md code rules), so there's no unit switch that could corrupt records. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q21. Does the app explain why each sensitive profile field is requested and whether it is optional?
**Potential improvement | P3 | XS**
Sex and safety explain why they're asked (en.js:2261, 2269). Age says only "Scroll the wheel or tap a number." (en.js:2263) and height/weight say nothing about why. Safety copy says "Answers are not saved, only the limits they switch on" (en.js:1191, 2269), but some limits map 1:1 to an answer (pregnancy_safe) and go into plain backups. Since 7 Dec: unchanged.
Rec: ageSub/heightSub: "The calorie formula uses it." AC: each setup body step has a one-line reason. Owner decision on the gate wording below.

### RT-Q22. Does the safety screening distinguish a skipped answer from a reassuring answer in every downstream calculation?
**Already implemented | - | -**
lib/safety.js screeningResult counts a skipped answer as gated, skipScreening sets the gates, and kcalHidden covers skipped. Profile now honours it too (Profile.jsx:76, #306). Tested in safety.test.js. Since 7 Dec: Profile leak fixed by #306.
Rec: none, keep as is.

### RT-Q23. Can a safety gate be bypassed by editing profile data, restoring an old backup, or changing goals later?
**Already implemented | - | -**
Snapshot restore now runs loosenedGates/keepSafety like import does (views/Snapshots.jsx:49-52, #306), and there's a journey in e2e/journeys.mjs:372-376. Profile save goes through recheckForSex, and saveProfile blocks a cut for minors (macros.js:79-80). Since 7 Dec: fixed by #306.
Rec: none, keep as is.

### RT-Q24. Does the app disable or cap unsafe recommendations when screening answers indicate risk, and is that behavior tested?
**Already implemented | - | -**
#305: lib/exerciseSafety.js allowedFor/safetyRules is used by Build a session (equipment.js:39, Workout.jsx:511), the Workout swap sheet (:470), Plan > Edit (Plan.jsx:57-63), My routine (MyRoutine.jsx:190) and Intervals (Intervals.jsx:91). Tests: exerciseSafety.test.js (19 tests) and tests/test_safety_swaps.py test_every_move_is_reviewed_for_every_limit, test_nothing_supine_is_kept_in_pregnancy. Since 7 Dec: fixed by #305.
Rec: none, keep as is.

### RT-Q25. Are calorie targets prevented from becoming unreasonably low for any supported profile?
**Confirmed issue | P2 | S**
The floor can still sit above maintenance on a lose goal: energyTarget sets kcal = floor (1200/1500) with no check against TDEE (lib/macros.js:147-149). A 45 kg, 150 cm, 75 y sedentary woman has TDEE ~1019 and gets 1200 in mode 'lose', and Profile says "Held at 1200 kcal, the lowest safe daily target" (en.js:697). Since 7 Dec: unchanged.
Rec: when floor >= TDEE, show maintenance with a "no safe deficit at this size" note (dietitian to confirm). AC: macros.test.js case F45/150/75y gives mode != 'lose', kcal <= TDEE, and the reason 'no_deficit_room'.

### RT-Q26. Are protein targets capped or adjusted where the safety rules require it, rather than blindly maximizing protein?
**Already implemented | - | -**
#306: the cap now counts on the lowest of weigh-in, goal and BMI 25 (macros.js:216 capRefWeight), and it is applied on the incomplete-profile fallback too (:235-236). Tests: macros.test.js:99, 126, 151. Since 7 Dec: fixed by #306. The reference weight still needs the dietitian question from REPORT §5.1.
Rec: none, keep as is.

### RT-Q27. Does the app avoid presenting estimated calorie needs as medical truth or exact measurements?
**Potential improvement | P3 | XS**
Profile shows "1609 kcal" and "BMR x activity = ..." as exact numbers (Profile.jsx:93, 116-118), and nothing says the formula is an estimate of about ±10%. Burn copy does say "An estimate" (en.js:1634). Since 7 Dec: unchanged.
Rec: one muted line under the target: "An estimate; your weight trend over 2-3 weeks tells the truth." AC: Profile (kcal shown) renders the estimate line; the harness state has no new overflow.

### RT-Q28. Can users understand the difference between losing fat, recomp, maintaining, and building muscle before selecting a goal?
**Potential improvement | P3 | XS**
Each goal has a one-line note (en.js:2019-2022), and Recomp's is good. Gain doesn't say some fat gain is expected, and nothing says who recomp suits. Since 7 Dec: unchanged.
Rec: extend setup.goalNote.gain and .recomp by one clause each. AC: gain says "some fat comes with it"; recomp says "best if you're new to lifting or coming back".

### RT-Q29. Does changing a goal preserve relevant history while recalculating only the values that should change?
**Already implemented | - | -**
saveProfile ends the old goal and starts a fresh one when the direction changes, keeping history (lib/macros.js:84-92). Targets are recomputed at render. Test: macros.test.js:285 "UX-3: a new direction starts a fresh goal". (A manual lose->maintain has no reverse diet; that's Q188, out of range.) Since 7 Dec: unchanged (was "needs investigation", now verified).
Rec: none, keep as is.

### RT-Q30. Can a user pause, abandon, or restart onboarding without duplicate records or inconsistent state?
**Already implemented | - | -**
Setup writes only in finish/skip/restore, finish has a double-tap guard (views/Setup.jsx:93 finished.current), and a kill mid-setup leaves nothing. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q31. Are profile edits reflected immediately across Home, Meals, Stats, and plan recommendations?
**Already implemented | - | -**
Targets come from macroTargets(data) at render in Profile, Meals (Meals.jsx:101) and Today. No cached copy, so edits show everywhere at once. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q32. Does the app handle missing birth date, height, weight, sex-related calculation inputs, or activity data without crashing or inventing precision?
**Partially addressed | P3 | XS**
The fallback now keeps the gates (#306, macros.js:229-236), with no crash and a labelled "plan's default" on Profile (Profile.jsx:91). Still open: Profile accepts any past DOB (Profile.jsx:62) while setup says 16-90, so age 10-15 gets profile maths (minor gates do apply via isMinorNow). Since 7 Dec: main part fixed by #306.
Rec: Profile DOB uses setup's LIMITS.age. AC: a DOB giving age 12 shows the setup age error and Save stays disabled.

### RT-Q33. Are safety messages respectful, non-alarming, and actionable rather than shaming or overly clinical?
**Already implemented | - | -**
Safety copy is calm and gives an action (en.js safety.*, story.safetySub), with no shaming words. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q34. Does the app clearly tell users when it cannot safely calculate a target?
**Partially addressed | P3 | XS**
Profile says when it's the plan's default (Profile.jsx:91), Home shows the "Finish your setup" banner, and gated lines explain held targets. Meals shows the fallback target with no "default until your profile is filled in" note (Meals.jsx:101 uses target.source nowhere). This only matters for all-"no" users with no profile, since skip paths hide kcal. Since 7 Dec: unchanged.
Rec: on Meals, when target.source === 'plan', show one muted line linking to Profile. AC: an all-no screening with no profile shows the line on Meals.


## Home, navigation, and interaction design

### RT-Q35. Can a user identify the single most important action on Home within three seconds?
**Already implemented | - | -**
The today card comes first (interrupts.js homeOrder). What's new is a thin line instead of a sheet when a session is due (interrupts.js:8 whatsNewMode, Today.jsx:177,340). Since 7 Dec: unchanged in code; the earlier concern only applies on non-session opens.
Rec: none, keep as is.

### RT-Q36. Does Home show the correct session for training days, rest days, moved sessions, missed sessions, and timezone changes?
**Insufficient evidence | P3 | -**
Schedule logic is tested (lib/schedule.test.js, 16 tests, Cairo TZ), and store/today.js re-reads the date on focus and at midnight. #315 re-plans reminders on resume. Whether the WebView picks up a new device time zone without a restart needs a phone test. Since 7 Dec: reminders part fixed by #315.
Rec: phone test: change the phone's time zone with the app in the background, reopen, and check Home's session and the reminder times.

### RT-Q37. Can users reach the primary actions with one hand on common phone sizes?
**Already implemented | - | -**
Gym mode hides the tab bar and keeps Log set sticky at the bottom (lib/gymMode.js; styles.css:947-949). Main buttons are full width. Since 7 Dec: unchanged.
Rec: none, keep as is (a thumb-reach check goes in the pilot phone pass).

### RT-Q38. Are swipe gestures discoverable without causing accidental tab changes while scrolling horizontally?
**Already implemented | - | -**
Swipes ignore side scrollers, inputs, .seg and the edge zone (components/useSwipeTabs.js, lib/swipeNav.js). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q39. Does the tab bar remain stable and predictable across modules being enabled or disabled?
**Already implemented | - | -**
Always five tabs: Library takes Meals' slot when Meals is off (components/TabBar.jsx:13-28). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q40. Can users always tell which tab or screen they are on, including after opening a deep link or system notification?
**Already implemented | - | -**
The NavLink highlight follows the hash, and reminder routes are allow-listed (lib/routes.js:17). One nit: /session/recovery and /intervals highlight no tab. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q41. Are back-button, Android gesture navigation, and in-app back behavior consistent?
**Confirmed issue | P3 | S**
listenBackButton (App.jsx:239-253) exits when canGoBack is false. A cold start from a meal or session reminder lands on #/meals or #/workout, and Back leaves the app instead of going Home. Tab taps push history (TabBar NavLink, no replace), so Back also walks every tab visited. Since 7 Dec: unchanged. Needs a phone check to confirm.
Rec: if not on '#/' and there's no history, navigate to '/' (replace) instead of exitApp. AC: cold-open #/meals, press Back once, land on Home; press again, exit.

### RT-Q42. Do dialogs, bottom sheets, and menus close predictably without losing unsaved work?
**Confirmed issue | P2 | S**
Sheet closes on a backdrop tap, Back or a drag (components/Sheet.jsx:58,76) with no unsaved-changes check. OtherFoodSheet's 7 fields (name, kcal, macros, barcode) are lost silently. Since 7 Dec: unchanged.
Rec: an optional `dirty` prop on Sheet; when set, a close asks "Discard what you typed?" Use it in OtherFoodSheet and the History set editor. AC: type a food name, tap the backdrop, see the discard confirm; Cancel keeps the text.

### RT-Q43. Are touch targets large enough for sweaty hands and distracted use during a workout?
**Already implemented | - | -**
The screen harness fails on taps under 44 px on every route and state (e2e/harness.mjs; baseline counts at 0). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q44. Does the layout survive 360 px width, large font scaling, display zoom, and landscape orientation where supported?
**Insufficient evidence | P3 | S**
The harness covers 360/390/412 px LTR+RTL, portrait only. Orientation isn't locked (no screenOrientation in AndroidManifest.xml), so landscape is untested. Text size stops at 130% (lib/theme.js:48-57, AppActivity.java:101 setTextZoom(100)). Since 7 Dec: unchanged. Needs a phone test.
Rec: either lock portrait in the manifest or add one landscape harness width; owner decides on a 150% text step. AC: rotating the A55 on Workout and Meals shows no clipped controls (or the app stays portrait).

### RT-Q45. Are loading, empty, error, disabled, and success states designed rather than left blank?
**Already implemented | - | -**
PageLoading skeleton (App.jsx), EmptyState in the views, SaveBar, error boundary, and undo toasts (components/UndoToast.jsx). The only weak spot is the search empty state (see Q14). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q46. Does the interface communicate destructive actions before the user commits to them?
**Already implemented | - | -**
Big deletes use ConfirmSheet. The weigh-in and History set deletes, which had neither, now give a 7 s Undo (WeighInSheet.jsx:36-39, History.jsx:190 offerUndo), and so do Plan/MyRoutine removes (Plan.jsx:76, MyRoutine.jsx:138). Since 7 Dec: fixed by #308.
Rec: none, keep as is.

### RT-Q47. Can a user undo accidental completion, deletion, meal ticks, or exercise swaps?
**Already implemented | - | -**
Undo now covers a live set delete, an empty started workout (Workout.jsx:784), weigh-in, History set, Plan/MyRoutine removes (#308, store/undo.js), cleared "ate something else" meals (Meals.jsx:121-127, #307) and cook-twice. Meal ticks toggle back, and a swap can be reverted (Workout.jsx:717 swapTo(null)). Since 7 Dec: fixed by #307/#308.
Rec: none, keep as is.

### RT-Q48. Are labels understandable without icons, and are icons understandable without labels?
**Potential improvement | P3 | XS**
Only the open tab shows its label (TabBar.jsx:51-52, by design). The Meals sheet now uses a "swap" icon (MealSheet.jsx:55, #307), but the Workout "Swap exercise" row still uses the undo arrow (Workout.jsx:1046). Since 7 Dec: partly fixed by #307.
Rec: use Icon "swap" on the Workout swap row. AC: Workout.jsx has no `name="undo"` on the swap row.

### RT-Q49. Does dark mode preserve contrast and hierarchy rather than merely invert colors?
**Already implemented | - | -**
Both themes are tokens (styles.css :root and [data-theme=light]). Contrast is tested in lib/themeContrast.test.js, and the harness runs axe in light states. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q50. Are animations useful and restrained, or do they delay common actions and drain battery?
**Potential improvement | P3 | XS**
Reduced motion is honoured (motionFx.js, styles.css). The intro replays after 60 s away (lib/intro.js:62 AWAY_MS), with tap to skip, and having no off switch is deliberate. Its aria-label has untranslated "Tap to skip the intro" (components/Intro.jsx:152). Since 7 Dec: unchanged.
Rec: move the skip text into t(). AC: i18n lint flags no literal in Intro.jsx; en.js has intro.skipAria.

### RT-Q51. Can users reach Settings, Help, Privacy, and backup controls without hunting through nested menus?
**Already implemented | - | -**
The gear is in the top bar on every tab, Data/Privacy/Help are 2 taps away, and there's a Settings search (lib/settingsPages.js). Help points to Send backup (en.js:371). Since 7 Dec: improved by #304.
Rec: none, keep as is.


## Training plans, scheduling, and routine editing

### RT-Q52. Does the selected routine match the user's available days, equipment, experience, and stated training preferences?
**Partially addressed | P3 | XS**
Setup pick uses place/days/experience + beginner_only (lib/fitnessLevel.js routineForLevel/experienceFor). Equipment is handled later by Build a session, now safety-filtered (lib/equipment.js buildSession allow). views/Routines.jsx shows each routine's level but no beginner_only note. Since 7 Dec: Build a session fixed by #305; Routines unchanged.
Rec: with beginner_only on, mark non-beginner routines in Routines ("Beginner plans only" as Import says). AC: beginner_only on -> intermediate routine rows show the note; test in Routines harness state.

### RT-Q53. Can the schedule handle a user who trains on changing days each week rather than fixed weekdays?
**Partially addressed | P3 | M**
Per-date pick of any session or rest (components/DayPicker.jsx -> lib/schedule.js setSessionOn, schedule.test.js "picking another session for today changes only today") plus move to a free day (moveTargets). The 7 Dec panel missed DayPicker. No session-count rotation; each week is planned by hand. Unchanged.
Rec: none for v1; rotation stays on PRODUCT "Could".

### RT-Q54. What happens when a user moves a session onto a day that already contains another session?
**Already implemented | - | -**
Move only offers rest days (lib/schedule.js moveTargets; Plan.jsx:346, Today.jsx:153). DayPicker replaces that one date on purpose, so nothing is doubled. lib moveSession still has no guard if called onto a training day (UI never does). Unchanged.
Rec: none, keep as is.

### RT-Q55. Are rest days, missed sessions, skipped sessions, and completed sessions represented distinctly?
**Partially addressed | P3 | S**
Rest, done (WeekStrip.jsx tick) and "missed yesterday" (lib/comeback.js missedYesterday) are distinct. A past missed day looks the same as an upcoming one in the week strip, and "Not this time" only sets settings.missed_skip, so a skip leaves no trace. Unchanged.
Rec: show past, unlogged session days as "missed" in WeekStrip. AC: weekView test: a past training day with no gym workout gets state 'missed'; strip shows it differently from today/future.

### RT-Q56. Does changing the week start day alter display only, or does it accidentally shift stored workout dates?
**Already implemented | - | -**
Sessions key on weekdayName(iso) (lib/schedule.js sessionKeyOn); week start only shifts weekView/weekStart display. weekSetting.test.js. Unchanged.
Rec: none, keep as is.

### RT-Q57. Can a routine be changed mid-week without duplicating sessions or erasing completed work?
**Already implemented | - | -**
lib/routines.js startRoutine ends the old block yesterday (or drops an untouched block started today), keeps logged workouts; moves for keys the new plan lacks read as rest (schedule.js sessionKeyOn, QA-01). routines.test.js. Unchanged.
Rec: none, keep as is.

### RT-Q58. Are routine descriptions honest about who the routine is suitable for and what equipment it requires?
**Confirmed issue | P3 | XS**
content/routines.py:517 walk-to-run-3 promises "running 5 km" / "20 minutes non-stop", content tops out at 120-300 s bouts and progression.js holdTarget stops at the top ("try a harder version"). :585 football-2 says "to stay injury-free"; padel "Power" day has no power moves (:561). Unchanged.
Rec: copy fix: no outcome or injury promises; name the real top step. AC: pytest asserts no routine description contains "injury-free"/"5 km" unless content reaches it.

### RT-Q59. Are volume, frequency, exercise selection, and progression internally coherent across the full week?
**Confirmed issue | P3 | S**
views/Stats.jsx:280 counts 'none' and 'low' muscles into wsets.lowPlan, so vetted beginner plans are told to "add a set" for obliques, hip flexors etc. (lib/weeklySets.js band, QUIET only covers neck/abductors/shins). Unchanged.
Rec: only list muscles the plan targets as main at all, or only the big groups. AC: weeklySets test: starter-3 gives no lowPlan line for 0-planned minor muscles.

### RT-Q60. Can users understand the difference between warm-up sets and working sets?
**Confirmed issue | P3 | S**
Content says 2x8 at 50-80% (content/routines.py ex warm_up); Workout shows 3 ramps at 40/60/80% (lib/plates.js warmupSets); calendar.js:90 times the content's 2; Plan shows neither. Warm-ups are typed set_type 'warmup' (lib/sets.js). Unchanged.
Rec: one warm-up scheme for content, timing and Workout, and a one-line "warm-up, not counted" on Plan. AC: calendar.js and plates.js use the same set count; test.

### RT-Q61. Are set counts, rep ranges, rest periods, RIR, tempo, and notes consistent between Plan and Start?
**Confirmed issue | P3 | S**
Workout runs recoveryDay in a recovery week (views/Workout.jsx:260); Plan (Plan.jsx:156,171) and Today minutes (Today.jsx:265) use safeDay only, so they show full sets/minutes. Unchanged.
Rec: Plan and Today apply recoveryDay when isRecoveryWeek. AC: in a recovery week Plan day sets = Workout sets; planSummary/Plan test.

### RT-Q62. Can users build a custom day without creating impossible exercise order, duplicate IDs, or invalid set values?
**Confirmed issue | P3 | S**
Plan > Edit reps and rest are free text (views/Plan.jsx reps/rest inputs -> lib/planEdit.js editExercise, no parse check). "8-12 reps", "12-8", "0" break or switch off progression (probe p8, 7 Dec). Sets are bounded 1-10. Unchanged.
Rec: accept only N, N-M (N<M) or Ns/N-Ms (+ "/side"); show an inline error otherwise. AC: planEdit test rejects "12-8", "0", "8-12 reps"; accepts "8-12", "30-45s".

### RT-Q63. Does swapping an exercise preserve the intended movement pattern, target muscles, equipment constraints, and training difficulty?
**Already implemented | - | -**
buildSession and every swap list now pass lib/exerciseSafety.js allowedFor (rules by limit + level; catalogue-aware patterns). lib/equipment.js:39, Workout.jsx:470/511, Plan.jsx:60-63, MyRoutine.jsx:191, Intervals.jsx:92; exerciseSafety.test.js, equipment.test.js. Since 7 Dec: fixed by #305.
Rec: none, keep as is.

### RT-Q64. Are exercise alternatives genuinely close matches, or are users offered biomechanically unrelated substitutions?
**Already implemented | - | -**
Swap sheets filter by allowedFor (catalogue names judged by pattern: knee blocks squat/lunge/quad moves, impact blocks jumps, shoulder blocks dips/overhead). Level: expert never offered to a beginner. Since 7 Dec: fixed by #305. For a user with no limits, "close match" is still muscle overlap only (see Q100).
Rec: none, keep as is.

### RT-Q65. Can a user reorder exercises and still retain supersets, paired sets, and progression history correctly?
**Potential improvement | P3 | S**
lib/planEdit.js moveExercise swaps neighbours and ignores pairs; pairs are by letter (lib/superset.js groupOf), so rest logic survives but the pair can be split visually. History keys on exercise_id, so it is kept. Unchanged.
Rec: move a pair as one block. AC: planEdit test: moving A1 down past B keeps A1 and A2 adjacent.

### RT-Q66. Does the app warn when a custom edit creates an unusually high workload or removes a key movement pattern?
**Potential improvement | P3 | M**
Only a low-volume note (Q59). No high-workload warning, no check for a removed squat/hinge/push/pull. Unchanged.
Rec: one soft note in Plan > Edit when weekly sets for a muscle go over 20 or a day loses its last main lift. AC: weeklySets test for >20 band shown in Plan edit.

### RT-Q67. Can users restore the original template after extensive customization?
**Partially addressed | P3 | S**
Reset per day (lib/planEdit.js resetDay), Undo on remove (Plan.jsx remove -> putBackDay; #308). Picking the same routine again restores its old edits (routines.js:85), so no "reset whole plan". Since 7 Dec: undo added by #308.
Rec: "Reset all days to the original" in Plan > Edit with a confirm. AC: after edits on 3 days, one tap gives effectiveDay == template for all; test.

### RT-Q68. Are session times, reminders, and schedule dates correct across daylight-saving changes and timezone travel?
**Already implemented | - | -**
Reminders re-plan on resume when day, time zone, exact-alarm state changed or plan >6 h old (lib/reminders.js replanOnResume; store/notify.js replanIfNeeded; store/phoneSync.js:152; reminders.test.js). DST probe passed on 7 Dec. Since 7 Dec: fixed by #315. Real flight still worth a phone check.
Rec: none, keep as is.


## Guided workouts, logging, progression, and timer

### RT-Q69. Can a workout be started, paused, resumed, abandoned, and completed without losing logged sets?
**Already implemented | - | -**
Pause/resume/finish in data (lib/training.js, lib/data.js); Discard with ConfirmSheet (Workout.jsx:746,1070); e2e/journeys.mjs `resume` reloads mid-workout and the set is still there. Unchanged.
Rec: none, keep as is.

### RT-Q70. What happens if Android kills the app during a workout and the user returns hours later?
**Already implemented | - | -**
Open workout restored on start (store/useData.js activeWorkoutId); an earlier-day workout >4 h old is closed, duration capped at 180 min (lib/training.js closeStaleWorkouts, MAX_WORKOUT_MIN). training.test.js. Unchanged.
Rec: none, keep as is.

### RT-Q71. Does the suggested weight progression use the correct prior performance for the same exercise, equipment, and variation?
**Already implemented | - | -**
Progression reads history by exercise_id, recovery/easy sessions removed (lib/recovery.js withoutRecovery); a swapped or different-equipment move is its own exercise with its own history. Unchanged.
Rec: none, keep as is.

### RT-Q72. Can double progression handle reps below range, reps above range, missed targets, deloads, and inconsistent equipment increments?
**Partially addressed | P3 | S**
Deload/comeback never under the empty bar (lib/progression.js progressionTarget barKg floor; lib/comeback.js:81; tests). Owned plates ignored (62.5 kg needs 1.25 kg plates); one heavier typo set sets "top" (Math.max) for next time. Since 7 Dec: bar floor fixed by #311.
Rec: round targets to loadable with owned plates (plates.js nearestLoadable). AC: progression test with plates without 1.25 never suggests x.5 kg barbell loads.

### RT-Q73. Are weight suggestions clearly labeled as suggestions rather than commands?
**Potential improvement | P3 | XS**
Reason shows only before the first set (Workout.jsx:897) and reads as an order ("add 2.5 kg"); weight is prefilled; no "Suggested" wording. Unchanged.
Rec: prefix with "Suggested:" and keep it visible after set 1. AC: i18n string + harness state shows reason after one logged set.

### RT-Q74. Can users log bodyweight exercises, assisted exercises, unilateral movements, timed holds, and exercises with no external load?
**Partially addressed | P3 | M**
Plan bodyweight flag now wins (lib/progression.js planBodyweight/bodyweightFor; Workout.jsx:344), timed holds supported (holdTarget), unilateral "per side" parses. Assisted/weighted bodyweight not loggable: added_kg exists in lib/sets.js but nothing writes it. Since 7 Dec: bodyweight advice fixed by #305.
Rec: post-pilot: an optional "+/- kg" field for bodyweight moves. AC: an assisted pull-up logs added_kg -20 and progression reduces assistance.

### RT-Q75. Does the app prevent impossible values such as negative reps, zero-duration holds, or absurd weights while still allowing legitimate edge cases?
**Partially addressed | P3 | XS**
Import now drops impossible sets (#310). In-app caps still differ: picker/stepper 300 kg (components/SetPicker.jsx PICK_MAX_KG), typed table 500 (Workout.jsx:1001), History 500 (History.jsx:36). Since 7 Dec: import fixed by #310; app caps unchanged.
Rec: one max (500) for picker and typed entry. AC: SetPicker allows 320 kg leg press; test.

### RT-Q76. Can a user edit a logged set without corrupting personal records or the workout summary?
**Partially addressed | P3 | S**
Records are recomputed from sets (data.js personalBests), so edits update them; History set delete now has Undo (History.jsx:190, #308). Badges are stored once with a date and stay after a typo is fixed (lib/achievements.js kept). History SetEditor shows kg/reps (max 100) even for a timed hold. Since 7 Dec: undo by #308.
Rec: SetEditor shows seconds (up to 600) for a hold. AC: editing a 120 s plank in History keeps 120 and labels "s".

### RT-Q77. Are warm-up sets excluded from working-volume calculations and personal-record logic where appropriate?
**Already implemented | - | -**
isWorkSet keeps warm-ups out of records, weekly sets, last-time and progression (lib/achievements.js:70, lib/lastTime.js, lib/weeklySets.js hardSetValue). records/data tests. Unchanged.
Rec: none, keep as is.

### RT-Q78. Do paired sets alternate correctly when one exercise is skipped, reordered, or edited mid-session?
**Insufficient evidence | P2 | S**
"Skip" moves an exercise to the end but keeps its pair (lib/tweaks.js skipToEnd); roundDone stays false while the partner owes sets (lib/superset.js), so A may get no rest while B is pending. superset.test.js has no skip/reorder case. Needs phone test / journey. Unchanged.
Rec: add a journey: superset with B skipped -> A sets still get rest. AC: e2e journey passes, or a superset test for skipped partner.

### RT-Q79. Does the rest timer continue accurately with the screen off, app backgrounded, device locked, and notification shade open?
**Insufficient evidence | P2 | -**
System Chronometer countdown + Handler finish inside a specialUse FGS (android .../timer/RestTimerService.java); no AlarmManager backup. Needs phone test (screen off, Doze, Battery Restricted). Unchanged.
Rec: run device test D1 (panel/android.md) on the A55 and a Xiaomi/Infinix. AC: buzz within 2 s in all three states.

### RT-Q80. What happens when the user changes notification permission, battery optimization, or exact-alarm permission while a timer is running?
**Already implemented | - | -**
Rest timer uses no alarms. Granting exact alarms now re-plans reminders on resume (lib/reminders.js replanOnResume prev.exact; reminders.test.js). Since 7 Dec: fixed by #315.
Rec: none, keep as is.

### RT-Q81. Does the timer recover correctly after process death, reboot, clock changes, or timezone changes?
**Partially addressed | P3 | S**
Process death: START_STICKY + prefs restore, startForeground now guarded (RestTimerService.java startForegroundWith try/catch; #315). TZ change: no effect (epoch ms). Manual clock change still moves the end (endsAt from System.currentTimeMillis :213,:502); no boot receiver. Since 7 Dec: sticky-restart crash guard by #315.
Rec: none for v1 beyond a phone test of a kill mid-rest (panel D2). AC: after kill -9, shade timer returns with the right time.

### RT-Q82. Can users add time, skip rest, pause, or restart the timer without duplicate notifications or stale countdowns?
**Insufficient evidence | P3 | -**
One id per state (9101/9102), setOnlyAlertOnce, JS<->shade sync (store/useTimer.js, lib/restTimer.js syncFromShade), tick now 5 s (TICK_MS). Code looks right; needs phone test for duplicate/stale notifications. Since 7 Dec: tick slowed by #315.
Rec: phone check: +15, Skip, Pause from shade and app alternately. AC: one notification, matching time in both.

### RT-Q83. Are timer sounds, vibration, and notification actions accessible and configurable?
**Confirmed issue | P3 | S**
Sounds and vibration are settings (i18n settings.vibration, set.sounds). Shade buttons are RemoteViews TextViews with no contentDescription (res/layout/notif_timer_big.xml n_less/n_more/n_pause/n_skip), and no addAction, so TalkBack reads "+15" and watches get no buttons. Unchanged.
Rec: setContentDescription ("Add 15 seconds", "Skip rest") on each. AC: tests/test_remote_views.py asserts a description per button.

### RT-Q84. Does Gym mode enlarge the controls that matter without hiding critical information or causing layout overflow?
**Confirmed issue | P3 | S**
Gym mode hides the tab bar, makes Log set sticky, Back pauses (styles.css:943-950, lib/gymMode.js); nothing is enlarged. Settings search still promises "gym mode big buttons" (lib/settingsPages.js:62). Unchanged.
Rec: drop "big buttons" from the search words, or enlarge Log set and the steppers in :root.gym. AC: settingsPages test / harness shot shows the chosen behaviour.

### RT-Q85. Can the workout be completed with one hand and minimal screen attention?
**Already implemented | - | -**
Sticky Log set in thumb reach, rest timer, Back pauses (lib/gymMode.js backAction); harness checks 44 px taps at 360 px. One-hand feel still needs the pilot phone. Unchanged.
Rec: none, keep as is.


## Exercise library, movement quality, and accessibility

### RT-Q86. Does every exercise have accurate instructions, equipment, primary muscles, secondary muscles, and a suitable image?
**Confirmed issue | P3 | M**
7 plan moves have no catalogue photo/how-to (Copenhagen Plank, Hollow Hold, Pike Push-up, Reverse Snow Angel, Side-lying Leg Raise, Step-up, Tibia Wall: only content/exercise_targets.py muscles). Mapped variants: Incline Cable Curl -> Incline_Dumbbell_Curl, Hanging Knee Raise -> Hanging_Leg_Raise (content/exercise_photos.py:51,115); ExerciseDetail says "Photos show X, the closest match". Unchanged.
Rec: short own how-to text (3-4 steps) in content for the 7 unmatched plan moves. AC: pytest: every routine move has catalogue match or own steps.

### RT-Q87. Are exercise images licensed appropriately, bundled reliably, and matched to the correct exercise rather than merely present?
**Partially addressed | P3 | S**
Licence fine: free-exercise-db (Unlicense) at a pinned commit, NOTICE written (scripts/fetch_exercise_photos.py:127); bundled by `npm run build:mobile`. Matching is name-based and some are approximate (see Q86). Unchanged.
Rec: a coach looks through the mapped list once (exercise_photos.py). AC: each mapping marked reviewed in content.

### RT-Q88. Do instructions explain setup, execution, breathing, common mistakes, and safe stopping cues?
**Needs product decision | P3 | L**
Catalogue steps are setup + execution only; no breathing, common mistakes or stop cues. Plan notes add some cues (routines.py note=). Writing these for ~800 entries is large. Unchanged.
Rec: owner decides: cues only for plan moves (~60) or none in v1. AC: if yes, every routine move has 1 mistake + 1 stop cue in content; pytest.

### RT-Q89. Can a beginner understand the exercise without knowing gym jargon?
**Partially addressed | P3 | S**
Glossary for RIR and tempo shown on Plan (Plan.jsx:372; lib/plan.js glossary). Trainer plan names still use NG, HG, TVA, SA; search now maps those aliases (lib/searchKey.js ALIASES), but screen labels don't expand them. Since 7 Dec: aliases in search by #314.
Rec: add NG/HG/TVA/SA to the glossary. AC: glossary has an entry for every abbreviation used in plan names; pytest.

### RT-Q90. Are exercise names searchable by common synonyms, spelling variations, and Arabic transliterations when Arabic support arrives?
**Partially addressed | P3 | S**
One shared matcher with aliases (rdl, ohp, db, ng, tva, pushup...), plural stem, joined words (lib/searchKey.js matchesSearch; searchKey.test.js), used by Library, MyRoutine, catalogue.js. Arabic transliterations deferred with Arabic (decided). Since 7 Dec: fixed by #314.
Rec: none for v1; add Arabic aliases with the Arabic text after the pilot.

### RT-Q91. Does search handle typos, partial matches, plural forms, and mixed-language queries?
**Partially addressed | P3 | S**
Partial word-start match, plurals, joined words, "dumbell" handled (searchKey.js). General typos ("sqaut", "benchpress" works, "bech" doesn't) and mixed-language queries not handled. Since 7 Dec: fixed by #314 for the common cases.
Rec: none, keep as is (fuzzy match only if pilot users ask).

### RT-Q92. Can users filter by equipment, muscle group, movement pattern, difficulty, and location without contradictory filters?
**Potential improvement | P3 | XS**
Muscle, equipment and text AND together (views/Catalogue.jsx:60 filterCatalogue); empty result is EmptyState with no "clear filters" (Catalogue.jsx:95). No difficulty or location filter. Unchanged.
Rec: a "Clear filters" button in the empty state. AC: harness state with no match shows the button; tapping it lists results.

### RT-Q93. Does the tappable body map work with touch, keyboard navigation, screen readers, and right-to-left layout?
**Partially addressed | P3 | S**
Map paths are tap-only (components/BodyMap.jsx onClick, svg role="img"), but the 16 muscle chips do the same job for keyboard/TalkBack. "FRONT", "BACK", "Main", "Helps" and default label "Muscle map" are hard-coded, not t() (BodyMap.jsx:87,102-108), against the CLAUDE.md rule. Unchanged.
Rec: move the five strings into i18n/en.js. AC: i18n lint finds no literal text in BodyMap.jsx.

### RT-Q94. Are muscle maps anatomically credible and clearly distinguished between primary and secondary involvement?
**Insufficient evidence | P3 | -**
Main and helper muscles are kept apart (content/exercise_targets.py main/helpers; BodyMap FILL.primary vs FILL.secondary with a Main/Helps key). Anatomical credibility needs a coach to look at screenshots. Unchanged.
Rec: coach review of 10 maps from harness --shots. AC: review notes filed.

### RT-Q95. Can a user identify an exercise when its photo fails to load or is unavailable offline?
**Already implemented | - | -**
Name is always text; no photo -> blank thumb or muscle map (Library.jsx thumb blank; Catalogue.jsx:91); CatalogueDetail says "The exercise photos aren't in this build." on load error (:79). Unchanged.
Rec: none, keep as is.

### RT-Q96. Are exercise instructions available fully offline after a clean install?
**Potential improvement | P3 | XS**
Catalogue is bundled (package.json build:mobile runs fetch_exercise_photos.py first, `&&` stops the build if it fails) and read locally (store/catalogue.js fetch('exercise-db/index.json')); no INTERNET permission. scripts/check-apk.sh does not assert the catalogue is in the APK. Not covered by the 7 Dec panel.
Rec: check-apk.sh asserts assets/public/exercise-db/index.json exists and is non-empty. AC: a build without photos fails check-apk.

### RT-Q97. Do custom exercises behave consistently with built-in exercises in logging, history, stats, and backup?
**Partially addressed | P3 | S**
Custom exercises live in data.exercises (lib/data.js addCustomExercise, custom: true), log by id, appear in History, records, backup. With no catalogue match, Stats weekly sets count them as "unknown" (lib/weeklySets.js doneThisWeek, targetFor ignores muscle_group), so they miss muscle volume and scores. Not covered by the 7 Dec panel.
Rec: targetFor falls back to the saved muscle_group's main muscles. AC: weeklySets test: custom "Cable thing" (Chest) adds chest sets, unknown 0.

### RT-Q98. Can users archive or rename custom exercises without breaking historical workout records?
**Confirmed issue | P3 | S**
No rename, archive or delete for a custom exercise anywhere (no function in lib/data.js; ExerciseDetail.jsx/Library.jsx have no edit). A typo'd name stays in Library and swap lists for good. History is by exercise_id, so a rename would be safe. Not covered by the 7 Dec panel.
Rec: Rename + Hide for custom exercises on ExerciseDetail (hide keeps history). AC: data test: rename keeps all sets/records; hidden exercise is out of Library/swap lists but in History.

### RT-Q99. Are left/right unilateral sets represented clearly so users do not accidentally log only one side?
**Potential improvement | P3 | M**
"8 per side" parses (lib/progression.js holdRange/repRange "/side"); no per-side logging, no hint whether dumbbell kg is per hand or total. Unchanged.
Rec: a one-line hint on unilateral and dumbbell moves ("kg per hand", "reps per side"). AC: Workout shows the hint for "/side" and dumbbell moves; harness state.

### RT-Q100. Can the library communicate when two exercises look similar but are not interchangeable?
**Confirmed issue | P3 | S**
For a user with no limits, swaps are by muscle overlap only (lib/similar.js swapPicks/similarity); 7 Dec probe p5 had Barbell Guillotine Bench Press under "Same muscles (recommended)" for Bench Press (Plan.jsx). Shoulder limit now blocks it (exerciseSafety.js "guillotine"), others still see it. No "looks similar but isn't" note. Probe not re-run (catalogue not in clone). Since 7 Dec: partly by #305 (injured users only).
Rec: a short never-recommend list (guillotine, behind-the-neck, kipping) in swapPicks. AC: similar test: Bench Press picks never include Guillotine.

### RT-Q101. Are mobility, stretching, recovery, cardio, padel, and interval sessions categorized in a way users can understand?
**Already implemented | - | -**
lib/data.js SESSION_TYPES keeps home, recovery, cardio, padel apart from gym days and Intervals; Start now lists them all under "Other sessions" (views/Workout.jsx:190 start.other). Since 7 Dec: #313. Wording clarity is for the pilot.
Rec: none, keep as is.

### RT-Q102. Are movement limitations and equipment substitutions handled without making medical claims?
**Partially addressed | P3 | XS**
Swap copy names the area, not a diagnosis (exerciseSafety.js rules by area; safety strings). Still one claim: football-2 "to stay injury-free" (content/routines.py:585). Unchanged.
Rec: reword to "hamstrings and groin, which take most football strains". AC: pytest bans "injury-free"/"prevent injury" in content.


## Nutrition, meals, macros, hydration, and shopping

### RT-Q103. Can users understand how calorie and macro targets were calculated, including the assumptions and uncertainty?
**Confirmed issue | P2 | S**
Profile "How we got this number" shows BMR x activity, deficit, pace, protein rule (views/Profile.jsx:104-126). kcal is now hidden when it should be (kcalHidden, #306). Two gaps remain: no uncertainty (about ±10%) note; on a lose goal the floor can sit above TDEE (lib/macros.js energyTarget: `if (kcal < floor) kcal = floor`), so a 45 kg/150 cm/75 y woman reads "1019 kcal maintenance" next to "held at 1200, the lowest safe target" = a surplus on a cut. Since 7 Dec: unchanged.
Rec: when floor >= TDEE, target TDEE with reason 'floor_maint' and its own copy; add one "estimate, about ±10%" line. AC: bmr(45,150,75,'female')*1.2 < 1200 -> kcal === tdee, reasons include 'floor_maint'; How text contains "estimate".

### RT-Q104. Do calories reconcile with protein, carbohydrate, and fat targets, or do rounding and inconsistent data create impossible totals?
**Already implemented | - | -**
Targets add up: tests assert 4P+4C+9F within 4-6 kcal (lib/macros.test.js:51,61,110,159; macrosPersonas.test.js:93), also on the capped fallback. Library meals are sums of ingredient rows. Since 7 Dec: unchanged (protein-cap fallback now re-balances carbs, still tested).
Rec: none, keep as is.

### RT-Q105. Are per-meal quantities scaled accurately to the user's target without producing fractional or impractical portions?
**Confirmed issue | P1 | M**
Scaling up still grows protein foods with the factor: lib/portions.js optionChoices floor `factor >= 1 ? option.protein` and keepTo uses `factor` for protein foods; proteinFactor is only set when factor < 1 (planFit :282). Panel probe: 16 y gainer 98 g target gets 218-251 g. Plan fit is still one 1994 kcal plan with CLAMP [0.7, 1.4] (:20), so many small women / most male gainers get "far". Since 7 Dec: unchanged.
Rec: for factor > 1 cap protein foods at max(1, target.protein/planProtein) and let carbs/fat take the rest. AC: factors 1.1-1.4, every fitted day protein <= max(planProtein, P)*1.15 and kcal within 5%. (Far-fit plan: owner decision, see end.)

### RT-Q106. Does meal scaling preserve ingredient ratios and recipe instructions?
**Already implemented | - | -**
Scaling works in unit steps per ingredient (lib/portions.js candidates); recipe steps aren't rewritten, only fixed liquid volumes in 5 soups (acceptable). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q107. Are nutrition values internally consistent between meal cards, recipes, daily totals, and shopping lists?
**Already implemented | - | -**
Meals, MealSheet (#307), shopping and widget all read lib/mealLibrary.js dayFor (fitted portions + swaps + leftovers); ticks freeze `eaten` numbers (lib/meals.js tickMeal/eatenOf). Since 7 Dec: #307 reworked the screen, same source.
Rec: none, keep as is.

### RT-Q108. Can users swap a meal while preserving the intended calorie and macro range?
**Potential improvement | P3 | S**
Swaps are portion-fitted after the pick (dayFor -> fitOption), but the ranker weights kcal fit at 0.1 (mealLibrary.js recommend) and MealRow shows absolute kcal/protein, not the change vs the current meal. Since 7 Dec: unchanged.
Rec: show "+/- kcal, +/- protein vs now" on each swap choice. AC: swap list rows show a signed delta against the slot's current fitted meal.

### RT-Q109. Does the swap system avoid repeatedly suggesting the same meal or unsuitable meals?
**Already implemented | - | -**
recommend() drops the slot's current meal (`exclude`) and `recent`; mealsForSlot filters by slot kind and fasting. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q110. Can users tick meals, untick them, and recover from accidental taps without double-counting?
**Already implemented | - | -**
One meal_logs row per date+slot; tick/untick edits that row (lib/data.js:375-384, lib/meals.js tickMeal), so no double count. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q111. Do meal ticks represent eating the planned meal, or can users record what they actually ate when it differs?
**Potential improvement | P3 | S**
"I ate something else" and extras exist (myFoods.js logCustomMeal, foodExtras.js). Blank carbs/fat are stored as unknown but summed as 0 (foodExtras.js extrasTotals), so carb/fat bars under-read with no marker. Since 7 Dec: unchanged.
Rec: mark the day's carb/fat totals "partial" when any eaten item lacks them. AC: an extra with no carbs shows a "some foods have no carbs" hint under the bars.

### RT-Q112. Can users add their own foods with clear serving units, editable nutrition values, and validation?
**Potential improvement | P3 | S**
Validation is solid (myFoods.js cleanFood: ranges, protein*4 <= kcal+20, energy <= kcal+50). No serving/unit field, and saving the same name silently replaces the old food (rememberFood `same` by name). Since 7 Dec: unchanged.
Rec: optional serving text field + "replace saved 'X' (400 kcal)?" confirm on name clash. AC: saving an existing name with new numbers asks first.

### RT-Q113. Does barcode scanning search only the user's saved foods as promised, and explain clearly when no match exists?
**Already implemented | - | -**
foodByBarcode searches only my_foods; a miss shows 'barcode.new' (components/OtherFoodSheet.jsx:49). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q114. Can duplicate barcodes, malformed barcode values, and two foods with the same name be handled safely?
**Potential improvement | P3 | XS**
cleanBarcode unifies UPC-A/EAN-13 with check digit and a barcode moves to one food only (myFoods.js rememberFood). EAN-8 skips the check digit (`if (d.length === 8) return d`). Same-name: see Q112. Since 7 Dec: unchanged.
Rec: run gtinOk on EAN-8 too. AC: cleanBarcode('00000001') === null, valid EAN-8 accepted.

### RT-Q115. Are ingredient quantities and shopping-list aggregation correct when the same ingredient appears in multiple recipes?
**Potential improvement | P3 | XS**
Aggregation by base|unit is correct (lib/shopping.js:77-80). Counted items stay fractional ("3.5 pc"): formatShoppingQty prints g(total). Since 7 Dec: unchanged.
Rec: round pc/slice/unit up for buying. AC: 3.5 pc shows as 4 pc.

### RT-Q116. Does the shopping list combine equivalent units safely without converting incompatible units incorrectly?
**Already implemented | - | -**
Never converts between units (key includes unit). Latent: two bases share one display name and some foods exist in g and tbsp, but not used by plan/library today. Since 7 Dec: unchanged.
Rec: none (add a content test if those bases come into use).

### RT-Q117. Can users mark shopping items as purchased and keep those checks separate from meal completion?
**Already implemented | - | -**
Shopping ticks live in data.shopping.checked (lib/shopping.js), separate from meal_logs. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q118. Are pantry staples, optional ingredients, recipe yields, and serving counts handled explicitly?
**Already implemented | - | -**
Pantry staples toggle (lib/pantry.js, views/Shopping.jsx), per-meal pantry list, 1 serving per recipe. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q119. Does Ramadan mode correctly reorganize suhoor and iftar while respecting calorie caps and meal timing?
**Needs product decision | P3 | S**
Deficit cap min(25%,15%), 0 with no_fasting_deficit (lib/ramadan.js:136). Times: breakfast at suhoor-45, then 4 meals after iftar; snack2 iftar+240 and dinner iftar+255 are 15 min apart (:127). Since 7 Dec: unchanged.
Rec: owner/dietitian to pick slot split (move one snack to pre-suhoor or merge snack2+dinner). AC: no two Ramadan meal times less than 60 min apart.


## Progress, stats, motivation, and recovery

### RT-Q120. Does the weight trend use dates and measurements correctly rather than connecting unrelated or duplicated entries?
**Already implemented | - | -**
lib/progress.js trendSeries: one weigh-in per date (last wins), sorted by date, gap-aware EMA (alpha per day gap). One body row per date (lib/data.js). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q121. Can users log weight irregularly without the trend becoming misleading or judgmental?
**Already implemented | - | -**
Pace uses Theil-Sen over 28 days, needs 8 weigh-ins over 14 days, skips the first 2 water weeks (lib/pace.js paceRange); copy never says "behind" (components/WeightPace.jsx, en.js goal.next.*). Since 7 Dec: #313 added the trend note on the weight card.
Rec: none, keep as is.

### RT-Q122. Does the safe-pace display explain the band, its source, and what to do when the trend falls outside it?
**Potential improvement | P3 | XS**
"safe range" chip and advice lines exist (WeightPace.jsx; en.js goal.next.fast "Faster than 1% a week..."), but the band itself (0.5-1%/wk lose, 0.25-0.5% gain/recomp, lib/progress.js BANDS) and its basis are never stated. Since 7 Dec: unchanged.
Rec: one muted line under the range: "Safe range: 0.5-1% of your weight a week". AC: Stats > Body pace block shows the band for the current mode.

### RT-Q123. Are body measurements stored with units and dates, and can users edit mistakes without distorting charts?
**Already implemented | - | -**
Measurements per date in cm fields, edit replaces the row; CSV headers carry units. Delete now has Undo restoring the whole row (components/WeighInSheet.jsx:37-38 offerUndo/restoreBody). Since 7 Dec: fixed by #308.
Rec: none, keep as is.

### RT-Q124. Do progress photos remain private, locked where promised, and excluded from exports or system backups where required?
**Already implemented | - | -**
Photos excluded from cloud backup/transfer (android res/xml/data_extraction_rules.xml, xml-v28/backup_rules.xml), never in backups or sent copies (autoBackup.js backupText), FLAG_SECURE while open (views/Photos.jsx securePhotos). Camera->gallery fallback trap (privacy F3) unchanged, P3. Since 7 Dec: unchanged.
Rec: none now; any camera fix must add <queries> IMAGE_CAPTURE + a non-backed-up provider path.

### RT-Q125. Can users recover access to locked photos without creating a security weakness?
**Already implemented | - | -**
Unlock uses the phone's own credential (PhotoLockPlugin, store/photoLock.js), lock state in memory only, import can't turn it off (keepPhotoLock). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q126. Are strength records recalculated after editing or deleting historical workouts?
**Already implemented | - | -**
Records/e1RM are computed from sets on read (lib/data.js e1rm/isWorkSet); deleteWorkout removes its sets. Since 7 Dec: History set delete got Undo (#308).
Rec: none, keep as is.

### RT-Q127. Does muscle volume count only valid working sets and avoid double-counting supersets or unilateral work?
**Already implemented | - | -**
hardSetValue: warm-up 0, drop 0.5 (lib/data.js:254); muscleVolume counts each set once per group. Unilateral = one logged set. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q128. Are recovery indicators clearly described as rough hints rather than clinical measurements?
**Potential improvement | P3 | XS**
lib/activity.js READINESS_TEXT reads as a verdict ("Well recovered", "Poorly recovered. Go lighter today") with no "rough hint from your watch" framing on Home (views/Today.jsx:105-109). Since 7 Dec: unchanged (recovery rework in progress elsewhere).
Rec: prefix with "A rough hint from your watch:". AC: readiness text on Home contains "rough hint".

### RT-Q129. Does poor sleep or resting heart rate influence only the promised recovery hint and never silently change the plan or weights?
**Already implemented | - | -**
readiness() only feeds the Home text and Stats muscle map (+1 recovering day, recoveryExtraDays); nothing in progression/plan/training reads health_daily. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q130. Can Health Connect permission revocation, missing data, stale data, and conflicting weigh-ins be handled transparently?
**Confirmed issue | P3 | S**
lib/health.js mergeWeighIns skips any date already in body_logs, including earlier HC rows, so an HC correction or deletion never reaches the app. Revoked permission returns a PERMISSION reject (HealthPlugin.kt). Since 7 Dec: unchanged.
Rec: let a later HC reading replace an HC-sourced row (never a hand-entered one). AC: sync [150] then [150->95 same day] gives 95 when the row came from HC, 150 kept when typed by hand.

### RT-Q131. Does the app distinguish imported Health Connect data from user-entered data?
**Potential improvement | P3 | XS**
HC weigh-ins are marked only by notes: 'From Health Connect' (health.js:84), lost if the note is edited. Since 7 Dec: unchanged.
Rec: add source: 'hc' on the row (needed for Q130 too). AC: imported rows carry source 'hc' that survives a note edit.

### RT-Q132. Are weekly streaks based on meaningful, achievable behavior rather than punishing rest days or illness?
**Already implemented | - | -**
A week counts with one planned session missed and any workout type (lib/insights.js, insights.test.js:87); pause weeks hold the streak. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q133. Does the free skip behave predictably across week boundaries, timezones, and missed weeks?
**Confirmed issue | P3 | S**
Pause covers only this week or next (lib/streakPause.js pauseChoices); someone sick last week finds the streak already broken. Week-start change is handled. Since 7 Dec: unchanged.
Rec: allow pausing the just-finished week for the first 3 days of the new week. AC: on Monday, last week is offered and pausing it restores the streak.

### RT-Q134. Do badges reward consistency, learning, recovery, and healthy habits rather than weight loss alone?
**Potential improvement | P3 | XS**
Weight-loss badge/milestone retired; waist gated. "Belt notch" (lib/achievements.js:41) still rewards a smaller waist and the top points tier is "Transformation Elite" (content/milestones.py:6). Since 7 Dec: unchanged.
Rec: rename the tier; consider retiring Belt notch. AC: no badge or tier rewards a body-size change.

### RT-Q135. Can users hide motivational features if streaks or badges create pressure?
**Already implemented | - | -**
Quests off now hides the Home streak chip (views/Today.jsx:210), the Badges tab (lib/statsView.js:118) and badge/rank pop-ups (components/Fanfare.jsx quiet). Since 7 Dec: fixed by #312.
Rec: none (default-off for ED-flagged people is an owner decision, see end).

### RT-Q136. Does the fitness test explain what each test measures and avoid comparing incomparable users?
**Already implemented | - | -**
Strength ranks are "for your sex and bodyweight", "not a ranking against other people"; level is "a rough guide... not a medical check" (en.js ftest.levelSub). Since 7 Dec: unchanged.
Rec: none, keep as is.


## Data integrity, offline behavior, backups, and privacy

### RT-Q137. Can the app complete every core flow in airplane mode after a fresh install, not just after cached content has loaded?
**Already implemented | - | -**
Journeys start from an empty phone and abort every non-app request (e2e/journeys.mjs:65,68). No INTERNET permission. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q138. What happens when local storage is full, corrupted, inaccessible, or partially written during a workout?
**Partially addressed | P3 | S**
Unreadable file now goes to Snapshots / recovery screen (#309). Still: the "Couldn't save" bar only shows when every copy fails (saveHealth.js), so a full localStorage alone is silent; real full-storage/low-battery behaviour needs phone test. Since 7 Dec: partly fixed by #309.
Rec: phone test on the A55 with storage filled. AC: fill storage, log a set, kill app, reopen: the set is there or a save warning was shown.

### RT-Q139. Can the Zustand store, file mirror, and persisted state disagree, and which copy wins in every conflict scenario?
**Already implemented | - | -**
store/fs.js read: only a missing file is null, an unreadable one throws; useData.hydrate retries, then setMirrorAside (snapshot "Data that could not be read") or blocks with the recovery screen; tests store/useDataUnreadable.test.js, useDataFileLocked*.test.js. Since 7 Dec: fixed by #309.
Rec: none, keep as is.

### RT-Q140. Is the 'newest copy wins' rule based on trustworthy version metadata rather than unreliable device clocks?
**Confirmed issue | P3 | S**
lib/durable.js pickNewest compares saved_at = Date.now() (stamp). Harm needs clock ahead + localStorage failing while file saves + clock corrected (narrow). Since 7 Dec: unchanged.
Rec: add a monotonic rev counter; compare rev first, saved_at as tie-break. AC: durable test: local rev 5 / saved_at 2030 loses to file rev 6 / saved_at 2026.

### RT-Q141. Can interrupted writes leave a partially valid file that the app mistakenly treats as the newest copy?
**Already implemented | - | -**
parseCopy refuses partial JSON; readMirror falls back to .tmp only when main doesn't parse (store/mirror.js readMirror); corrupt-truncated fixture. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q142. Are writes atomic, validated, and recoverable after process death or low battery?
**Already implemented | - | -**
tmp + rename, one write at a time (lib/durable.js atomicWrite/serialWriter), rename never deletes the good file first (store/fs.js rename). Up to ~0.7 s of taps can be lost on a kill (debounce). Since 7 Dec: unchanged.
Rec: none (process-death on a phone is in the existing device test list).

### RT-Q143. Does every schema migration have tests for old, current, malformed, and partially migrated data?
**Already implemented | - | -**
lib/migrate.js schemaOf/validSchema: "3" read as 3, 2.5/0/-1/null refused without re-running v1->v2 (migrate.test.js:332-339). Since 7 Dec: fixed by #310.
Rec: none, keep as is.

### RT-Q144. Is a snapshot created before every migration, import, and restore, and can the user actually restore it?
**Partially addressed | P3 | S**
Snapshots before migrate, version change, import, restore and unreadable (store/useData.js hydrate/replaceAll); restore from Snapshots now checks loosened safety limits (views/Snapshots.jsx:49-52 loosenedGates/keepSafety). Gaps: start-up upgrade ignores a failed snapshot (store/snapshots.js snapshot returns null, hydrate goes on); only 7 kept (SNAPSHOT_KEEP), so the pre-import one can be pruned. Since 7 Dec: safety part fixed, rest unchanged.
Rec: never prune the newest 'import'/'restore'/'unreadable' snapshot; if the migrate snapshot fails, don't write the migrated copy over the file. AC: 8 'update' snapshots after an import still keep the import one.

### RT-Q145. Can a failed migration roll back completely without losing the only usable copy?
**Partially addressed | P3 | S**
migrate is pure and nothing is written when it throws (startError, blocked). A migration that succeeds with a bug has no undo if its snapshot failed (see Q144). Since 7 Dec: unchanged.
Rec: same fix as Q144. AC: snapshot write failing at start-up leaves the old file untouched.

### RT-Q146. Are backup files versioned, checksummed, validated, and protected against truncated or malicious input?
**Already implemented | - | -**
10 MB cap, JSON/format/schema checks, prototype keys dropped, now range limits on sets and body rows (lib/dataFile.js SET_LIMITS, BODY_LIMITS, setInRange, bodyLogInRange); encrypted files AES-GCM with header AAD, rounds capped 1k-10M. No checksum on plain files (JSON parse catches truncation). Since 7 Dec: fixed by #310.
Rec: none, keep as is.

### RT-Q147. Does importing a backup from a newer version fail safely with a useful explanation?
**Confirmed issue | P3 | XS**
Plain newer file says "Update the app first" (NewerSchemaError). Encrypted file with a newer v: lib/backupCrypto.js readEncrypted requires raw.v === ENC_VERSION, else 'damaged' -> "damaged... Try an older one" (en.js unlock.damaged). Since 7 Dec: unchanged.
Rec: v > ENC_VERSION throws 'newer' with "Update the app" copy. AC: readEncrypted({..., v: 2}) throws code 'newer'.

### RT-Q148. Can duplicate imports create duplicate workouts, foods, measurements, or photos?
**Confirmed issue | P3 | S**
Full import replaces all, no duplicates. CSV round trip: export writes `w.notes || w.workout_type` (lib/csv.js toCsv) but dedupe keys on log_date|notes (previewImport), so a workout with empty notes comes back as a duplicate; holds/warm-ups lose set_type. Since 7 Dec: unchanged.
Rec: dedupe on date + label where label falls back to workout_type the same way export does. AC: toCsv then readWorkoutCsv+previewImport on the same data gives 0 new workouts.

### RT-Q149. Does restore clearly explain what will be replaced and what will be retained?
**Partially addressed | P3 | S**
Import preview shows the file's counts, date range and "what's in the app now (N workouts) will be replaced" (views/Settings.jsx:373); loosened safety limits are asked for import and now snapshot restore. Not said: file is older than the phone's newest log / how many recent days go; photos are kept. Since 7 Dec: safety part fixed, wording unchanged.
Rec: add "This file ends on {date}; your phone has logs up to {date}" and "Photos on this phone stay". AC: importing an older file shows both lines.

### RT-Q150. Can automatic backup recover from revoked folder permissions, renamed folders, disconnected storage, and insufficient space?
**Insufficient evidence | - | -**
Code maps folder_gone/no_space/write_failed and keeps earlier good files (BackupFolderPlugin.java, store/autoBackup.js), but auto backup is off in release (lib/flags.js auto_backup release:false). Needs phone test before it is switched on. Since 7 Dec: unchanged.
Rec: phone test revoked/renamed/full folder before enabling. AC: each case shows its error and the next good run clears it.

### RT-Q151. Is the 14-day backup reminder based on the last successful backup rather than the last attempted backup?
**Already implemented | - | -**
Reminder now counts only copies that left the phone: last_sent_at set only when the share sheet names a target (lib/sendBackup.js shareOutcome/sentOff, offPhoneAt), or a checked auto backup with no error; a Documents export no longer quiets it (lib/durable.js backupDue). Known limit: picking an app then discarding the draft still counts (documented). Since 7 Dec: fixed by #304.
Rec: none, keep as is.

### RT-Q152. Do CSV exports include clear headers, units, dates, encoding, and enough context to be useful?
**Potential improvement | P3 | S**
Headers carry units (weight_kg, waist_cm, protein_g), dates ISO, formula cells escaped (lib/csv.js). No set_type/duration/distance columns (holds and warm-ups indistinguishable), no UTF-8 BOM for Excel with non-ASCII names. Since 7 Dec: unchanged.
Rec: add set_type and seconds columns and a BOM on export. AC: exported CSV starts with ﻿ and a hold row has set_type=hold.


## Android, performance, reliability, and release engineering

### RT-Q153. Does the app behave correctly on Xiaomi/Redmi, Infinix/Tecno, Samsung, Pixel, and low-memory Android devices?
**Insufficient evidence | P2 | M**
OEM handling exists (DevicePlugin autostart screens, START_STICKY, prefs restore); docs/DEVICE_MATRIX.md lists Xiaomi/Infinix/Samsung/Pixel/Android 8-10 but records no results. Since 7 Dec: unchanged.
Rec: needs phone test, run DEVICE_MATRIX steps 1-6 on the pilot Xiaomi and Infinix and write the results in the file. AC: DEVICE_MATRIX has a dated pass/fail per phone per step.

### RT-Q154. Are battery optimization and vendor background restrictions tested against the timer, reminders, and widget?
**Insufficient evidence | P2 | M**
No automated test can cover vendor killers. Since 7 Dec: #315 wraps startForeground (RestTimerService.java:629 startForegroundWith try/catch) so an OEM sticky restart can't crash; effect not run on a phone.
Rec: needs phone test (panel D1/D2/D4: locked rest, kill -9 restart, OEM kill with reminders). AC: rest-done arrives within 2 s on Xiaomi and Infinix with default battery settings.

### RT-Q155. Does the app explain when Android has blocked a reminder or background task rather than silently pretending it will work?
**Already implemented | - | -**
Settings > Check reminders reads notifications, exact alarm, battery and maker (store/notify.js reminderHealth/fixReminder, lib/reminderHealth.js + test); useTimer.js shows shadeBlocked when notifications are off. Since 7 Dec: fixed by #315, granting exact alarms now re-plans on resume (notify.js replanIfNeeded, planState).
Rec: none, keep as is.

### RT-Q156. Do notifications use the correct channels, permission flow, actions, icons, and localized content?
**Potential improvement | P3 | S**
Channels and icon fine; rest card text goes through tx() keys. Widget and channel names are hard-coded English (TodayWidget.java:154 "Meals done for today", WeekWidget.java:40-44, WaterWidget.java:78-84 content descriptions). Since 7 Dec: unchanged. Arabic deferred, so P3.
Rec: before Arabic, pass widget/channel strings from JS like RestTimerService tx(). AC: grep of widget/*.java finds no user-visible string literals.

### RT-Q157. Can notification permission be denied without breaking unrelated features?
**Already implemented | - | -**
Denied notifications: rest timer still runs in-app, FGS runs without POST_NOTIFICATIONS on 13+, Settings shows reminders "blocked" (panel android Q157). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q158. Does the Home-screen widget update after workout completion, meal ticks, schedule edits, and midnight rollover?
**Partially addressed | P3 | XS**
Data change pushes the widget (store/phoneSync.js subscribe -> pushWidget, also on resume); 7 days pre-computed (lib/widget.js WIDGET_DAYS=7); updatePeriodMillis 1800000 (res/xml/widget_today_info.xml:13), so up to 30 min stale after midnight. Since 7 Dec: unchanged.
Rec: needs phone test (panel D8) only; 30 min lag is acceptable. AC: widget shows the new day within 30 min of midnight without opening the app.

### RT-Q159. What happens when the widget is resized, removed, restored, or hosted by a launcher with unusual behavior?
**Potential improvement | P3 | S**
One fixed layout per widget, no onAppWidgetOptionsChanged anywhere; Today widget targets 4x3 but minResize 110x70 dp (widget_today_info.xml:8-12), so shrinking clips. Remove/restore is stateless and safe. Since 7 Dec: unchanged.
Rec: raise minResizeWidth/Height to the size the layout fits. AC: Today widget at its minimum size on Pixel and Samsung launchers shows no cut text.

### RT-Q160. Does the app recover gracefully after force stop, reboot, app update, storage cleanup, and OS upgrade?
**Partially addressed | P3 | S**
Force stop/update: reminders re-planned at next open (notify.js watchReminders run()) and now on every resume (#315 replanIfNeeded). Reboot: plugin restore receiver fires every missed reminder ~15 s after boot (upstream LocalNotificationRestoreReceiver). Since 7 Dec: improved by #315.
Rec: needs phone test of reboot with a missed reminder; accept or file upstream. AC: after a reboot no reminder older than 30 min is shown.

### RT-Q161. Are cold start, screen transitions, search, charts, and large history lists fast on a modest Android phone?
**Partially addressed | P3 | S**
e2e/device.mjs checks Home with 3 years of data under 2 s at 6x slower CPU and a logged set under 100 ms (device.mjs:104-132). Search, Stats charts and History list speed are not measured. Since 7 Dec: unchanged.
Rec: add Stats and History list timings to device.mjs with the 3-year fixture. AC: both render under 2 s at 6x CPU in CI.

### RT-Q162. Does memory usage remain stable after repeated navigation, opening photos, and long workout sessions?
**Insufficient evidence | P3 | S**
Photo cache bounded (store/photos.js), decode at 1080 px. Since 7 Dec: #315 cut the rest-card tick to 5 s (RestTimerService.java:164 TICK_MS=5000), but the photo bitmap is still re-set each tick (:414 setImageViewBitmap).
Rec: needs phone test (60 min session memory/battery on a low-end phone). AC: dumpsys meminfo flat within 10% over the session.

### RT-Q163. Are images appropriately compressed and cached without causing excessive APK size or storage growth?
**Potential improvement | P3 | XS**
No APK size check in scripts/check-apk.sh; minifyEnabled false (android/app/build.gradle:60). Release APK size not measured here. "APK size guard" is already in PRODUCT.md Could. Since 7 Dec: unchanged.
Rec: print APK size in check-apk.sh (no fail yet). AC: release CI log shows the APK size in MB.

### RT-Q164. Can the app handle font scaling, TalkBack, switch access, contrast settings, and reduced motion?
**Partially addressed | P2 | S**
Reduced motion thorough (store/motionFx.js, styles.css). Text size capped at 130% (lib/theme.js:48 TEXT_SIZES, AppActivity.java:101 setTextZoom(100)); Android allows 200%. TalkBack/switch access never run on a phone. Since 7 Dec: unchanged.
Rec: add a 160% step plus a harness pass at it; needs phone TalkBack test. AC: harness at 160% text shows no clipped controls at 360 px.

### RT-Q165. Are English and right-to-left layouts tested at every supported width, including mixed numbers, units, and punctuation?
**Partially addressed | P3 | XS**
Harness runs every route LTR+RTL at 360/390/412 (e2e/harness.mjs:46-47) with English text only. New: Meals drift warning text is hard-coded English outside t() (views/Meals.jsx:231-232 "with these picks", "It is a refeed day..."). Since 7 Dec: new finding.
Rec: move those Meals strings into en.js. AC: i18n lint reports no literal text in Meals.jsx.

### RT-Q166. Do local dates remain correct when the device timezone changes while a workout or timer is active?
**Insufficient evidence | P3 | XS**
Workout log_date set at start; rest timer is epoch-based; reminders now re-plan when the time zone changes (notify.js planState tz, #315). Open: whether the WebView sees a new zone without restart. Since 7 Dec: fixed (reminders) by #315.
Rec: needs phone test (panel D5, change zone mid-rest). AC: Home date and reminders follow the new zone after resume.

### RT-Q167. Are app permissions minimal, requested just in time, and explained in plain language?
**Confirmed issue | P3 | XS**
Permissions are minimal and just-in-time (notifications on toggle, HC on enable, no storage/camera); INTERNET removed (AndroidManifest.xml:188 tools:node="remove"). But PRIVACY.md:42 still lists "Internet" under permissions. Since 7 Dec: unchanged.
Rec: drop the Internet line from PRIVACY.md permissions (keep "sends nothing" elsewhere). AC: PRIVACY.md permission list matches the manifest.

### RT-Q168. Does the release APK install over the previous signed release while preserving data on real devices?
**Insufficient evidence | P2 | S**
versionCode from tag (scripts/version-from-tag.sh), cert check (check-apk.sh), CI update over previous release on API 34 emulator (scripts/update-over-install.sh). Real-phone pass not recorded in DEVICE_MATRIX. Since 7 Dec: unchanged.
Rec: needs phone test (DEVICE_MATRIX step 1 on the A55 before the pilot tag). AC: recorded pass with the set still present after update.


## Stakeholder red-team: skeptical users, coaches, dietitians, QA, privacy, and business

### RT-Q169. If a skeptical beginner says 'this app is guessing my calories and pretending to be a coach,' what concrete evidence can the product show?
**Partially addressed | P2 | XS**
Profile shows the sum (BMR x activity, i18n/en.js:700-702), help.kcal.a explains it, and the burn check compares the estimate with the logged month (en.js:1630-1634). Nowhere says targets are a starting estimate that the check-in adjusts. Since 7 Dec: unchanged.
Rec: one line under Profile targets: "A starting estimate. After 3-4 weeks of logging, the burn check shows if it fits you." AC: the line shows on Profile and is hidden with kcal hidden.

### RT-Q170. If a strength coach audits the routines, progression, substitutions, and volume logic, where will they find undocumented assumptions?
**Needs product decision | P2 | M**
Coach list still open: fixed 2.5 kg DB/KB step (lib/progression.js:41-47), content warm-up 2 sets 50-80% (content/routines.py:22) vs app ramp in lib/warmup.js, one heavy set drives next target. Since 7 Dec: #311 bar/deload floor and #305 beginner_only in swaps fixed; rest unchanged.
Rec: coach reviews panel/coach.md sec 3 list; record answers in the training-programming skill. AC: each assumption is either documented or has a test.

### RT-Q171. If a registered dietitian audits the meal library, calorie targets, protein targets, and food swaps, what errors will they uncover first?
**Partially addressed | P2 | M**
Fixed by #306: Profile hides kcal (views/Profile.jsx:76 kcalHidden), protein cap before the incomplete-profile return (lib/macros.js:244). Still open for a dietitian: protein growth when scaling up, one base plan not fitting small women / big gainers, kidney cap on current weight.
Rec: dietitian answers REPORT sec 5 Q1-Q3 before the pilot. AC: answers written in the nutrition-domain skill with a test per decision.

### RT-Q172. If a user has a bad experience, can they distinguish an app defect from a limitation of an estimate or an individual response?
**Partially addressed | P3 | XS**
Bug report is a text the user previews (Settings > About), estimates are labelled on records and burn check. No line tells a user "results vary person to person; this is an estimate, not an error". Since 7 Dec: unchanged.
Rec: covered by Q169's line; add one Help Q "My weight isn't moving as predicted". AC: Help has that entry pointing to the burn check.

### RT-Q173. If a privacy-conscious user inspects traffic and permissions, is there any behavior that contradicts the privacy promise?
**Already implemented | - | -**
No INTERNET permission, webContentsDebuggingEnabled false, non-exported services/receivers/providers (panel privacy Q173). Since 7 Dec: unchanged; only doc drift remains (see Q167, Q183).
Rec: none, keep as is.

### RT-Q174. If a QA engineer tries to break every screen with rapid taps, back navigation, app backgrounding, and malformed data, what fails?
**Confirmed issue | P3 | S**
e2e/monkey.mjs exists but only as npm run e2e:monkey (package.json:21); not in .github/workflows, and it has no double-tap or backgrounding step. Since 7 Dec: unchanged.
Rec: add monkey to the CI device job with rapid double-taps and a visibility hide/show step. AC: CI runs monkey on each PR and fails on any page error.

### RT-Q175. If a user loses their phone tomorrow, can they recover their data using only the backup instructions?
**Partially addressed | P3 | S**
Fixed by #304: Send backup via share sheet, export falls back to share when Documents write fails (lib/sendBackup.js exportWithFallback), reminder counts only off-phone copies (offPhoneAt), help text fixed (en.js:371-374). Left: CSV export on Android 8-10 still fails with "Check storage permission" (Settings.jsx:261-264, en.js:263).
Rec: give CSV export the same share-sheet fallback. AC: with saveExport throwing on a phone, CSV export opens the share sheet.

### RT-Q176. If a user has no gym, no equipment, little time, or a changing schedule, does the product still deliver a credible experience?
**Already implemented | - | -**
Home, bar, circuit and runner routines; build-a-session now goes through the safety filter (lib/equipment.js -> exerciseSafety.js, #305); bodyweight moves get no added-weight advice (progression.js bodyweightFor). Since 7 Dec: fixed by #305/#311.
Rec: none, keep as is.

### RT-Q177. If a user is embarrassed by their weight or fitness level, does the language respect them or make them feel judged?
**Potential improvement | P3 | XS**
Copy is calm overall. Nits remain: "Weigh in {n} more time(s)" (en.js:668), "Transformation Elite" (content/milestones.py:6), "Ate planned meals, no takeaway today" (content/bonus_tasks.py:19). Since 7 Dec: unchanged.
Rec: plural-aware weigh-in line and a plainer milestone name. AC: no "(s)" in en.js.

### RT-Q178. If a user has low digital literacy, can they recover from mistakes without asking the developer for help?
**Already implemented | - | -**
Undo on weigh-in and set deletes (components/WeighInSheet.jsx:38 offerUndo, store/undo.js), snapshots, Help entries for backup and new phone. Since 7 Dec: fixed by #308.
Rec: none, keep as is.

### RT-Q179. If a user is visually impaired, can they complete onboarding, a workout, a meal tick, and a backup independently?
**Insufficient evidence | P2 | S**
Code is a11y-aware (HoldButton TalkBack commit, RulerPicker inputs, Announcer, inert behind sheets); harness runs axe. No TalkBack run of setup, workout, meal tick and backup on record. Since 7 Dec: unchanged.
Rec: needs phone test, TalkBack pass of those 4 journeys. AC: each completed with TalkBack only, noted in DEVICE_MATRIX.

### RT-Q180. If a user is left-handed, can they comfortably use the main workout controls?
**Already implemented | - | -**
Main workout controls are full width or mirrored steppers (panel ux Q180). Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q181. If a user has limited connectivity for months, does the app remain fully useful and maintainable?
**Already implemented | - | -**
No network code at all (INTERNET removed); content ships in the APK; updates are a browser link (PRIVACY.md:42). Fully usable offline indefinitely. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q182. If an Android platform engineer reviews the native plugins, are lifecycle, permissions, threading, and resource cleanup handled correctly?
**Partially addressed | P3 | XS**
Fixed by #315: startForeground guarded (RestTimerService.java:629-640), 5 s tick. Left: class comment still promises an Android 16 Live Update (RestTimerService.java:36-37) with no promoted-notification code; rest end uses wall clock, so a manual clock change ends or lengthens a rest (panel F4).
Rec: correct the Live Update comment. AC: no comment claims a feature that has no code.

### RT-Q183. If a Play Store reviewer checks every declaration and permission, will the app's behavior match its claims?
**Confirmed issue | P3 | XS**
docs/play/listing.md:42 promises "an optional automatic backup" but release hides it (lib/flags.js:15 auto_backup release:false); listing.md:41 "never leaves your phone unless you export or share it" ignores Android/Google backup that PRIVACY.md describes. Since 7 Dec: unchanged.
Rec: reword listing.md lines 41-42 to match the release build. AC: every listing claim maps to a release-visible feature.

### RT-Q184. If a competitor copies the visible features, what defensible user value remains beyond the interface?
**Needs product decision | P3 | -**
Defensible value: Egyptian meal plan with real ingredients, safety screening gates, Ramadan mode, fully offline. Gamification is the easiest part to copy. Not a code question. Since 7 Dec: unchanged.
Rec: owner states these 3-4 points in PRODUCT.md "Who it is for". AC: PRODUCT.md names the edge in one paragraph.


## New-feature discovery and product opportunities

### RT-Q185. Would a session-count rotation option solve a real problem for users whose work schedules change weekly, without requiring a plan generator?
**Potential improvement | P3 | M**
No session-count rotation (no rotation logic in lib/schedule.js or lib/plan.js). Moves (Plan > Move to), "Still time today?" and catch-up on a free day cover part of it (en.js:378, 390). Already PRODUCT Could. Since 7 Dec: unchanged.
Rec: after pilot, a "next session in order" week mode using existing templates. AC: missing a day shifts the next session, not skips it.

### RT-Q186. Could a simple training-readiness check help users choose between planned, lighter, and recovery sessions without pretending to diagnose readiness?
**Needs product decision | P3 | M**
Pieces exist: recovery week (lib/recovery.js recoveryDay), comeback lighter session (lib/comeback.js), pain notes feed the Recovery score. No pre-session "lighter today" choice. REPORT no-go: no readiness score that changes weights. Since 7 Dec: unchanged; recovery work in progress.
Rec: owner decides after the recovery PRs land; if yes, a plain 3-choice tap, no score. AC: picking "lighter" applies recoveryDay to today only.

### RT-Q187. Would a controlled HIIT frequency guard reduce overuse risk while allowing experienced users to override it knowingly?
**Partially addressed | P3 | S**
Fixed by #305: Intervals reads beginner_only/needs_clearance and runs gentler sets (lib/safety.js:326 intervalGate, lib/intervals.js gentleIntervals, intervals.test.js Q187). No weekly frequency limit: the 8 PM plan allows HIIT on every weekday (lib/evening.js setEvening, no cap).
Rec: a soft note when more than 3 interval evenings are planned in a week, user can keep them. AC: picking a 4th HIIT evening shows the note once.

### RT-Q188. Could a maintenance-phase graduation flow help users transition out of a fat-loss goal without treating maintenance as failure?
**Partially addressed | P3 | S**
Goal-reached card -> reverse diet to maintenance (lib/maintenance.js reversePlan/startMaintenance, Today.jsx:148), framed as a win. A manual Profile switch lose -> maintain jumps straight to maintenance kcal with no reverse. Since 7 Dec: unchanged.
Rec: route the Profile goal change through startMaintenance. AC: switching lose -> maintain in Profile creates a reverse plan.

### RT-Q189. Would a vegetarian meal-plan variant be valuable, and can its protein adequacy be reviewed rather than assumed?
**Needs product decision | P3 | L**
No vegetarian tag or plan in content/ (only 2 lunch and 5 dinner meals have no meat or fish; veg lunches 29-33 g protein per panel). Since 7 Dec: unchanged.
Rec: after pilot, only if a pilot user asks; dietitian checks daily protein per veg day. AC: every veg plan day reaches the protein target in a content test.

### RT-Q190. Could a refeed or higher-calorie-day explanation prevent users from misusing the concept or treating it as a metabolism reset?
**Confirmed issue | P3 | XS**
Day 14 is "Refeed day" for everyone (content/meal_plan.py:53 is_refeed; views/Meals.jsx:178), including maintain, gain and no_deficit people, with no explanation; the refeed sentence is hard-coded English (Meals.jsx:232). Since 7 Dec: unchanged.
Rec: show the refeed label only in a deficit, with one line: "Eat more today on purpose; it is a planned break, not a metabolism fix." AC: maintain/gain/no_deficit users see no refeed label.

### RT-Q191. Would an accessory refresh suggestion help users avoid stale routines without generating unvetted programs?
**Partially addressed | P3 | M**
The 8-week check-in already offers a better ready-made plan, then keep-or-swap per exercise (lib/checkIn.js checkInDue/checkInExercises), with safety-filtered swaps. No accessory-only refresh prompt. Already PRODUCT Could. Since 7 Dec: unchanged.
Rec: none before pilot; the check-in covers it.

### RT-Q192. Could one simple points currency reward consistency and learning without turning the app into a manipulative game?
**Needs product decision | P3 | M**
There are already several currencies: quest points with tiers, badges, ranks E-S, streak (lib/quests.js totalPoints, lib/achievements.js, lib/ranks.js). Since 7 Dec: #312 Quests off now hides streak and badges; new installs start with Quests off (lib/setup.js questsOffForNew).
Rec: owner decides which to remove; one currency means fewer, not one more. AC: n/a until decided.

### RT-Q193. Would an optional co-op challenge work offline through manually exchanged codes or files while preserving the no-server promise?
**Not applicable | - | -**
Co-op challenge is PRODUCT.md "Could, after v1" and on REPORT's no-go list; it would need code/file exchange between phones. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q194. Could a workout graduation summary celebrate skill and consistency without making weight or appearance the center?
**Potential improvement | P3 | S**
No graduation summary (no "graduat" in lib/ or en.js). Finish card and records could be reused. Already PRODUCT Could. Since 7 Dec: unchanged.
Rec: after pilot, a summary at the 8-week check-in: sessions done, records, consistency, no weight. AC: the summary never shows body weight or photos.

### RT-Q195. Would a weekly review help users identify one practical adjustment instead of overwhelming them with more charts?
**Potential improvement | P3 | S**
Only the 8-week check-in (lib/checkIn.js CHECKIN_WEEKS=8) and Stats charts. No weekly one-change review. Since 7 Dec: unchanged; #313 added a weight trend note on Start.
Rec: after pilot, a weekly line on Home with one suggested change from existing data (missed session, protein short, hard sets high). AC: at most one suggestion a week, no new chart.

### RT-Q196. Could a habit planner for sleep, steps, or mobility add value without expanding into an unfocused wellness dashboard?
**Already implemented | - | -**
Habits already shipped with sleep, bed and mobility (lib/habits.js, daily quests); off by default for new installs (lib/habitsInvite.js). Adding more would be the unfocused dashboard the question warns about. Since 7 Dec: unchanged.
Rec: none, keep as is.

### RT-Q197. Would a personal exercise substitution list reduce friction for users with limited equipment or crowded gyms?
**Potential improvement | P3 | M**
Plan > Edit swap persists per day and is safety-filtered (lib/planEdit.js:47 swapExercise, views/Plan.jsx uses exerciseSafety, #305); the Workout swap is per session; "Do this again" carries swaps (lib/doAgain.js). No per-exercise "always use X instead" list.
Rec: after pilot, "Use this swap every time" on the Workout swap sheet, re-checked by allowedFor. AC: a remembered swap is dropped when a new safety limit blocks it.

### RT-Q198. Could a simple meal-prep mode turn the shopping list into a realistic cooking plan with batch quantities?
**Potential improvement | P3 | M**
Shopping list merges by ingredient and knows "cook twice" leftovers (lib/leftovers.js, lib/shopping.js); no grouping by cook session. Since 7 Dec: #307 moved Cook twice into MealSheet.
Rec: after pilot, a "Prep day" view grouping the week's cook-twice meals with batch amounts. AC: quantities equal the shopping list totals.

### RT-Q199. Would a pantry inventory meaningfully reduce food waste, or would it add too much maintenance burden?
**Already implemented | - | -**
The low-effort part exists: pantry staples marked once leave the list (lib/pantry.js togglePantry, MAX_PANTRY 100). Full inventory needs daily upkeep for no clear gain. Since 7 Dec: unchanged.
Rec: none, keep as is (do not build inventory).

### RT-Q200. Could a nutrition label capture tool be introduced later with explicit uncertainty and user confirmation for every extracted value?
**Not applicable | - | -**
PRODUCT.md "Won't now" says label reading with the camera is for later; barcode lookup in own foods shipped (store/barcode.js, lib/myFoods.js). Since 7 Dec: unchanged.
Rec: none for v1; later, every extracted field confirmed, per-100 g vs per-pack choice, on-device OCR only.


# Part B: product-story questions PS-Q1 to PS-Q200

Checked against main v1.1.119 (6b749c8), read-only, 10 Dec 2026. Sources: the product-story panel files (strategist, personas, journeys, coach, dietitian, motivation, trust, pm). Where cross-review A corrected a panel, the correction is used. Duplicate answers are merged into one entry. No pilot has run: claims about users are marked Insufficient evidence. Paths are under mobile/src/ unless they start with content/, docs/ or mobile/android/. Refs: S-* panel stories, T-* docs/PRIORITIZED_BACKLOG.md, G-* docs/GAP_REGISTER.md, P-* PM process items.

## Product promise and audience

### PS-Q1. Who is Tafra's primary user today, described by needs and behavior rather than demographics?
**Partially addressed | P2 | XS**
Finding: PRODUCT.md "Who it is for" and .claude/skills/user-persona/SKILL.md describe one blended self-coached user. No one-line behaviour definition exists (follows a handed-over plan, trains 2-5 days, eats mostly home food).
Rec: Add one behaviour line to PRODUCT.md once the owner picks the promise. Refs: S-STR-1, G-01.

### PS-Q2. What moment makes someone choose Tafra over a notebook, spreadsheet, or generic tracker?
**Insufficient evidence | P3 | XS**
Finding: The switch moment ("I start again and don't want to plan it") is a guess. Setup (lib/setupSteps.js) ends with a week plan, meal plan and targets, which a notebook can't give, but the listing never names the moment.
Rec: Ask the moment in pilot interviews, then name it in the listing. Refs: T-16, G-01.

### PS-Q3. What painful job does Tafra promise to make easier, and does it solve that job end to end?
**Partially addressed | P2 | M**
Finding: Training is end to end (lib/plan.js, Workout, lib/progression.js, lib/checkIn.js, lib/comeback.js). Food uses one base plan scaled 0.7-1.4x (lib/portions.js CLAMP), so many bodies land off target, and scaling up overloads protein.
Rec: Fix protein-first scaling with a dietitian rule; narrow the listing copy until then. Refs: G-43, T-20, T-07.

### PS-Q4. Is Tafra primarily a training companion, nutrition companion, habit system, or coherent combination?
**Needs product decision | P3 | M**
Finding: PRODUCT.md frames training plus nutrition, but habits, quests, challenges, ranks, scores and points (lib/quests.js, lib/challenges.js, lib/ranks.js) add a third "game" identity.
Rec: Cut nothing before the pilot; ask friends which motivation feature they noticed, then the owner decides. Refs: S-STR-5, S-MOT-4, G-64, T-45.

### PS-Q5. What does 'Your next leap' mean in observable user progress?
**Needs product decision | P3 | XS**
Finding: "Your next leap" (en.js intro.slogan, README) has no metric or screen behind it. PR detection already exists (lib/finishChips.js, lib/records.js).
Rec: Owner decides if it is a mood line or tied to a moment such as the first weight increase; copy only, no feature. Refs: G-01.

### PS-Q6. What meaningful outcome can a new user achieve in the first ten minutes?
**Already implemented | - | -**
Finding: In ten minutes a new user gets setup (lib/setupSteps.js), safety screening, a routine, kcal and protein targets, today's session and the tour (lib/tour.js).
Rec: None, keep as is.

### PS-Q7. What does a successful first week look like for a beginner, an intermediate lifter, and a returning user?
**Insufficient evidence | P3 | XS**
Finding: lib/firstWeek.js gives everyone the same five steps; lib/comeback.js handles returners; beginners get starter routines. No success bar per segment is written, and there is no pilot data.
Rec: Set per-segment bars in the pilot kit (for example beginner 2 sessions plus 5 meal ticks); no new UI. Refs: T-16.

### PS-Q8. Which underserved user segment benefits most from Tafra's offline-first approach?
**Insufficient evidence | P3 | -**
Finding: The guess is privacy-wary people, people with patchy or costly mobile data, and Ramadan fasters (lib/ramadan.js). No pilot data supports any segment yet.
Rec: Ask in the pilot why friends would pick an offline app. Refs: T-16.

### PS-Q9. Who should not use Tafra, and are those boundaries communicated honestly?
**Partially addressed | P2 | XS**
Finding: lib/safety.js gates pregnancy, ED history, medical conditions and under-18, and the listing has a medical disclaimer. Nothing says who Tafra is not for (medical diets, vegetarians, people wanting food search, iPhone).
Rec: Add a short "for / not for" block to Help and the listing, pointing flagged people to a doctor. Refs: S-STR-2, T-12, G-02.

### PS-Q10. What behavior would prove Tafra has become part of someone's routine?
**Insufficient evidence | P3 | XS**
Finding: A routine signal would be 3+ sessions a week for 4 weeks plus weekly weigh-ins. There is no telemetry by design, so it can only be learned by asking.
Rec: Use the pilot exit interview and friends reading their own Stats > Overview aloud. Refs: T-16.

### PS-Q11. What is the strongest reason to keep Tafra installed after three months?
**Partially addressed | P3 | -**
Finding: Month-3 reasons exist: records and trend (lib/records.js, lib/movers.js), the 8-week lib/checkIn.js, lib/maintenance.js after the goal. Graduation is still a "Could".
Rec: Keep graduation post-v1, as decided. Refs: G-13.

### PS-Q12. What advantage cannot be replicated by combining a timer, notes app, and generic meal plan?
**Already implemented | - | -**
Finding: A timer plus notes can't prefill the next weight (lib/progression.js), build a shopping list (lib/shopping.js), move calories from the trend (lib/targetCheck.js), swap for an injury (lib/exerciseSafety.js) or cap a Ramadan deficit (lib/ramadan.js).
Rec: None, keep as is. Use this list as the core of the listing.

### PS-Q13. Does Tafra help users make decisions or mostly display information and request logging?
**Partially addressed | P2 | M**
Finding: The app does decide (progression reason line, targetCheck offers, checkIn betterRoutine, comeback lighter loads, pace.js arrivalWindow), but the decisions are spread over Home, Plan and Stats. The proposed Home "This week's call" line (S-STR-3) conflicts with the one-card rule (lib/homeCard.js).
Rec: Drop S-STR-3; after the pilot, let the Sunday wrap-up carry the one weekly decision. Refs: T-25, G-08.

### PS-Q14. Which user outcome matters most, and how does Tafra handle trade-offs between outcomes?
**Partially addressed | P2 | XS**
Finding: Code already ranks safety first (lib/safety.js) and protects strength on a cut (overview.js keptWhileCutting), but the outcome order is not written anywhere.
Rec: Write "safety > consistency > body composition > performance" in PRODUCT.md (docs only). Refs: S-STR-1, G-01.

### PS-Q15. Can the product promise be explained without listing features?
**Confirmed issue | P2 | XS**
Finding: The listing and README are feature lists ("TRAIN / EAT / SEE PROGRESS"); no promise sentence leads them.
Rec: Lead the listing with the chosen promise and put features under it. Refs: S-STR-1, G-01, G-82, T-07.

### PS-Q16. Which user assumptions are supported by pilot evidence and which are guesses?
**Insufficient evidence | P2 | S**
Finding: Only one friend (6 Nov) supports anything: choosing weekday splits (shipped) and meals being too regional. One app for both halves, offline as a reason, meal fit, streaks, self-selecting a routine and Ramadan value are all guesses.
Rec: The 4-17 Jan pilot must test the top three guesses with set questions. Refs: T-16.

### PS-Q17. What user segment should Tafra serve exceptionally well before expanding?
**Needs product decision | P2 | -**
Finding: The strategist proposes Egypt-based self-coached gym-goers on fat loss or recomp (the founder's profile). Personas asks whether the pilot persona is the gym cut (P1) or the New-Year beginner (P3). This also decides home-bodyweight priority.
Rec: Owner picks the first segment before the pilot kit is sent. Refs: T-16, T-46.

## Personas and jobs-to-be-done

### PS-Q18. Have personas been defined by context, motivation, capability, and constraints rather than stereotypes?
**Partially addressed | P3 | S**
Finding: .claude/skills/user-persona/SKILL.md is context-based, not stereotyped, but is one blended user with no prioritised types or triggers.
Rec: Adopt the panel's P1-P6 persona map and check it with 5 persona questions in the pilot. Refs: T-16.

### PS-Q19. What story represents a beginner who has never followed a structured gym program?
**Already implemented | - | -**
Finding: lib/setup.js pickRoutine sends "new" to starter-2/3; lib/firstWeek.js card, lib/starter.js auto-open how-to, tour and fitness check support a first-timer. Whether beginners understand it is unknown.
Rec: None, keep as is. Observe "can a beginner finish session 1 unaided" in the pilot. Refs: T-16.

### PS-Q20. What story represents an experienced lifter who needs reliable progression records?
**Already implemented | - | -**
Finding: lib/progression.js, lib/records.js, History, Strong/Hevy CSV import (lib/csv.js) and strength level cover reliable records.
Rec: None, keep as is.

### PS-Q21. What story represents someone returning after a long break?
**Already implemented | - | -**
Finding: lib/comeback.js LEVELS (7/14/28/63 days, 90%/80%/fresh) plus the setup answer "New or coming back". A returner on a new install gets the starter plan and fitness check instead.
Rec: None, keep as is.

### PS-Q22. What story represents someone training at home with minimal equipment?
**Partially addressed | P2 | M**
Finding: Home routines exist (home-3, bar-floor-3, circuit-20, equipment PRESETS), but bodyweight and hold work can never set a best: e1rm(0, reps) is 0 (lib/data.js:270, :302, :316).
Rec: Add bodyweight and hold bests after the pilot, if home users are in scope. Refs: S-MOT-1, T-46, G-62.

### PS-Q23. What story represents someone whose gym is crowded and exercises are unavailable?
**Partially addressed | P3 | M**
Finding: In-workout swap is today only (lib/tweaks.js); Plan > Edit swap is permanent; Do this again keeps swaps. No per-exercise remembered "my swap".
Rec: Post-v1 "my swap", only after the #305 swap-safety fixes are confirmed. Refs: G-25, T-39.

### PS-Q24. What story represents someone with only 30 minutes and a changing schedule?
**Partially addressed | P3 | M**
Finding: circuit-20, per-day times, "Save as a short session" (workout.saveShort) and skip-to-end exist. There is no "30 min today" before starting.
Rec: Post-pilot only if friends ask, built as one thing with Save as short. Refs: S-COACH-2, S-PERS-3, T-26, G-22.

### PS-Q25. What story represents someone gaining muscle without counting every calorie?
**Already implemented | - | -**
Finding: Meal plan ticks with precomputed kcal, "I ate something else" and Same as yesterday let a gainer eat to plan without counting every item.
Rec: None, keep as is.

### PS-Q26. What story represents someone pursuing fat loss but discouraged by daily weight fluctuations?
**Partially addressed | P1 | XS**
Finding: lib/pace.js Theil-Sen range, the trend label and story.projNote handle fluctuations, but Stats "x kg lighter than on {date}" (insights.js weightVs:258-266) compares two single weigh-ins.
Rec: Label it "scale weight" or use trend values. Refs: T-10, G-60.

### PS-Q27. What story represents a vegetarian user needing practical protein choices?
**Partially addressed | P3 | M**
Finding: 38 egg, dairy or legume meals and a byProtein filter (MealLibrary.jsx), but only 3 vegetarian lunches and 6 dinners, no saved "no meat" preference, and a meat-based base plan.
Rec: Keep vegetarian week deferred ("Could") unless a pilot user needs it; needs a dietitian. Refs: G-53.

### PS-Q28. What story represents someone adapting training and meals during Ramadan?
**Partially addressed | P1 | S**
Finding: lib/ramadan.js moves meal slots, caps the deficit at 15% and sends no fasting reminders. RamadanSettings.jsx shows no health note for gated answers; one training slot (iftar+90) for all; snack2 and dinner sit 15 min apart (ramadan.js:127). The iftar-drift risk is refuted (about 20 min can't put a reminder inside the fast).
Rec: Ship the clinician-worded health note before about 8 Feb; then the meal spacing and coach-approved slots. Refs: S-NUT-4, S-PERS-2, T-17, T-18, G-45, G-46.

### PS-Q29. What story represents someone who does not want weight loss or appearance-focused motivation?
**Confirmed issue | P1 | XS**
Finding: The "Keep my weight" goal and hide_weight remove the Body tab (Stats.jsx weightOn), but photosDue (lib/photos.js:81-88) and lib/homeCard.js:21 never check hide_weight or the weight module. It fires only when photos already exist.
Rec: Skip the photo card and the /photos link when weight is hidden or off. Refs: S-PERS-1, T-03, G-61.

### PS-Q30. What story represents someone sharing a device but needing private records?
**Partially addressed | P3 | M**
Finding: Photo lock (lib/photoLock.js) and widget/lock-screen warnings exist; multi-profile is rejected. Anyone holding the unlocked phone can open everything else and Send backup to themselves.
Rec: Keep the biometric app lock as a post-v1 "Could". Low frequency is a guess.

### PS-Q31. What story represents someone who loses their phone and needs to recover history?
**Partially addressed | P1 | XS**
Finding: Send backup already ships (store/autoBackup.js:96, sendBackup.js) and the reminder counts only off-phone copies. The sent file is plain JSON with health data and nobody is told; photos never move; Google restore and BAK-1 are not phone-tested.
Rec: Add the "not encrypted" line and fix help.lost.a now; run the two-phone restore test. Refs: S-trust-1, T-06, T-14, G-80, G-83.

### PS-Q32. What story represents someone offline for weeks?
**Already implemented | - | -**
Finding: The INTERNET permission is removed (AndroidManifest.xml:188); nothing needs a network and the backup reminder is an in-app card.
Rec: None, keep as is. The offline "sent but still in the outbox" copy is in T-06. Refs: G-84.

### PS-Q33. What story represents someone who denies notifications, photo, or health permissions?
**Partially addressed | P2 | XS**
Finding: Refused notifications get a message and the Check reminders page has Fix buttons (lib/reminderHealth.js); the camera uses a file input with no permission (store/barcode.js); Health Connect is optional. The camera-denied path was never run on a phone.
Rec: Add "deny camera, open Photos and scan" to the phone tests. Refs: T-13, G-100.

### PS-Q34. What story represents a left-handed user or someone with limited dexterity during training?
**Insufficient evidence | P3 | XS**
Finding: Gym mode (lib/gymMode.js), hold-repeat steppers and a HoldButton tap fallback exist. No left-hand or limited-dexterity check was done, and the gym mode "big buttons" claim isn't met (styles.css:943-950).
Rec: One-handed left-thumb phone test at 360 px; no handedness setting without evidence; fix the gym mode wording. Refs: T-13, T-41, G-114.

## End-to-end journeys and lifecycle

### PS-Q35. Can a user reach a safe, usable plan from first launch without unexplained terminology?
**Partially addressed | P2 | XS**
Finding: Setup copy is plain, but every workout card shows "RIR 2" (Workout.jsx meta, en.js workout.rir), explained only in help.rir.a; Stats shows "est. 1RM".
Rec: Show the RIR line once on the first starter exercise; the tap-to-explain sheet comes later. Refs: S-JRN-5, T-12, G-05.

### PS-Q36. What is the intended journey from onboarding to the first completed workout?
**Already implemented | - | -**
Finding: Setup, Done screen, permissions, tour, Home Start, first workout with auto how-to (starter.showHowTo) and the finish screen; covered by e2e `setup` and `workout`.
Rec: None, keep as is.

### PS-Q37. What happens between the first workout and the second visit to encourage momentum?
**Already implemented | - | -**
Finding: finish.next, keptWeekBy, the first-week card (lib/firstWeek.js), the next-session reminder and starter "Session 2 of 6" carry momentum.
Rec: None, keep as is.

### PS-Q38. What does the app do when onboarding is completed but no workout is started?
**Partially addressed | P2 | XS**
Finding: Start card, reminders and a 14-day first-week card exist, but stillTime (lib/comeback.js:115-123) has no setup-day guard, so a 9 pm setup sees "Still time today?", and HabitsInviteCard sits outside the one-card rule (Today.jsx). comeback() is null for someone who never trained.
Rec: Guard stillTime when setup finished after the session time; fold the invite into homeCard. Refs: S-JRN-1, T-08, G-03.

### PS-Q39. What is the journey when a user abandons a workout halfway through?
**Partially addressed | P3 | XS**
Finding: Workouts survive leave and reload (e2e `resume`), Discard confirms, and "Save as a short session" exists. A workout left open from an earlier day is auto-closed (training.js closeStaleWorkouts) and `auto_closed` is never shown.
Rec: Add a one-line History note for auto-closed sessions. Refs: T-44, G-10.

### PS-Q40. What is the journey for repeated missed sessions without guilt-based reminders?
**Partially addressed | P3 | S**
Finding: missedYesterday, stillTime, comeback at 7+ days, a weekly streak with a free skip and neutral reminders exist. Reminders keep firing until 14 days after the last app open (reminders.js DAYS_AHEAD); nothing offers "fewer days?" after repeated misses.
Rec: Owner decides whether reminders stop after N misses (no-streak-push rule applies); research after the pilot.

### PS-Q41. What is the journey for users who train but never log nutrition?
**Partially addressed | P2 | XS**
Finding: Meals can be switched off, but the wrap-up shows "Meal days 0" with Meals off (WrapUp.jsx:77, no moduleOn check). The target check needs 80% of meals ticked (targetCheck.js MEALS_SHARE), so non-tickers never get a calorie adjustment.
Rec: Hide the row now; dietitian decides whether weigh-ins alone can drive the target check. Refs: T-12, G-06, G-51.

### PS-Q42. What is the journey for users who follow meals but never weigh themselves?
**Partially addressed | P3 | XS**
Finding: The weigh step is in the first-week card and the weight card has an empty state. Target check needs 6 weigh-ins, but nothing tells the person that weigh-ins make targets adapt.
Rec: Add "Weigh in weekly so your targets can adjust" to the empty weight card. Refs: T-12, G-07.

### PS-Q43. What is the journey from week one to the first meaningful progress review?
**Partially addressed | P2 | M**
Finding: Review is spread over five places on three pages: wrap-up (week 1), target check (21 d), photos and movers (28 d), check-in (56 d). There is no first-month moment, and no e2e reaches day 21+.
Rec: After the pilot, grow the wrap-up into the weekly review; add time-travel journeys now. Refs: T-25, T-15, G-08, G-101.

### PS-Q44. What should appear when there is insufficient history for a recommendation?
**Already implemented | - | -**
Finding: Progression first-time advice, stats.strEmpty*, movers.empty, a 2-weigh-in trend, MIN_WORN_DAYS and the target check and check-in thresholds all handle thin history.
Rec: None, keep as is.

### PS-Q45. What is the journey when a user changes goals after several months?
**Partially addressed | P3 | M**
Finding: saveProfile ends the old goal and starts a new one (macros.js:84-92), but it is a full form, pickRoutine ignores the goal, and past goals in data.goals are never shown.
Rec: Goal history post-v1; no v1 change.

### PS-Q46. What is the journey when equipment, gym, schedule, or frequency changes?
**Already implemented | - | -**
Finding: Routine days, splitTip (lib/splitFit.js), setWeekday, per-day times, moveSession, home and gym routines and the equipment picker cover changes.
Rec: None, keep as is. The beginner gate missing from Best fit is T-01. Refs: T-01.

### PS-Q47. What is the journey when a user needs a lighter week or temporary pause?
**Partially addressed | P2 | S**
Finding: A recovery week exists (lib/recovery.js), but the pause week (lib/streakPause.js) only protects the streak, opens from Stats only (Stats.jsx:13), and reminders.js never reads it.
Rec: After the RC, let the pause quiet workout reminders and show "Paused" on Home. Refs: S-JRN-3, T-24, G-09.

### PS-Q48. What is the journey when a user returns after 30, 60, or 90 days away?
**Partially addressed | P2 | S**
Finding: Return is handled for training (comeback LEVELS 30 d easy80, 60/90 d fresh; awayScore; streak chip hidden). Nothing re-checks safety answers: screened_on is written (safety.js:88, :231) and never read, so pregnancy, injury and heart gates never expire.
Rec: Add "Anything changed?" on a 28+ day return; clinician sets the cadence. Refs: S-JRN-4, T-21, G-87.

### PS-Q49. What is the journey when a user reaches the original goal?
**Partially addressed | P3 | M**
Finding: lib/maintenance.js handles a reached lose or recomp goal with a reverse diet. A reached gain goal gets only "Set what comes next in Profile" (en.js goal.next.reached); graduation is a "Could".
Rec: Owner decides what a reached gain goal leads to, post-v1. Refs: G-13.

### PS-Q50. What is the journey when a user exports their data and leaves?
**Partially addressed | P2 | XS**
Finding: JSON backup, Send backup, CSVs per kind (lib/csv.js) and Delete everything exist. The wipe sheet offers "Export a backup first", which saves on the phone only (en.js wipe.export).
Rec: Point the wipe sheet at Send backup. Refs: T-06, G-85.

### PS-Q51. Are planning, doing, recording, reflecting, and adjusting connected clearly?
**Partially addressed | P2 | M**
Finding: Plan, do, record and reflect exist. "Adjust" is split across Home, Plan and Profile, and effort ratings and pain notes feed no adjustment.
Rec: Post-pilot, make the wrap-up the one weekly adjust place and give the pain note a next step. Refs: T-25, T-22, G-08, G-21.

## Story craft and acceptance criteria

### PS-Q52. Does every proposed story identify a real user, need, and outcome?
**Partially addressed | P3 | XS**
Finding: PR bodies open with "Requested by Yusuf" or a review ID; a named user, need and outcome appear only in about 6 PRs citing the 6 Nov friend feedback.
Rec: Add a 12-line story template (who, evidence, done when, non-goals). Refs: P-2.

### PS-Q53. Can each story use 'As a..., I want..., so that...' without hiding multiple capabilities?
**Partially addressed | P2 | XS**
Finding: No PR uses story form, and bundles hide several outcomes (#300; #301 mixes a carb cap with "calmer Stats").
Rec: One capability per PR; never bundle safety with polish. Refs: P-2.

### PS-Q54. Does each story define trigger, preconditions, main flow, alternate flows, and failures?
**Partially addressed | P3 | XS**
Finding: The Arise spec lists files, helper, tests and i18n; triggers, alternate flows and failures appear ad hoc. A PR "Phone check" covers the main flow only.
Rec: Add a "Fails how / falls back to" template line. Refs: P-2.

### PS-Q55. Are acceptance criteria observable and testable rather than subjective?
**Partially addressed | P3 | XS**
Finding: CLAUDE.md gates are objective (harness, axe, 44 px, coverage baseline), but feature criteria are often "calmer" or "honest". FEEL-1 (set log under 16 ms at 6x CPU) is the good example.
Rec: "Done when" must name a screen state or a test. Refs: P-2.

### PS-Q56. Does each story define behavior for no data, partial data, invalid data, and old data?
**Partially addressed | P3 | XS**
Finding: Data-level handling is strong (migrate fixtures, #310 import limits, "missing key = old behaviour"), but stories don't have to state empty, partial and old-data behaviour.
Rec: Add one template line for empty, partial and old data. Refs: P-2.

### PS-Q57. Does each story state offline behavior and local persistence failure handling?
**Already implemented | - | -**
Finding: INTERNET permission removed (#285), atomic writes, and an unreadable file is kept, not wiped (#309, useDataUnreadable.test.js).
Rec: None, keep as is. Add one "changes stored data? y/n" template line. Refs: P-2.

### PS-Q58. Does each story define accessibility and localization expectations?
**Partially addressed | P3 | XS**
Finding: Every STATES entry gets axe, RTL and 44 px checks and an i18n lint runs, yet hard-coded English remains (Meals.jsx:231-232, History strings found in Arise). Arabic is deferred.
Rec: Keep the CLAUDE.md rule; move the Meals strings through t(). Refs: T-11, G-110.

### PS-Q59. Does each story define data ownership, retention, editability, and deletion?
**Partially addressed | P3 | XS**
Finding: Data stays on the phone, Delete everything exists, and undo arrived on 10 Dec (#308). Stories don't state edit, undo or delete.
Rec: Template line "can the person edit, undo or delete it?". Refs: P-2.

### PS-Q60. Does each story identify affected screens, domain rules, and data models?
**Partially addressed | P3 | XS**
Finding: PRs list files and skills hold domain rules; data-model impact shows only when the schema bumps.
Rec: Template line naming screens, rules and data touched. Refs: P-2.

### PS-Q61. Are stories split by user value rather than technical layers that hide incomplete journeys?
**Partially addressed | P2 | XS**
Finding: PRs are vertical (helper, screen, test), but review rounds split by discipline, so journeys broke at seams (RT-4/5/7 swap paths bypassed limits, fixed #305; C-1 found later).
Rec: Sequence work by journey, not by reviewer discipline. Refs: T-01, G-20.

### PS-Q62. Can a story be demonstrated independently to a pilot user?
**Partially addressed | P3 | XS**
Finding: 102 PRs have a "Phone check" demo for Yusuf; chores (#286, #303) have nothing to demo; lib/flags.js holds only 2 entries.
Rec: Label chores as chores and skip the user demo for them.

### PS-Q63. Is each story small enough to estimate, review, test, and release?
**Confirmed issue | P2 | XS**
Finding: PRs are small and CI takes about 2 min, but 12-14 merges in 3-4 h (3 and 10 Dec) outrun phone checks; DEVICE_MATRIX has 0 of 6 checks recorded.
Rec: At most 3 app PRs merged per day, each phone-checked; RC on 20 Dec then P0/P1 only. Refs: P-6, T-13, G-100.

### PS-Q64. Does each story state explicit non-goals to prevent agent scope creep?
**Confirmed issue | P2 | XS**
Finding: 0 PR bodies state non-goals ("Non-goal" in 0, "Acceptance" in 2); scope creep shows in #300 and #301.
Rec: Make non-goals a required template line. Refs: P-2.

### PS-Q65. Are dependencies visible, especially around safety and data integrity?
**Partially addressed | P2 | XS**
Finding: Data dependencies are explicit (V3, schema bumps), but safety ones were not: build-a-session, catalogue swaps and Intervals bypassed limits (fixed #305), and three routine pickers skip beginner_only (C-1).
Rec: Template line "touches a safety gate? which test proves it". Refs: P-2, T-01, G-20.

### PS-Q66. Can success be measured without hidden telemetry?
**Partially addressed | P2 | S**
Finding: No telemetry by rule. Voluntary channels exist: bug report (lib/errors.js), "Send my week" with "How did it feel?", About data-check counts (PROOF-1). No story says what to look at.
Rec: A pilot sheet with observed tasks, Sunday texts and an exit interview; Help invites a note. Refs: S-PM-1, T-16, T-12.

### PS-Q67. Are we prioritizing harm, frequency, reach, and confidence rather than developer excitement?
**Confirmed issue | P2 | XS**
Finding: In week 49, Arise scores, ranks and hold-to-commit merged while RT listed 5 P1 safety items, fixed 3 days later (#305, #306).
Rec: Open P0/P1 safety items block feature merges. Refs: P-6.

### PS-Q68. Which stories are technical chores disguised as user stories?
**Potential improvement | P3 | XS**
Finding: Chores dressed as stories: V3 set fields (no UI), JSDoc/tsc (#116), CI speed (#225), harness baselines (#68), radius tokens (#278), Capacitor 9 (#303), synthetic fixtures (#286), flags (E1-S5).
Rec: Keep them, labelled "chore", with no user story.

## Training and coaching opportunities

### PS-Q69. Does the user understand why their training split fits their goal, experience, schedule, and equipment?
**Partially addressed | P3 | S**
Finding: Routines.jsx shows a "Best fit" chip, split.newNote and an `about` line per routine; nothing says why it fits (days, place, level), and the goal is not used.
Rec: Post-pilot, add one "Fits: 3 days, gym, new to training" line on the best-fit card. Refs: S-COACH-3, T-27, G-23.

### PS-Q70. Can users compare templates by time, frequency, training style, and demands?
**Partially addressed | P2 | XS**
Finding: 20 routines in one flat list (content/routines.py:662-666) with days, place, level and about, but no minutes; starter_plan.json:3 and routines.py:207 are both "Full body, 3 days".
Rec: Rename one now with a unique-name test; minutes and grouping after the pilot. Refs: S-COACH-3, T-12, T-27, G-23.

### PS-Q71. Could a weekly plan preview explain each training day's purpose before commitment?
**Already implemented | - | -**
Finding: Each routine card expands to weekdays, each day's focus and an exercise count (Routines.jsx).
Rec: None, keep as is. Minutes per day go with T-27. Refs: T-27.

### PS-Q72. Should users choose a preferred session duration and see realistic options?
**Partially addressed | P3 | S**
Finding: Settings target length (training.js target_min) shows live in the Workout HeadLine; calendar.js sessionMinutes exists but routine cards don't use it.
Rec: Show "about N min" on cards; no duration picker. Refs: S-COACH-3, T-27, G-23.

### PS-Q73. How should Tafra help when a user has less time than planned?
**Potential improvement | P3 | M**
Finding: Only per-exercise skip (lib/tweaks.js) and "Save as a short session" exist; there is no "30 min today" path. Coach wanted v1, personas post-pilot; cross-review chose post-pilot.
Rec: One "Short on time" merged with Save as short, through safeDay, only if pilot friends ask. Refs: S-COACH-2, S-PERS-3, T-26, G-22.

### PS-Q74. Could substitutions preserve the intent of a workout when equipment is unavailable?
**Partially addressed | P3 | S**
Finding: lib/equipment.js buildSession and lib/similar.js substitute moves; RT-4/5/7 safety holes are reported fixed in #305 but not confirmed by every panel. lib/similar.js swapPicks still offers risky lookalikes (guillotine bench) to people with no limits.
Rec: Confirm #305 covers RT-4/5/7 before "my swap" or short-on-time; add a never-recommend list later. Refs: T-39, G-25.

### PS-Q75. Should users remember exercises they dislike, cannot access, or find uncomfortable?
**Partially addressed | P3 | M**
Finding: Per-exercise notes (tweaks.js exerciseNote) and Plan > Edit swap exist; no "never offer this move" memory.
Rec: Post-v1 "my swap", after swap safety is confirmed. Refs: G-25.

### PS-Q76. How should temporary unavailability differ from a permanent exercise preference?
**Partially addressed | P3 | S**
Finding: A workout swap is today only (tweaks.swaps) and Plan > Edit is permanent, with no bridge between them.
Rec: Add "Keep this swap in my plan" to the swap sheet when "my swap" is built, post-v1.

### PS-Q77. Could session rotation support users who train whenever life allows?
**Partially addressed | P3 | M**
Finding: The schedule is weekday-bound (schedule.js sessionKeyOn); missedYesterday, skipMissed, moveSession and lib/doAgain.js cover missed days.
Rec: After the pilot, first mark "not done this week" on Start; rotation only with evidence. Refs: S-JRN-6, G-28.

### PS-Q78. What minimum custom-plan editing is useful without becoming an unvetted generator?
**Already implemented | - | -**
Finding: lib/myRoutine.js, lib/planEdit.js (reset to original) and lib/savedRoutines.js give custom editing without a generator.
Rec: None, keep as is. Reject anything that auto-fills a day.

### PS-Q79. Could users create a personal exercise shortlist for their gym or home setup?
**Not applicable | - | -**
Finding: Equipment kinds and presets (lib/equipment.js PRESETS) act as the shortlist today; a per-gym list would duplicate kinds plus a later "my swap".
Rec: Reject a separate shortlist.

### PS-Q80. Would a warm-up builder solve a real need without bloating sessions?
**Already implemented | - | -**
Finding: Routines carry a warm-up block (routines.py GYM/HOME_WARM_UP) and a warm-up set ramp (lib/warmup.js, lib/plates.js).
Rec: None, keep as is. Reject a warm-up builder.

### PS-Q81. Could post-workout feedback capture difficulty, pain, energy, and enjoyment concisely?
**Partially addressed | P2 | S**
Finding: The finish sheet has effort Easy/OK/Hard/All out and "Anything hurt?" free text (Workout.jsx:827). The pain note only lowers a score (bodyScores.js:334) and never returns at the next session.
Rec: After the RC, the finish screen offers "Set a limit" and the next run shows the note once; physio wording; no energy or enjoyment fields. Refs: S-COACH-1, S-JRN-2, T-22, G-21.

### PS-Q82. How should feedback influence suggestions without unsafe automatic changes?
**Partially addressed | P2 | S**
Finding: A per-set "All out" holds the weight (progression.js allOut); session effort only feeds the Recovery score; pain changes nothing.
Rec: Show feedback back to the person; never change loads automatically. Refs: S-COACH-1, T-22, G-21.

### PS-Q83. Would progression explanations help users know when to add reps, load, or hold steady?
**Already implemented | - | -**
Finding: lib/progression.js shows a reason line under the weight (add, same, drop 10%, harder version, hold). The bodyweight "+2.5 kg" case is covered by RT fix 7.
Rec: None, keep as is.

### PS-Q84. Could a plateau review distinguish poor adherence, recovery, logging gaps, and true plateau?
**Potential improvement | P3 | S**
Finding: lib/movers.js shows up, held or down with no context on why a lift held.
Rec: Post-v1, show sessions done vs planned and recovery weeks next to a held lift; plain facts, no diagnosis, no load change. Refs: S-COACH-4.

### PS-Q85. Should users compare training blocks and understand what changed?
**Potential improvement | P3 | M**
Finding: Workouts carry block_id, but nothing compares one block with another.
Rec: Post-v1; low value before people have run 2+ blocks.

## Nutrition and food behavior

### PS-Q86. Does nutrition help users decide what to eat next or merely display targets and menus?
**Partially addressed | P3 | S**
Finding: Meals is one list with a 44 px tick, the widget shows the next meal (widget.js mealWhat), and swaps come with a reason (mealLibrary.js recommend). No "what's left today" nudge.
Rec: Post-v1 copy only, if the pilot shows it's wanted.

### PS-Q87. Can users understand calorie and macro targets and how meals relate to them?
**Partially addressed | P1 | XS**
Finding: The top card shows kcal and protein bars and links to Profile "How". With an empty profile it shows "/ 1970 kcal", the plan default, as "your" target (Meals.jsx meals.ofKcal); targets are not called an estimate (Profile.jsx:104-126).
Rec: Hide the target until the profile can produce one; add "a starting estimate" copy. Refs: T-04, T-10, G-41, G-50.

### PS-Q88. Should users build a day from interchangeable meal slots rather than a rigid menu?
**Already implemented | - | -**
Finding: Each slot swaps to any library meal that suits it (mealLibrary.js suits, kindsFor, Ramadan kinds) and portions refit (fitOption).
Rec: None, keep as is.

### PS-Q89. Could meal swaps explain comparability in calories, protein, cost, or preparation time?
**Partially addressed | P3 | S**
Finding: Swap rows show fitted kcal, protein and minutes (MealRow.jsx:31), but not the difference from the current meal; no cost.
Rec: After the pilot, show "+120 kcal, -8 g protein vs your meal", kcal hidden when Hide calories is on. Refs: S-NUT-3, T-31, G-49.

### PS-Q90. How should users record meals eaten outside the planned structure?
**Partially addressed | P1 | XS**
Finding: "I ate something else" (myFoods.logCustomMeal), Add food (foodExtras.addExtra), Same as yesterday and saved foods exist. OtherFoodSheet.jsx never calls kcalHidden, so kcal shows on the stepper (:100), barcode match (:75) and saved foods (:88) with Hide calories on. Blank carbs and fat count as 0.
Rec: Hide kcal in the sheet now; logging edge fixes later. Refs: T-02, G-40, T-33, G-52.

### PS-Q91. Could a quick 'ate something different' flow avoid full calorie-counting friction?
**Partially addressed | P2 | M**
Finding: The sheet uses kcal and protein steppers with defaults 400/20 (replace) and 150/10 (add) that pass cleanFood (myFoods.js:21) unless protein goes above about 105 g, so typing calories is not required. There is still no number-free "roughly this much" path.
Rec: Hide kcal now (T-02); the "smaller / same / bigger" size picker is a new estimating feature for after the pilot, factors set by a dietitian. Refs: S-NUT-1, T-02, T-30, G-47.

### PS-Q92. Would household measures improve usability alongside gram quantities?
**Potential improvement | P3 | M**
Finding: Recipes and the list use g, tbsp, pieces and slices (shopping.js parseShoppingUnit); rice, oats and lentils are dry grams; counted items can read "3.5 pc" (RT Q115).
Rec: Post-v1 "about 1/3 cup" hints from a dietitian-signed gram-to-measure table.

### PS-Q93. Could meal plans adapt to cooking time, kitchen access, and meal-prep habits?
**Partially addressed | P3 | S**
Finding: Meals carry minutes and tags (quick, no-cook, one-pan, air-fryer, batch) with library filters (MealLibrary.jsx toggleTag); no standing preference, so swaps are per day.
Rec: Post-v1, a remembered library filter; no generator.

### PS-Q94. Should users cook in batches and track remaining portions?
**Partially addressed | P3 | M**
Finding: "Cook twice" doubles lunch or dinner for one leftover day and the list buys once (lib/leftovers.js COOK_SLOTS); 24 meals are tagged batch. No 3-4 day batch or fridge limit.
Rec: Post-v1 batch cook for 2-4 days with a dietitian-set fridge limit. Refs: S-NUT-5.

### PS-Q95. Could weekly meal prep generate a consolidated shopping list with grouped quantities?
**Already implemented | - | -**
Finding: A 7-day list built from what Meals shows (swaps, fitted portions, cook twice), merged by ingredient, grouped, pantry staples "At home", shared as text (Shopping.jsx, lib/shopping.js, lib/pantry.js).
Rec: None, keep as is. Fractional pieces are tracked under RT Q115.

### PS-Q96. How should ingredient substitutions work when foods are unavailable or expensive?
**Partially addressed | P3 | S**
Finding: Only whole-meal swaps; ingredients.py notes a few stand-ins (labneh to Greek yogurt, baladi to wholewheat pita).
Rec: Post-v1 content "or use" line for 1-2 key items per meal, macro-checked by a dietitian; reject an ingredient-swap engine.

### PS-Q97. Could budget-aware meal options help without live price data?
**Partially addressed | P3 | S**
Finding: 22 meals carry a filterable "budget" tag; there is no price data.
Rec: Post-v1 "budget" sort in recommend(); reject live prices.

### PS-Q98. How should common Egyptian foods and portion conventions be represented accurately?
**Partially addressed | P3 | M**
Finding: 20 meals are tagged egyptian with USDA-based numbers; baladi bread is approximated (ingredients.py:11). content/food_items.py holds typed composite rows (koshari, hawawshi, fattah) that break the "numbers from ingredients" rule and aren't offered; eating_out_guide.py is exported (export_content.py:126) but no screen reads it.
Rec: Owner decides if a short curated list counts as a "food database"; surface or delete the eating-out tips. Refs: S-NUT-2, T-32, G-48.

### PS-Q99. Would Arabic names, English names, and transliterations need shared food identities?
**Partially addressed | P3 | S**
Finding: Foods and meals use stable English keys with common transliterations ("Ful medames"); no aliases (foul, taameya, molokheya) and no Arabic yet.
Rec: Add search aliases with RT fix 13; key Arabic names to the same ids after the pilot. Refs: G-115.

### PS-Q100. Could household meal planning coexist with separate personal goals and records?
**Not applicable | - | -**
Finding: Multi-profile is rejected. Recipes yield 1 serving, so family cooking needs mental maths.
Rec: Keep separate records out of scope; an optional post-v1 "servings x2-4" on the recipe and list only.

### PS-Q101. How should nutrition work for users who do not want calorie tracking?
**Partially addressed | P1 | XS**
Finding: Hide calories (safety.hide_kcal) shows food and protein only on most surfaces, and the Meals module can be switched off (data.js MODULES). OtherFoodSheet still shows kcal.
Rec: Fix the sheet now; a clinician decides on a numbers-free mode and whether hidden-kcal users see protein. Refs: T-02, G-40, G-68.

### PS-Q102. Could protein-first guidance help without implying protein is the only priority?
**Partially addressed | P1 | M**
Finding: Protein is the second bar, but it never shows "over" (fillTone overAt: Infinity), and scaling up grows protein foods to 2-2.6x need (portions.js:12-14, :170). Fibre is computed per meal but never shown.
Rec: Protein-first scaling with a dietitian rule; show fibre in the muted carbs/fat line. Refs: T-20, G-43.

## Progress, feedback, and motivation

### PS-Q103. What counts as progress when weight is unchanged but strength or consistency improves?
**Partially addressed | P2 | M**
Finding: overview.js keptWhileCutting, movers, the WeeksChart and body scores show non-weight progress. Bodyweight and hold work never sets a best (lib/data.js:270, :302, :316), so home users never see "new best".
Rec: After the pilot, count more reps or a longer hold as a best (touches records, pr1/pr25, finish chips). Refs: S-MOT-1, T-46, G-62.

### PS-Q104. Could a weekly reflection summarize actions, changes, and one practical next step?
**Partially addressed | P3 | S**
Finding: The Sunday wrap-up (weekStats.js, WrapUp.jsx) shows effort; "How did it feel?" goes only into the share text and no next step is kept.
Rec: Don't add a stored free-text plan (S-MOT-5 cut); let the wrap-up carry one adjust offer after the pilot. Refs: T-25, G-08.

### PS-Q105. How can trends be distinguished from fluctuations without false certainty?
**Partially addressed | P1 | XS**
Finding: pace.js paceRange (median slope, middle-half range), arrivalWindow tooEarly and trend-based milestones are sound, but insights.js weightVs (:258-266) compares two single weigh-ins.
Rec: Label it "scale weight" or use trend values. Refs: T-10, G-60.

### PS-Q106. Should users choose which outcomes matter in their progress review?
**Partially addressed | P2 | S**
Finding: Modules (weight, quests, watch), hide_weight and hide_kcal let people hide areas; scores and rank letters can't be hidden.
Rec: No per-metric picker; owner decides whether the Quests switch also hides ranks and score lines. Refs: S-MOT-3, G-63, T-45.

### PS-Q107. Could milestones celebrate skills rather than weight or appearance?
**Partially addressed | P3 | M**
Finding: achievements.js rewards workout counts, PRs, bodyweight-multiple lifts and "Head to toe", with no weight-only badge; home users get no skill moments.
Rec: Fold skill moments into the bodyweight-best work after the pilot. Refs: S-MOT-1, T-46, G-62.

### PS-Q108. How should the app celebrate returning after a break without treating the break as failure?
**Partially addressed | P3 | XS**
Finding: comeback.js levels, a lighter first session, a hidden streak chip and "Pick up where you left off" treat a break kindly. back.eased opens with the loss ("Strength is 52 now, 58 before the break").
Rec: Reword back.eased to say "held" or days away. Refs: T-45.

### PS-Q109. Could consistency scoring be more useful than streaks, and how avoid punishing rest?
**Partially addressed | P3 | XS**
Finding: The streak is weekly with need = planned-1, recovery and Ramadan weeks count, and 4 pauses a year (streakPause.js). The quest three_sessions_week (quests.js:82) asks 3+ sessions whatever the plan; quests are off for new installs.
Rec: Cut that quest or tie it to the plan. Refs: G-65, T-45.

### PS-Q110. Would a personal-best timeline surface progress buried in workout history?
**Partially addressed | P3 | XS**
Finding: Strength "All records (n)" is sorted A-Z; ExerciseDetail has a Records card and a 30-day "New PRs" tile.
Rec: Sort records newest first; no new timeline screen. Refs: G-67, T-45.

### PS-Q111. Could a progress story combine training, nutrition, and measurements without implying causation?
**Confirmed issue | P1 | XS**
Finding: ov.keptNote (en.js:1626) says the loss is "mostly fat" and goal.next.holding (en.js:672) says "it will move": causal claims the app can't back.
Rec: "a good sign you are keeping muscle" and "Weight often holds for a week or two; if it holds three weeks, Tafra will offer a small change". Refs: T-10, G-60.

### PS-Q112. How should the app say when data is too sparse for a conclusion?
**Already implemented | - | -**
Finding: pace need/water/tooEarly, scores.notEnough with the one thing to log, movers.empty, wrap hasWeek and MIN_WORN_DAYS all say when data is too thin.
Rec: None, keep as is.

### PS-Q113. Could users annotate charts with travel, illness, life events, or program changes?
**Potential improvement | P3 | M**
Finding: No free notes on charts (BodyLog has no note), but pauses, recovery weeks, Ramadan mode and plan changes already exist as data.
Rec: Post-v1 chart marks from existing data only, legend text not colour alone; no free text. Refs: S-MOT-6.

### PS-Q114. Should users hide metrics that create anxiety or are irrelevant?
**Needs product decision | P2 | S**
Finding: Modules and safety hides work and Fanfare goes quiet with Quests off, but rank letters (BodyScores.jsx) and the finish-card score line (History.jsx:61) still show. The strategist and motivation panels disagree on where ranks belong.
Rec: Owner decides; motivation proposes the Quests switch also hides ranks and score lines. Refs: S-MOT-3, G-63, T-45.

### PS-Q115. How can Tafra motivate without shame, streak threats, or manipulative urgency?
**Partially addressed | P3 | XS**
Finding: rewards.js has no randomness or escalation, there is no streak push, and Quests are off for new installs. Rank "E" may read as a failing grade (guess), and tier names "Iron Will" and "Transformation Elite" (content/milestones.py) are body-transformation talk.
Rec: Rename the tiers; a clinician decides motivation defaults for eating-disorder answers. Refs: S-MOT-4, G-66, G-68, T-45.

### PS-Q116. Could a monthly review help users continue, adjust, pause, or change goals?
**Partially addressed | P3 | S**
Finding: checkIn.js offers a better plan every 8 weeks; goal change lives in Profile; the check-in never asks about the goal or a pause.
Rec: Post-v1, add one "Goal: keep / change / maintain" step to the existing check-in; no separate monthly review.

### PS-Q117. Would maintenance graduation make long-term success feel valid?
**Partially addressed | P3 | M**
Finding: GoalReachedCard and maintenance.js reverse steps exist for lose and recomp; graduation is a PRODUCT "Could, after v1".
Rec: Keep post-v1. Refs: G-13.

### PS-Q118. Could users create private milestones and reminders?
**Not applicable | - | -**
Finding: No custom milestones exist; the goal range, reminders, habits and challenges already cover private targets.
Rec: Reject for v1; it adds another list to keep.

### PS-Q119. How should the app respond when progress is slower than expected?
**Partially addressed | P1 | XS**
Finding: targetCheck.js waits for 3 flat weeks, asks each time, skips Ramadan, under-18, limits and hidden kcal, and says "adjust" not "stalled". Only goal.next.holding promises an outcome.
Rec: Fix the holding copy to match targetCheck. Refs: T-10, G-60.

## Personalization, accessibility, and culture

### PS-Q120. What personalization can be driven by explicit preferences without inferring sensitive traits?
**Already implemented | - | -**
Finding: All personalisation comes from explicit answers (goal, place, days, experience, job, times, equipment, modules, injury areas); nothing is inferred and there is no telemetry.
Rec: None, keep as is.

### PS-Q121. Can beginner, intermediate, and advanced experiences adapt without overgeneralizing ability?
**Partially addressed | P1 | S**
Finding: Two experience levels, the fitness check and levels.note adapt the experience, but beginner_only is honoured only in fitnessLevel.js:111, :139. setup.js:147 pickRoutine, splitFit.js:48-51 bestFit and checkIn.js:33-39 betterRoutine can give or offer intermediate plans to pregnancy, heart, injury or under-18 users.
Rec: Pass the beginner-only gate into pickRoutine at all 3 call sites with one test each; don't force-move existing users. Refs: T-01, G-20.

### PS-Q122. Could users choose coaching tone without changing safety rules?
**Not applicable | - | -**
Finding: There is no tone setting; it would double copy while Arabic is deferred, and safety copy must stay one voice.
Rec: Reject for v1.

### PS-Q123. Should environments include commercial gym, home gym, outdoors, and travel?
**Already implemented | - | -**
Finding: Gym and home routines, outdoor ones (walk-to-run, runner, padel, football) and a "Bodyweight only" preset for travel exist.
Rec: None, keep as is.

### PS-Q124. How can users configure actual equipment, including adjustable or shared equipment?
**Partially addressed | P3 | M**
Finding: Equipment KINDS are coarse; owned bars and plates (lib/plates.js) and 2.5 kg dumbbell pairs are supported; no max dumbbell weight for home sets.
Rec: Watch the pilot; no per-dumbbell inventory.

### PS-Q125. Could session suggestions account for time without calendar access?
**Already implemented | - | -**
Finding: Per-weekday session times, "time varies" and session size on Home work without calendar access.
Rec: None, keep as is.

### PS-Q126. How should shift workers with variable sleep and training times be supported?
**Insufficient evidence | P3 | M**
Finding: session_varies, per-day times and reminder re-planning on resume (#315) help shift workers, but the day flips at midnight, so a 1 AM session lands on "tomorrow".
Rec: Ask in the pilot; a "my day ends at" setting is post-v1.

### PS-Q127. Could a low-energy alternative session help without claiming to diagnose readiness?
**Partially addressed | P3 | M**
Finding: comeback gives lighter loads and a recovery session is being built in another thread; there is no self-chosen "lighter today".
Rec: Research after the recovery work lands; user-chosen only, no readiness score. Refs: S-PERS-4, G-29.

### PS-Q128. How can users record movement constraints without implying injury treatment?
**Already implemented | - | -**
Finding: The injury map and chips, "Exercises swapped for" copy and the safety filter record limits without treatment claims; RT-4/5/7 holes are reported fixed in #305.
Rec: None, keep as is. Confirm #305 before building "my swap". Refs: G-25.

### PS-Q129. Can users hide body images, body-fat estimates, and appearance-focused content globally?
**Partially addressed | P1 | XS**
Finding: hide_weight removes the Body tab (photos, measurements, weigh-ins), but the Home photo nudge (homeCard.js photosDue) ignores it.
Rec: Stop the photo nudge and /photos link when weight is hidden or off. Refs: S-PERS-1, T-03, G-61.

### PS-Q130. Does Arabic localization use culturally appropriate language rather than literal translation?
**Needs product decision | P2 | L**
Finding: Arabic is deferred to after the pilot; Egyptian colloquial vs Modern Standard is not decided.
Rec: Owner picks the register and a native reviewer checks before any text is written. Refs: G-115.

### PS-Q131. Are RTL layouts correct for mixed Arabic-English names, numbers, units, and charts?
**Partially addressed | P3 | M**
Finding: The harness runs RTL at 360/390/412 and there are 10 `<bdi>` uses (BodyScores, History); user-typed Latin names inside Arabic lines are not isolated and can't be tested until Arabic exists.
Rec: Handle with the Arabic work. Refs: G-115.

### PS-Q132. Could meal suggestions account for shared family meals and local patterns?
**Insufficient evidence | P3 | -**
Finding: The plan assumes you cook your own; eating_out_guide.py covers restaurants only and isn't shown. The 6 Nov friend wanted less regional food, a conflicting signal.
Rec: Ask in the pilot how often dinner is a family pot before building anything.

### PS-Q133. How should Ramadan support differ by training time and fasting context?
**Partially addressed | P1 | S**
Finding: Only an after-iftar slot exists (ramadan.js TRAIN_AFTER_IFTAR, iftar+90) with one fixed iftar time (default 17:45). Drift can't put a reminder inside the fast. No health note on switch-on; snack2 and dinner are 15 min apart.
Rec: Health note first (clinician wording), then meal spacing and coach-approved slots, before about 8 Feb. Refs: S-PERS-2, S-NUT-4, T-17, T-18, G-45, G-46.

### PS-Q134. Could travel mode handle temporary equipment and timezone changes?
**Partially addressed | P3 | XS**
Finding: Pause week, the "Bodyweight only" preset and reminder re-planning after a flight (#315) exist, but the person must know two hidden settings.
Rec: One Help answer "Travelling?" pointing to both. Refs: T-44, G-12.

### PS-Q135. Are accessibility needs treated as core product requirements?
**Partially addressed | P2 | M**
Finding: CI checks axe, 44 px taps, RTL and reduced motion on every harness state, but TalkBack was never run on a phone and the shade timer buttons have no labels (notif_timer_big.xml).
Rec: TalkBack in the phone tests; label the timer buttons. Refs: T-13, T-40, G-112.

### PS-Q136. Could reduced motion, high contrast, and large text preserve all key tasks?
**Partially addressed | P3 | S**
Finding: Reduce motion, text size 100/115/130 and a palette contrast test (themeContrast.test.js) exist; text stops at 130% (theme.js:48-57, AppActivity.java:101 setTextZoom(100)); no high-contrast theme.
Rec: Check Mono calm as the high-contrast answer; a 160% step only if the owner approves. Refs: T-42, G-113.

## Offline ownership and trust

### PS-Q137. Can every core story work without an account, server, or network?
**Already implemented | - | -**
Finding: AndroidManifest.xml:188 removes INTERNET; barcode uses on-device BarcodeDetector (store/barcode.js); Health Connect is local IPC.
Rec: None, keep as is.

### PS-Q138. Which current stories depend on connectivity, and is that disclosed?
**Partially addressed | P3 | XS**
Finding: Only "Check for updates" and share targets need a network and privacy.internet.line says so. Sending a backup to Gmail while offline counts as "sent" (sendBackup.js shareOutcome) while it sits in the outbox.
Rec: Add "Check it arrived before you rely on it" to send.done. Refs: T-06, G-84.

### PS-Q139. Could a demo use sample data without mixing it with real records?
**Not applicable | - | -**
Finding: No demo or sample mode; fixtures stay in lib/fixtures (dev only). Mixing demo and real records is a data-loss risk.
Rec: Reject; use the dev fixtures for screenshots.

### PS-Q140. How can users move data to a new Android phone while remaining offline-first?
**Partially addressed | P2 | XS**
Finding: help.newPhone.a, Setup "Restore a backup" (Setup.jsx:96) and Android device-transfer rules (data_extraction_rules.xml) exist. Progress photos never move and the help doesn't say so; restore is not phone-tested.
Rec: Add "Progress photos stay on the old phone" now; run the two-phone restore test. Refs: T-06, T-14, G-83.

### PS-Q141. Could encrypted export/import become a first-class journey?
**Partially addressed | P2 | M**
Finding: lib/backupCrypto.js is tested and import opens .enc files, but release users can't create one: keys come only from setRecoveryPassphrase, which is behind flags.js auto_backup release:false (autoBackup.js:171).
Rec: Disclose "not encrypted" now; passphrase on Send backup after the BAK-1 phone test, owner picks the default. Refs: S-trust-1, T-06, T-23, G-80.

### PS-Q142. Should users choose backup location, frequency, and media inclusion?
**Partially addressed | P3 | -**
Finding: Location is the share-sheet target, frequency is a fixed reminder (durable.js backupDue: 14 days, 7 with no screen lock), photos are never included; a folder picker and schedule exist but are flagged off.
Rec: No new settings until the automatic-backup phone test passes.

### PS-Q143. How can the app explain exactly what is stored locally and backed up?
**Partially addressed | P2 | XS**
Finding: PrivacyPage.jsx and privacy.js PRIVACY_KEYS list 10 rows with live on/off, but leave out the Google-account backup, list "Automatic backup: Off" for a hidden feature, and don't say sent backups are plain.
Rec: Add the Google backup row, hide the auto row when off, add the plain-file line. Refs: S-trust-2, T-07, T-06, G-81.

### PS-Q144. Could a data ownership center expose inspect, export, correction, and deletion controls?
**Already implemented | - | -**
Finding: Inspect (Privacy page, counts), export (backup, CSV per kind), correct (History and weigh-in edit with undo, #308) and delete (per item, Delete everything) are two taps apart.
Rec: None, keep as is. Don't build an ownership center.

### PS-Q145. How should Tafra warn that uninstalling may erase unbacked-up data?
**Already implemented | - | -**
Finding: set.privacyLine, update.safe, install.step.update, about.notInstalled and recover.note warn about losing data; the reminder counts only off-phone copies. Android has no uninstall hook.
Rec: None, keep as is.

### PS-Q146. Could optional app lock protect records without making recovery impossible?
**Partially addressed | P3 | M**
Finding: Photo lock uses the phone's own lock, on by default; a forgotten lock never deletes anything (lib/photoLock.js, keepPhotoLock on import). No whole-app lock.
Rec: Keep the biometric app lock as a post-v1 "Could".

### PS-Q147. How could two users share a challenge without accounts or central servers?
**Potential improvement | P3 | L**
Finding: No shared challenge exists; co-op challenge is "Could, after v1" and a share code is deferred.
Rec: Keep deferred; nothing with codes or a server before pilot evidence.

### PS-Q148. Would manual file sharing of workouts or challenges be understandable?
**Partially addressed | P3 | XS**
Finding: Week plan as text, HTML and .ics (Plan.jsx:174-201, lib/planShare.js) and the wrap-up text and picture are understandable. "Share a copy" JSON (Settings.jsx:300, dataFile.js toShareCopy) can't be read or restored.
Rec: Cut "Share a copy"; CSV and the wrap-up cover sharing. Refs: T-43, G-86.

### PS-Q149. Could coach handoff share selected history while retaining user control?
**Potential improvement | P3 | M**
Finding: CSV per kind, the plan print and the wrap-up text exist; there is no readable "last N weeks" summary for a coach or physio.
Rec: Post-v1 4-12 week report via the share sheet, weight, measurements and pain off by default. Refs: S-STR-4, S-trust-4.

### PS-Q150. How can exports avoid exposing unrelated data or progress photos?
**Partially addressed | P1 | XS**
Finding: Photos are in no backup (dataFile.js PHOTO_FILE); the share copy drops SHARE_OMITS and pain_note; the wrap-up picture shows effort only. The full backup is all-or-nothing, plain, and includes safety gates and pain notes.
Rec: Disclose the plain file now; owner decides on gate wording vs plain exports. Refs: T-06, G-80, G-88.

### PS-Q151. Should users create printable progress summaries with privacy controls?
**Potential improvement | P3 | M**
Finding: weekHtml prints the plan, not progress.
Rec: Same post-v1 report as PS-Q149, with privacy ticks per field. Refs: S-STR-4, S-trust-4.

### PS-Q152. How can Health Connect imports remain optional and clearly distinguished?
**Partially addressed | P3 | S**
Finding: Health Connect is optional, off by default, with on/off messages that say what is shared (Settings.jsx:111-159). Imported weigh-ins are marked only by notes 'From Health Connect' (health.js:84), which an edit can erase.
Rec: Post-v1 `source` field with an upgrade path. Refs: T-35, G-89.

## New opportunities and experiments

### PS-Q153. Could a next-best-action card reduce decision fatigue?
**Partially addressed | P2 | XS**
Finding: Home already picks one card (homeCard.js: clearance, back, goal, target, first, wrap-up, recovery, photos) plus one thin line (interrupts.js). The habits invite, recovery pill, still/missed rows and challenge line sit outside that order.
Rec: Fold those into homeCard; reject a new next-best-action card. Refs: T-08, G-03.

### PS-Q154. Would a weekly review be more valuable than another dashboard?
**Partially addressed | P2 | M**
Finding: The Sunday wrap-up is already the weekly review (effort only, share or send). Whether wraps are opened is unknown.
Rec: After the pilot, let it carry one adjust offer (target check, recovery week, check-in) under the same gates; no new dashboard. Refs: T-25, G-08.

### PS-Q155. Could session-count rotation become a signature feature for unpredictable schedules?
**Potential improvement | P3 | M**
Finding: The schedule is weekday-bound (schedule.js sessionKeyOn) and the Start picker has no "not done this week" mark; rotation is a PRODUCT "Could". That schedules are unpredictable is a guess.
Rec: After the pilot, mark undone sessions on Start first; rotation only with evidence. Refs: S-JRN-6, G-28.

### PS-Q156. Would a workout fundamentals path help beginners learn progressively?
**Partially addressed | P3 | S**
Finding: The starter fortnight (lib/starter.js, 6 sessions, auto how-to), starter-2/3 and the fitness test exist; it ends at session 6 with one line (starter.finished).
Rec: Post-v1, one coach-reviewed tip per starter session; reject a separate fundamentals path.

### PS-Q157. Could short explainers appear contextually rather than in a separate content library?
**Partially addressed | P2 | XS**
Finding: Inline how-to, finish.cooldown, comeback reasons, profile maths and 25 help.* entries exist, but terms appear before they are explained (RIR, est. 1RM).
Rec: Explain terms where they appear; reject a separate content library. Refs: S-JRN-5, T-12, G-05.

### PS-Q158. Would concise exercise technique checklists help if coach-reviewed?
**Partially addressed | P2 | S**
Finding: How-to is the first 3 steps of free-exercise-db instructions (starter.js howToSteps) plus plan notes; no qualified coach has reviewed them as cues.
Rec: Coach review before calling them technique; label them "How to" until then. Refs: G-27.

### PS-Q159. Could a personal gym setup improve exercise substitutions?
**Partially addressed | P3 | M**
Finding: Equipment kinds and presets (Settings) feed Build a session; there is no machine-level gym profile.
Rec: Machine-level detail only with a post-v1 "my swap". Refs: G-25.

### PS-Q160. Would a training journal with perceived effort and context beat more charts?
**Partially addressed | P2 | S**
Finding: Session effort, the pain note and per-exercise notes are kept, and History shows the pain note (History.jsx:184); none of it feeds back.
Rec: Make the pain note lead somewhere instead of adding charts. Refs: S-COACH-1, T-22, G-21.

### PS-Q161. Could a recovery habit toolkit support rest and mobility without medical claims?
**Partially addressed | P3 | -**
Finding: Recovery and mobility are being built in another thread; a deload week (lib/recovery.js) and cool-down (lib/cooldown.js) exist.
Rec: Coach or physio wording review; no medical claims.

### PS-Q162. Would a return-to-training pathway help users restart after a break?
**Already implemented | - | -**
Finding: lib/comeback.js LEVELS: 7 d same, 14 d 90%, 28 d 80%, 63 d+ fresh, no lapsed streak. The percentages are uncited.
Rec: None, keep as is. Add the safety re-check on return and have a coach confirm the percentages. Refs: T-21, G-27, G-87.

### PS-Q163. Could goal transition and maintenance become a defining experience?
**Needs product decision | P3 | M**
Finding: No panel answered this directly. From the journeys map and motivation Q117: maintenance.js gives a reverse diet after a lose or recomp goal; a reached gain goal and hide-weight users get no transition; graduation is a "Could"; past goals are never shown.
Rec: Owner decides after the pilot whether goal transition is a defining bet; until then keep graduation post-v1. Refs: G-13.

### PS-Q164. Would vegetarian and budget-conscious templates expand the audience?
**Partially addressed | P3 | M**
Finding: 22 meals carry a budget tag; 38 meals are egg, dairy or legume, but only 3 lunches and 6 dinners, so a vegetarian week needs about 10 more mains.
Rec: Budget as a filter preset, not a template; vegetarian week stays deferred unless a pilot user needs it. Refs: G-53.

### PS-Q165. Could meal prep be a stronger differentiator than food search?
**Insufficient evidence | P3 | -**
Finding: Cook twice, the merged list, pantry and share already form an offline prep loop. Whether friends use it is unknown.
Rec: Watch Cook twice and Shopping use in the pilot, then decide on batch cooking; keep food search rejected. Refs: S-NUT-5, T-16.

### PS-Q166. Would private accountability with a friend work without leaderboards or servers?
**Already implemented | - | -**
Finding: WrapUp.jsx "Send my week" shares effort only (weekText, no weight or kcal) to a chat the person picks; co-op challenge is a "Could".
Rec: None, keep as is. Reject anything with codes or a server before pilot evidence.

### PS-Q167. Could points reward learning and consistency without unhealthy competition?
**Needs product decision | P3 | -**
Finding: Points reward hand ticks and a few logged events; nothing rewards learning, and points unlock nothing. "Points rework only if friends ask" is a fixed decision.
Rec: No new points; owner decides after the pilot whether to hide points and tiers. Refs: S-MOT-4, T-45, G-64.

### PS-Q168. Would graduation help users recognize mastery and move beyond beginner routines?
**Partially addressed | P1 | S**
Finding: The 8-week check-in (checkIn.js) and splitFit "experienced" after 56 days or 8 sessions act as light graduation, but don't change settings.level, and betterRoutine hardcodes 'some', so it skips the beginner-only gate (C-1).
Rec: Fold a "Set my level" offer into the C-1 fix; no separate graduation. Refs: T-01, G-20.

## Competitive gaps and product strategy

### PS-Q169. What job does Tafra perform better than common free alternatives?
**Already implemented | - | -**
Finding: Week lifts, meals and shopping, adjusted, free and private already exist in one app (progression.js, shopping.js, targetCheck.js). Competitor facts are from a web search and memory; that users prefer this is unproven.
Rec: None, keep as is. Use it as positioning; check competitor prices before quoting them.

### PS-Q170. Which needs are currently met only through workarounds or manual calculations?
**Partially addressed | P2 | -**
Finding: Workarounds remain for portion fit (one base plan), off-plan food without a database (by design), and reading label kcal (label scan later). Off-phone backup is no longer a workaround: Send backup ships; restore is untested on phones.
Rec: Covered by existing tasks; don't duplicate. Refs: G-43, G-47, T-14.

### PS-Q171. Where must users understand internal concepts competitors hide behind simpler flows?
**Partially addressed | P2 | XS**
Finding: People meet ranks E-S, body scores, quest points, RIR, trend vs scale weight, recovery weeks, "holds" and the evening slot; competitors hide most of these.
Rec: Gloss RIR once now; plain names and motivation cuts after the pilot. Refs: S-JRN-5, T-12, G-05, G-64.

### PS-Q172. What would users compare first against a generic workout tracker?
**Insufficient evidence | P3 | XS**
Finding: Logging parity looks good: previous set (lastTime.js), plate maths (plates.js), Strong/Hevy CSV import (csv.js parseCsv). What users compare first is a guess.
Rec: Mention the Strong/Hevy import in the listing.

### PS-Q173. Which missing capability would make users abandon Tafra for a competitor?
**Insufficient evidence | P2 | -**
Finding: Guessed leave reasons: no food search (Won't), meals that don't fit body or taste (one base plan), no iPhone. Off-phone backup now ships via Send backup, with the restore phone test still owed.
Rec: State the accepted losses honestly in Help; run the restore test. Refs: T-12, T-14, G-02, G-43.

### PS-Q174. Which competitor feature is attractive but conflicts with offline-first values?
**Already implemented | - | -**
Finding: Online food DB, cloud sync, social feeds and leaderboards, AI plan generation and a load-changing readiness score are already on PRODUCT.md's Won't and no-go lists.
Rec: None, keep as is.

### PS-Q175. Could coach-facing exports create value without cloud or social features?
**Potential improvement | P3 | M**
Finding: planShare.js weekText/weekHtml shares the plan "for your trainer" and csv.js exports sets, body and meals; there is no progress report.
Rec: Post-v1 one-page report via the share sheet, fields named before sharing, sensitive fields off by default. Refs: S-STR-4, S-trust-4.

### PS-Q176. Is there a credible maintenance model if the app remains free?
**Needs product decision | P3 | -**
Finding: The model is free plus founder time plus agent PRs; expert content review costs money; payments are parked until after the pilot.
Rec: Owner decides after the 4-17 Jan pilot.

### PS-Q177. What premium value might users pay for without compromising core privacy?
**Insufficient evidence | P3 | -**
Finding: Ideas (more vetted meal plans, coach report, routine packs, a supporter unlock) are guesses; a 20 Nov research note on Play Billing is not approved.
Rec: Ask pilot friends about willingness to pay; never paywall safety, backup or the core plan; don't build.

### PS-Q178. Should Tafra remain focused rather than become a broad health super-app?
**Needs product decision | P2 | -**
Finding: PRODUCT.md is focused, but the app has 32 views including habits, challenges, quests, fitness test, follow-along, photos, supplements, padel and football routines and the evening HIIT slot.
Rec: Freeze surfaces; one-in-one-out for motivation; cut only with pilot evidence. Refs: P-5, P-6, G-64, T-45.

### PS-Q179. Which features create disproportionate content-maintenance obligations?
**Partially addressed | P3 | -**
Finding: Heaviest upkeep: meal library, plan and ingredients; 20 routines (routines.py:662-666) times safety swaps per limit; exercise photos and cues; challenges and bonus tasks.
Rec: Freeze the routine count at 20 until a per-limit coverage test exists. Refs: G-27.

### PS-Q180. Can exercise and meal libraries remain accurate as they grow?
**Partially addressed | P2 | S**
Finding: Python content is tested (pytest) and macroCheck.js checks Atwater numbers. No test proves every routine move was reviewed for every limit, and there is no expert sign-off record per meal or routine.
Rec: Add a per-limit coverage test with a reviewed_by/at idea; expert review stays with the owner. Refs: G-27.

### PS-Q181. What is the cost of more languages, devices, integrations, and personalization?
**Needs product decision | P3 | -**
Finding: Each language is about 2,400 en.js keys plus content and screenshots; each device class needs phone tests (0 of 6 recorded); Health Connect alone produced AND-3/AND-04; each personal branch multiplies safety-gate paths.
Rec: Adopt a budget rule of one expansion axis per release.

### PS-Q182. Could a smaller excellent product beat a larger shallow app?
**Insufficient evidence | P3 | -**
Finding: The red team's skeptic uninstalls over too many points, wrong weight advice and backup gaps, none of them missing features. That a smaller app wins is a guess.
Rec: Make the next milestone depth (fit, safety, backup), not new surfaces.

### PS-Q183. Which current feature has the weakest link to the core promise?
**Needs product decision | P3 | M**
Finding: Weakest links: quests and points that re-tick logged items, the 7-challenge page, ranks E-S as a separate system, and the evening 8 PM interval slot (evening.js). The Lab is debug-only.
Rec: Cut nothing before the pilot; ask friends which motivation thing they noticed, then the owner decides. Refs: S-STR-5, S-MOT-4, G-64, T-45.

### PS-Q184. What is the gap between marketing promise and first-use reality?
**Confirmed issue | P2 | XS**
Finding: docs/play/listing.md:41-42 promises automatic backup and "a meal plan that fits your goal", while auto_backup is off in release (flags.js:15) and there is one Egyptian base plan. Send backup does ship, so off-phone backup itself is not missing.
Rec: Match the listing to the release build; meal line "a starting meal plan built around Egyptian home food, scaled to your targets". Refs: T-07, G-82.

## Governance and roadmap decisions

### PS-Q185. Is there one source of truth for personas, jobs, epics, and stories?
**Partially addressed | P2 | S**
Finding: PRODUCT.md and skills hold persona and scope, but epics live in about 90 mount folders and chat threads, and skills drift: feature-fit-analysis SKILL.md:12 and nutrition-domain SKILL.md:15 say barcodes are out while PRODUCT.md:33 says they shipped (#272).
Rec: Make PRODUCT.md the one source (Jobs, Now, Next, Later, Won't, Retired, Who decides); fix the skill drift. Refs: P-1, G-01.

### PS-Q186. Can every roadmap item be traced to a user problem and evidence?
**Partially addressed | P3 | XS**
Finding: Each item traces to a request or review ID; only about 6 PRs cite user evidence.
Rec: Put an evidence tag on every roadmap item. Refs: P-2.

### PS-Q187. Are feature requests separated from validated problems?
**Confirmed issue | P3 | XS**
Finding: There are 0 GitHub issues and no split between "asked for" and "seen a problem".
Rec: Evidence tag: friend-6Nov, pilot, review, owner or guess. Refs: P-2.

### PS-Q188. Do user interviews ask about recent behavior rather than hypothetical wishes?
**Confirmed issue | P2 | XS**
Finding: There is no interview guide; the 6 Nov feedback was spontaneous.
Rec: A 15-min exit interview about the last workout and last meal, not wishes. Refs: T-16.

### PS-Q189. Do usability sessions test real tasks on real devices?
**Confirmed issue | P1 | M**
Finding: No session on a real device yet; the harness is emulated and docs/DEVICE_MATRIX.md has 0 results recorded.
Rec: Run the phone tests on the pilot phones and 5 observed day-1 tasks. Refs: T-13, T-16, G-100.

### PS-Q190. Can pilot feedback be voluntary without hidden telemetry?
**Partially addressed | P3 | XS**
Finding: The bug report and "Send my week" are user-sent and previewed; nothing invites a note in week 1.
Rec: Help says "Send a note or bug report", same payload. Refs: S-PM-1, T-12.

### PS-Q191. How will we know a feature reduces friction rather than clicks?
**Confirmed issue | P3 | XS**
Finding: Nothing defines friction.
Rec: Measure observed tasks (time, wrong taps, questions asked), not tap counts. Refs: P-4, T-16.

### PS-Q192. Are success measures defined before implementation?
**Confirmed issue | P2 | XS**
Finding: Only FEEL-1 and BAK-1 had numeric targets.
Rec: A "Measure" line is required before build; the owner sets pilot pass thresholds. Refs: P-2, P-4, T-16.

### PS-Q193. Are rejected ideas and reasons recorded to avoid recurring debate?
**Partially addressed | P3 | XS**
Finding: PRODUCT.md "Won't now" has a shared reason; other no's sit in BRIEF, backlog-final votes and REMAINING.
Rec: One rejected-ideas log in PRODUCT.md: date, idea, reason, who, reopen if. Refs: P-3.

### PS-Q194. Who approves scope, safety rules, and privacy changes?
**Partially addressed | P2 | XS**
Finding: Yusuf approves informally ("APPROVED by Yusuf 12 Nov", "picked 3 Dec", owner-only tags); it is not written and there is no named reviewer for safety numbers.
Rec: Write "Who decides" in PRODUCT.md and name a coach and dietitian for safety numbers. Refs: P-1.

### PS-Q195. Which decisions require qualified review rather than agent judgment?
**Partially addressed | P2 | S**
Finding: RT sec 5 and AUDIT sec 12 list expert questions, but #288 "safety review" was done by the agent itself, and gain carbs (5.5 g/kg), comeback percentages and the 10% drop are uncited.
Rec: Qualified sign-off for calorie floors, deficit caps, kidney cap, pregnancy and injury swaps, under-18 rules, comeback loads, Ramadan wording and re-check cadence. Refs: G-27, T-05, T-17, T-20, T-21.

### PS-Q196. Can agents propose stories without silently expanding scope?
**Partially addressed | P2 | XS**
Finding: feature-fit-analysis surfaces trade-offs but doesn't veto, and panels generate volume (backlog2 round 1: about 85 new stories).
Rec: Cap each panel at 5 proposed stories; the rest go to Later unbuilt. Refs: P-2.

### PS-Q197. Does each epic define outcome, boundaries, dependencies, and done criteria?
**Partially addressed | P3 | XS**
Finding: backlog-final sprints had an outcome and a ship rule (BAK-1 on Xiaomi and Infinix); Arise had a PR list but no done criteria.
Rec: Each epic states outcome, boundary, dependencies and done in 4 lines.

### PS-Q198. Are stories sequenced around complete journeys rather than easy screens?
**Confirmed issue | P2 | XS**
Finding: Off-phone backup (RT-1, a data-loss P1) waited until 10 Dec while lift cards and ranks shipped; C-1 survived several rounds.
Rec: Sequence by journey and harm; open P0/P1 safety items block feature merges. Refs: P-6, T-01.

### PS-Q199. Does the roadmap separate foundations, improvements, experiments, and deferred ideas?
**Partially addressed | P3 | XS**
Finding: PRODUCT.md has v1, Could and Won't, and flags exist (lib/flags.js, 2 entries); there is no Now/Next/Later or experiments lane, and the RC freeze rule isn't recorded.
Rec: Add Now, Next, Later and experiment lanes to PRODUCT.md. Refs: P-1.

### PS-Q200. Is there a process to retire features that add complexity but little value?
**Confirmed issue | P3 | XS**
Finding: Cuts happen ad hoc (#228/#229 simplify, #312 quests off); there is no retirement rule.
Rec: After the pilot, flag-hide unused non-safety features for one release, then delete; motivation one-in-one-out. Refs: P-5.
