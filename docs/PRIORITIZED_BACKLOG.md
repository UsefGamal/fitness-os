# Prioritized backlog (10 Dec 2026)

Accepted gaps from docs/GAP_REGISTER.md, as tasks.
Nothing here is built until the product owner approves a batch.
Recovery and mobility are being built in another thread; not listed here.

Order: safety, data and calculations, core journey, Android reliability,
confusing UX, accessibility and localization, motivation, nice to have.

IDs: G-xx = gap, T-xx = task, RT-Qn = red-team question,
PS-Qn = product-story question, PT-xx = phone test.

## Testing rules for every app task (from CLAUDE.md)

Each app task must also:
- Add or change a unit test beside the helper in `mobile/src/lib/`.
- Add a harness `STATES` entry in `mobile/e2e/harness.mjs` for every
  screen, sheet or state it touches.
- Pass `npm run check`, `npm run e2e` and `pytest` in the session.
- Attach screenshots at 360 and 412 px, dark and light, phone bars on,
  scrolled, plus the open sheet.
- Bump `mobile/package.json` and add a `whatsNewNotes.js` entry.
- End the PR with a Phone check.

"Journey" below means a tapped-through flow in `mobile/e2e/journeys.mjs`.
Only tasks that change a flow need one.

---

# Build now: Batch 1 (before the 20 Dec RC)

Small and pre-pilot. All XS-S. Each is a fix, not a new feature.
Suggested PRs: one per safety task (never bundled with polish),
one backup-honesty PR, one copy PR.

## Safety

### T-01 Beginner-only gate at every routine picker
- Gap: G-20. Priority P1. Effort S.
- User problem: someone flagged for pregnancy, heart, injury or under 18
  who says "some experience" is given or offered an intermediate plan.
- Expected outcome: a beginner-only person is only ever given or offered
  a beginner routine.
- Scope: one `beginnerOnly` option on `pickRoutine`, using the same gate
  list as `fitnessLevel.js experienceFor` (incl. needs_clearance and
  pregnancy_safe). Apply in setup, Best fit / split tip, and check-in.
- Non-goals: moving people already on an intermediate plan (coach decides);
  changing gentleDay or swaps.
- Acceptance:
  - `pickRoutine({experience:'some'}, {beginnerOnly:true})` returns a starter routine.
  - `bestFit` and `splitTip` never return an intermediate routine when the gate is on.
  - `betterRoutine` returns null (no step up) when the gate is on.
  - A person already on an intermediate plan is not switched.
- Dependencies: none. Coach answer on migration only affects a later task.
- Files: lib/setup.js, lib/splitFit.js, lib/checkIn.js, lib/fitnessLevel.js,
  views/Routines.jsx, views/Plan.jsx, views/CheckIn.jsx.
- Tests: one unit test per call site (setup.test, splitFit.test, checkIn.test).
  Harness: Routines with beginner_only on. Journey: setup with the pregnancy
  answer plus "some experience" lands on a starter plan.

### T-02 "Something else" sheet respects Hide calories
- Gap: G-40. P1. XS.
- User problem: with Hide calories on (eating answer, skipped check, or the
  setting), the sheet still shows kcal.
- Outcome: no kcal anywhere in the sheet when hidden.
- Scope: hide the kcal stepper, kcal on saved foods and on the barcode match;
  keep the default kcal silently so saving works.
- Non-goals: the size picker (T-30, later); moving the barcode field.
- Acceptance:
  - Harness state "other food, hide_kcal" contains no /kcal/ text.
  - Saving with only a name and protein stores a valid row (cleanFood passes).
  - With Hide calories off, the sheet is unchanged.
- Files: components/OtherFoodSheet.jsx, lib/safety.js (kcalHidden), lib/myFoods.js.
- Tests: unit test that the saved row is valid with hidden kcal; new STATES entry.

### T-03 No photo nudge when weight is hidden or off
- Gap: G-61. P1. XS.
- User problem: someone who hid weight still gets a body-photo prompt on Home.
- Outcome: no photo card or link while weight is hidden or the module is off.
- Scope: `photosDue` (or homeCard) checks hide_weight and the weight module.
  Also the Today link to /photos.
- Non-goals: deleting photos; new settings.
- Acceptance:
  - hide_weight on: homeCard never returns 'photos'.
  - weight module off: same.
  - Turning it back on restores the 4-week nudge; photos untouched.
- Files: lib/photos.js, lib/homeCard.js, views/Today.jsx.
- Tests: unit tests in photos.test.js or weekStats.test.js (where homeCard
  is tested); STATES entry Home with photos + hide_weight.

### T-04 No plan-default kcal shown as "your" target
- Gap: G-41. P1. XS.
- User problem: with an empty profile, Meals shows "/ 1970 kcal", the plan
  default, as if it were the person's target.
- Outcome: no target kcal until the profile can produce one.
- Scope: Meals top card shows eaten kcal only (or "finish your profile")
  when there is no real target.
- Non-goals: changing the meal plan or the fallback maths.
- Acceptance: harness state "Meals, empty profile" has no "/ 1970".
  With a full profile, the card is unchanged.
- Files: views/Meals.jsx (meals.ofKcal), lib/macros.js (how "no target" is known).
- Tests: unit test for the "has a real target" check; STATES entry.

## Data and calculations

### T-05 Calorie floor never above maintenance on a lose goal
- Gap: G-42. P2. S. **Needs dietitian sign-off before merge.**
- User problem: a small older woman on "lose" gets 1200 kcal while her
  maintenance is about 1019; the app calls a surplus a cut.
- Outcome: when the floor is at or above maintenance, the target is
  maintenance, with a plain reason.
- Scope: in `energyTarget`, if floor >= TDEE then kcal = TDEE, reason
  'floor_maint'; one Profile line "no safe deficit at your size".
- Non-goals: changing the floor values; blocking the lose goal.
- Acceptance:
  - macros.test: F 45 kg / 150 cm / 75 y sedentary on lose gives kcal <= TDEE
    and reasons include 'floor_maint'.
  - Profile "How" shows the new line; hidden with Hide calories.
- Files: lib/macros.js, views/Profile.jsx, i18n/en.js.
- Tests: macros.test.js case; STATES entry Profile with floor_maint.

## Privacy and data honesty

### T-06 Backup honesty in the app
- Gaps: G-80 (copy part), G-83, G-84, G-85. P1. XS.
- User problem: sent backups are plain files with health data, and the
  help text talks about a passphrase release users can't set.
- Outcome: the person knows what a sent file contains and where photos are.
- Scope:
  - One line under Send backup and CSV export:
    "Not encrypted: anyone with the file can read it."
  - help.lost.a: drop the passphrase sentence (or say it is not available yet).
  - help.newPhone.a: "Progress photos stay on the old phone."
  - send.done: "Check it arrived before you rely on it."
  - Wipe sheet: link to Send backup, not the phone-only export.
- Non-goals: turning on encryption (T-23, later).
- Acceptance: each string present in en.js; no "passphrase" in Help in a
  release build; wipe sheet button opens Send.
- Files: i18n/en.js, components for Send backup and the wipe sheet,
  views/Settings.jsx.
- Tests: i18n lint; STATES for the Send sheet and wipe sheet.

### T-07 Privacy page, PRIVACY.md and listing match the build
- Gaps: G-81, G-82. P2. XS.
- User problem: "Here is every copy" leaves out Google backup and lists a
  feature that is hidden; the listing promises automatic backup and a meal
  plan that fits everyone.
- Outcome: every claim maps to something a release user can see.
- Scope:
  - Privacy page: add a "Google account backup" row (on with a screen lock,
    none without); hide the "Automatic backup" row when it is off.
  - docs/play/listing.md:41-42: match the release build; meal plan line
    becomes "a starting meal plan built around Egyptian home food, scaled
    to your targets".
  - PRIVACY.md: remove "Internet" from permissions.
- Non-goals: rewriting the whole listing (waits for the promise decision).
- Acceptance: privacy.test lists the Google row; listing has no claim for a
  hidden feature; PRIVACY.md permission list matches AndroidManifest.xml.
- Files: views/PrivacyPage.jsx, lib/privacy.js, docs/play/listing.md, PRIVACY.md.
- Tests: unit test in privacy.test.js; STATES for Privacy page.

## Core journey

### T-08 Calm day 0
- Gap: G-03. P2. XS-S.
- User problem: after a 9 pm setup, Home asks "Still time today?".
- Outcome: the first look at Home has no missed-session prompt and only one card.
- Scope: `stillTime` returns null when setup finished after today's session
  time; the habits invite joins homeCard's order below `first` (or waits to day 2).
- Non-goals: reminder changes; a new card.
- Acceptance:
  - stillTime with setup done at 21:00 today and session 07:00 returns null.
  - setup done at 06:00 with session 07:00 still returns the row.
  - Day 1 Home shows at most one card plus the workout card.
- Files: lib/comeback.js, lib/homeCard.js, views/Today.jsx.
- Tests: comeback.test.js; STATES Home on setup day; journey: setup at 21:00.

### T-09 Sheets keep what you typed
- Gap: G-04. P2. S.
- User problem: a backdrop tap or Back wipes a half-typed food.
- Outcome: closing a sheet with typed text asks first.
- Scope: optional `dirty` prop on Sheet; confirm "Discard what you typed?";
  use in OtherFoodSheet and the History set editor.
- Non-goals: drafts that survive an app restart.
- Acceptance: type a food name, tap backdrop, confirm shows; Cancel keeps text;
  an untouched sheet closes at once.
- Files: components/Sheet.jsx, components/OtherFoodSheet.jsx, History set editor.
- Tests: component test or journey; STATES for the confirm.

## Confusing UX (copy)

### T-10 Honest cause and estimate copy
- Gaps: G-60, G-50, G-26. P1. XS.
- User problem: the app claims "the loss is mostly fat", "it will move",
  and compares two single weigh-ins as if they were a trend.
- Outcome: no claims the app can't back.
- Scope:
  - ov.keptNote: "is a good sign you are keeping muscle".
  - goal.next.holding: "Weight often holds for a week or two. If it holds
    three weeks, Tafra will offer a small change." (matches targetCheck).
  - weightVs label: "scale weight" (or use trend values).
  - Profile targets: "A starting estimate. After 3-4 weeks, the burn check
    shows if it fits you." Hidden with Hide calories.
  - content/routines.py: no "injury-free" or "5 km" promise the content doesn't reach.
- Non-goals: new logic.
- Acceptance: strings changed; pytest asserts no routine description contains
  "injury-free" or "5 km" unless the content reaches it.
- Files: i18n/en.js, lib/insights.js, views/Profile.jsx, content/routines.py,
  tests/ (new pytest).
- Tests: i18n lint, pytest; STATES unchanged screens re-shot.

### T-11 Refeed day only in a deficit, and Meals strings through t()
- Gaps: G-44, G-110. P3 (but XS and in the pilot window). XS.
- User problem: maintain, gain and no-deficit people are told it is a refeed day.
- Outcome: refeed label only for people in a deficit, with one plain line.
- Scope: show the label only when mode is lose/recomp and no no_deficit gate;
  line: "Eat more today on purpose. It is a planned break, not a metabolism fix."
  Move the hard-coded sentences in Meals.jsx:231-232 into en.js.
- Acceptance: maintain/gain/no_deficit users see no refeed label;
  i18n lint finds no literal text in Meals.jsx.
- Files: views/Meals.jsx, i18n/en.js, a small helper in lib/ (refeedShown).
- Tests: unit test for the helper; STATES Meals on day 14 for lose and maintain.

### T-12 Small clarity fixes
- Gaps: G-02, G-05 (one-line part), G-06, G-07, G-23 (rename). P2-P3. XS each.
- Scope:
  - Wrap-up hides "Meal days" (and weekText line) when Meals is off.
  - First exercise in the starter fortnight shows the RIR line once.
  - Empty weight card: "Weigh in weekly so your targets can adjust."
  - Rename one of the two "Full body, 3 days" routines; test no two share a name.
  - Help: "What Tafra doesn't do" (no food search, no plan generator,
    not medical advice).
  - Help and report sheet: "Send a note or bug report" (S-PM-1, same payload).
- Non-goals: RIR tap-to-explain sheet; glossary page.
- Acceptance: one check per bullet (row hidden with Meals off; RIR line once;
  pytest unique display names; Help entries present).
- Files: views/WrapUp.jsx, lib/weekStats.js, views/Workout.jsx, lib/starter.js,
  content/routines.py or content/starter_plan.json, i18n/en.js.
- Tests: weekStats.test.js, starter test, pytest; STATES for wrap-up with Meals off.

---

# Batch 1b: tests and pilot prep (no app change, 21 Dec to 3 Jan)

### T-13 Phone tests on pilot phones
- Gap: G-100. P1. M (human time).
- Scope: PT-01 to PT-17 in docs/GAP_REGISTER.md, on the A55, a Xiaomi/Redmi
  and an Infinix/Tecno.
- Acceptance: docs/DEVICE_MATRIX.md has a dated pass/fail per phone per step.
- Dependency: the RC build.

### T-14 BAK-1 restore on two phones
- Gap: G-80. P1. S.
- Acceptance: Send backup, fresh install, restore; About data-check counts
  match on Xiaomi and Infinix. KDF time noted on the oldest phone.

### T-15 Time-travel journeys for day 21+
- Gap: G-101. P2. S-M. Tests only.
- Scope: journeys for comeback (7, 14, 28 days), wrap-up, target check (21 d),
  maintenance after goal reached.
- Acceptance: each runs in `npm run e2e:journeys` at 360 px, Cairo time.

### T-16 Pilot kit
- P1. S. Process, not code.
- Scope: P-4 sheet: 5 observed day-1 tasks (setup, log a workout, tick meals,
  weigh in, send a backup off the phone); Sunday "Send my week"; a 15-min exit
  interview; 5 persona questions; "which one motivation thing did you notice?"
- Acceptance: sent to friends by 3 Jan; pass thresholds set by the owner.

---

# Before Ramadan (decide 18-31 Jan, ship before about 8 Feb)

### T-17 Ramadan health note on switch-on
- Gap: G-45. P1 before 8 Feb. XS. **Needs clinician wording.**
- Outcome: people with pregnancy, breastfeeding, diabetes, kidney or eating
  answers see one line: check with your doctor; the app keeps no deficit.
- Acceptance: line shows only with one of those answers; never blocks fasting.
- Files: views/RamadanSettings.jsx, lib/safety.js, i18n/en.js.
- Tests: unit test for which answers show it; STATES entry.

### T-18 Ramadan meal spacing and training slot
- Gap: G-46. P2. S-M. Needs dietitian (slot split) and coach (pre-iftar training).
- Acceptance: no two Ramadan meal times under 60 min apart; Settings > Ramadan
  offers after iftar (default) and the slots the coach approves.
- Files: lib/ramadan.js, views/RamadanSettings.jsx.
- Tests: ramadan.test.js at the first and last day; STATES entry.

---

# Later (after the pilot, M2 and M3)

Shorter entries. Each still needs the full template when it is picked.
New features carry: who benefits / why today's app doesn't solve it /
frequency / impact / complexity / release.

## Safety and data (M2)

**T-20 Protein-first scaling when the plan scales up** (G-43, RT-Q105)
- P1, M. Needs a dietitian rule. Owner may pull it into Batch 1.
- AC: factors 1.1-1.4, fitted protein <= max(plan, target) x 1.15,
  kcal within 5%. Files: lib/portions.js.

**T-21 "Anything changed?" safety re-check** (G-87, S-JRN-4)
- P2, S. Needs clinician cadence.
- AC: after a 28+ day break, or screened_on older than N months, the back line
  links to the safety check; answering updates screened_on.

**T-22 Pain note leads somewhere** (G-21, S-COACH-1 + S-JRN-2)
- New feature. P2, S. Needs physio wording.
- Who: anyone who writes "Anything hurt?". Why not today: the note only lowers
  a score. Frequency: occasional (guess). Impact: high per event.
  Complexity: S. Release: M2.
- AC: finish screen offers "Set a limit"; next run of that session shows the
  note once; two in a row adds "see a doctor or physio"; loads never change.

**T-23 Passphrase on Send backup** (G-80, S-trust-1)
- P2, M. After T-14 (BAK-1). Owner picks the default (D-09).
- AC: release Send sheet offers "Encrypt with a passphrase"; `.json.enc`
  restores on a fresh install; plain stays allowed with the warning.

## Core journey (M2)

**T-24 Pause week quiets reminders; pause last week** (G-09, S-JRN-3, RT-Q133)
- P2, S. AC: paused week plans no workout reminders; Home says "Paused";
  Monday-Wednesday can pause the week just finished.

**T-25 Weekly adjust in the wrap-up** (G-08, PS-Q154)
- New feature (grows an existing screen). P2, M.
- Who: everyone after week 1. Why not today: the decisions live in five places.
  Frequency: weekly. Impact: makes the product's edge visible.
  Complexity: M (pure helper picks one item). Release: M2.
- AC: helper picks one of target check / recovery week / check-in / "keep going";
  respects kcalHidden and gates; no new stored data.

**T-26 Short on time** (G-22, S-COACH-2 = S-PERS-3)
- New feature. P3, M. Only if pilot friends ask.
- Who: people with a 20-30 min window (guess). Why not today: skip is per
  exercise and after the fact. Frequency: weekly for them (guess).
  Impact: medium. Complexity: M. Release: M2 if evidence, else M3.
- AC: keeps the first 2-3 lifts at planned sets through safeDay; one thing
  with "Save as short"; plan unchanged.

**T-27 Routine cards: minutes, "fits" line, groups** (G-23, S-COACH-3)
- P3, S. AC: card shows "about N min"; best fit says why;
  list grouped Gym / Home / Sport / Cardio.

## Nutrition (M2)

**T-30 Number-free "something else"** (G-47, S-NUT-1)
- New feature. P2, M. Dietitian sets factors.
- Who: people eating off-plan without a label. Why not today: steppers only.
  Frequency: several times a week (guess). Impact: medium. Release: M2.
- AC: smaller / same / bigger stores the planned meal x factor, labelled "about".

**T-31 Swap shows the difference** (G-49, S-NUT-3) P3, S.

**T-32 Egyptian quick foods** (G-48, S-NUT-2)
- New feature. P3, M. Only if the owner says it is not a "food database" (D-11).
- Who: Cairo users eating out. Why not today: must type numbers.
  Frequency: weekly (guess). Complexity: M plus content upkeep. Release: M3.

**T-33 Logging edge fixes** (G-52) P3, S.

## Android and reliability (M2)

**T-34 Back from a cold-started reminder goes Home** (G-11, RT-Q41) P3, S.
**T-35 Data edge fixes** (G-89, G-102) P3, S each: newer .enc says "update",
CSV dedupe, CSV share fallback, rev counter, HC corrections.
**T-36 CI additions** (G-103) P3, S: monkey in CI, Stats/History timing, APK size print.
**T-37 Widget min size** (G-104) P3, XS.

## Confusing UX and a11y/l10n (M2)

**T-38 Recovery week shown in Plan and Today** (G-24) P3, S.
**T-39 Never-recommend risky lookalikes** (G-25) P3, S.
**T-40 Shade timer TalkBack labels; widget strings from JS** (G-112, G-111) P3, S.
Native: tests/test_remote_views.py must assert a description per button.
**T-41 Gym mode: drop "big buttons" or enlarge** (G-114) P3, XS.
**T-42 160% text step** (G-113) P3, S. Only if the owner approves.
**T-43 Cut "Share a copy"; one Back up button** (G-86) P3, XS-S.
**T-44 History note for auto-closed sessions; "Travelling?" Help** (G-10, G-12) P3, XS.

## Motivation (M2, only if approved)

**T-45 Motivation consolidation** (G-63 to G-67, E7)
- P3, M. Only after the pilot and the owner's call (D-05).
- Candidate parts: Quests switch also hides ranks and score lines; cut
  three_sessions_week; rename "Transformation Elite"; retire "Belt notch";
  records newest first; back.eased without the loss.
- AC: earned badges and bonus_logs kept byte for byte; export unchanged.

**T-46 Bodyweight and hold bests** (G-62, S-MOT-1)
- New feature. P2, M. Depends on the persona call (D-02).
- Who: home trainees. Why not today: e1rm of 0 kg is 0. Frequency: every
  session for them. Impact: medium. Release: M2 if home users are in scope.

## M3: later and experiments

One line each. Each needs evidence or an owner decision first.
- "Not done this week" mark on Start (S-JRN-6), then session rotation (D-13).
- "Lighter today" choice, no score (G-29).
- Coach or physio report, 4-12 weeks, fields off by default (S-STR-4, S-trust-4).
- Send one progress photo at a time (S-trust-3), only if D-10 says yes.
- Vegetarian week (G-53, D-12).
- Batch cook for 2-4 days (S-NUT-5).
- Chart marks for paused, recovery and Ramadan weeks (S-MOT-6).
- Arabic text (D-08).
- Label capture with the camera (PRODUCT "later").
- Automatic folder backup in release (after PT-17).
- Biometric app lock ("Could").
