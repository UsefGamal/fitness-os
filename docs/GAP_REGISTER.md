# Gap register (10 Dec 2026)

Checked against main v1.1.119 (6b749c8).
Sources: the product-story panel and its two cross-reviews,
plus the red-team 200 re-verified on v1.1.119.
Where the cross-reviews corrected a panel, the correction is used.

How to read the IDs:
- RT-Qn = red-team question n (re-verified 10 Dec).
- PS-Qn = product-story question n.
- S-xxx-n, C-1, P-n = stories and findings named in the panel files.

Rules for this list:
- Only real gaps. Things that already work are left out.
- Recovery and mobility are being built in another thread. Not a gap here.
- No pilot has run yet. Every claim about users is a guess
  unless it cites the one friend's feedback of 6 Nov.

Priority: P0 harm or data loss now, P1 safety hole or wrong number
or core journey blocker, P2 reliability or confusing UX, P3 nice to have.

Treatment: build now / improve existing / research / defer / reject.

Paths below are under `mobile/src/` unless they start with
`content/`, `docs/` or `mobile/android/`.

---

## 1. Product and UX

**G-01 No written promise or outcome order**
- Now: PRODUCT.md says who and what, as a feature list.
- Missing: one promise line and the order
  safety > consistency > body composition > performance.
- Evidence: PRODUCT.md "Who it is for"; docs/play/listing.md.
- Impact: every fit check is a judgment call; scope drifts.
- P2. Treatment: improve existing (docs, after the owner picks a promise).
- Sources: PS-Q1, PS-Q14, PS-Q15, RT-Q184, S-STR-1, P-1.

**G-02 Help never says what Tafra won't do**
- Now: listing has a medical line; Help has 25 answers.
- Missing: a Help answer "What Tafra doesn't do"
  (no food search, no plan generator, not medical advice).
- Evidence: i18n/en.js help.* (no "medical advice" string).
- Impact: wrong expectations on first use.
- P3. Treatment: build now (copy).
- Sources: RT-Q12, PS-Q9, S-STR-2.

**G-03 Day 0 asks "Still time today?"**
- Now: Home picks one card; still/missed rows offer a move.
- Missing: no setup-day guard. A 9 pm setup with the 07:00 default
  sees a "missed" style prompt on day 0. The habits invite also sits
  outside the one-card order.
- Evidence: lib/comeback.js:stillTime; views/Today.jsx (HabitsInviteCard);
  lib/homeCard.js.
- Impact: every new install that sets up late. First look feels like failure.
- P2. Treatment: build now.
- Sources: PS-Q38, PS-Q153, S-JRN-1.

**G-04 Sheets drop typed text**
- Now: sheets close on backdrop tap, Back or drag.
- Missing: no "Discard what you typed?" check.
- Evidence: components/Sheet.jsx (close on backdrop, :58, :76);
  components/OtherFoodSheet.jsx (7 fields).
- Impact: lost food entries; people stop logging off-plan food.
- P2. Treatment: build now.
- Sources: RT-Q42.

**G-05 Jargon shown before it is explained**
- Now: "RIR 2" on every exercise card; "est. 1RM" on Stats.
  Explained only in Help.
- Missing: a one-line explanation where the word appears.
- Evidence: views/Workout.jsx meta (workout.rir); en.js help.rir.a.
- Impact: beginners train at the wrong effort (guess).
- P2. Treatment: build now (one line in the starter fortnight);
  the tap-to-explain sheet is improve existing, later.
- Sources: PS-Q35, PS-Q157, PS-Q171, S-JRN-5.

**G-06 Wrap-up shows "Meal days 0" with Meals off**
- Evidence: views/WrapUp.jsx Row wrap.rowMealDays (no moduleOn check);
  lib/weekStats.js weekText.
- Impact: reads as a failure for people who chose not to track food.
- P2. Treatment: build now (XS).
- Sources: PS-Q41.

**G-07 Weigh-ins are not tied to "targets adapt"**
- Now: empty weight card; first-week card has a weigh step.
- Missing: one line that weekly weigh-ins are what let targets adjust.
- Evidence: lib/targetCheck.js (needs 6 weigh-ins); weight card empty state.
- P3. Treatment: build now (copy).
- Sources: PS-Q42.

**G-08 Weekly "adjust" is scattered**
- Now: wrap-up, target check (21 d), photos (28 d), movers (28 d),
  check-in (56 d). Five places on three pages.
- Missing: one weekly place that carries the week's one change.
- Evidence: lib/weekStats.js, lib/targetCheck.js, lib/checkIn.js, lib/movers.js.
- Impact: the decision engine (the product's edge) is hard to see.
- P2. Treatment: improve existing (grow the wrap-up). After the pilot.
- Sources: PS-Q13, PS-Q43, PS-Q51, PS-Q154, S-STR-3 (folded), E4.

**G-09 Pause week pauses only the streak**
- Now: PauseSheet protects the streak; opened from Stats only.
- Missing: reminders and Home Start keep going; last week can't be paused.
- Evidence: lib/streakPause.js pauseChoices; lib/reminders.js (never reads
  the pause); views/Stats.jsx (only caller).
- Impact: sick and travel weeks feel like nagging (guess on frequency).
- P2. Treatment: improve existing. After the RC.
- Sources: PS-Q47, RT-Q133, S-JRN-3.

**G-10 A half session is closed with no word**
- Evidence: lib/training.js closeStaleWorkouts sets auto_closed; nothing shows it.
- P3. Treatment: improve existing (one History note). Later.
- Sources: PS-Q39.

**G-11 Back from a cold-started reminder exits the app**
- Evidence: App.jsx listenBackButton (:239-253).
- Impact: tap a meal reminder, press Back, app closes.
- P3. Treatment: improve existing. Needs a phone check first.
- Sources: RT-Q41.

**G-12 Travel needs two hidden settings**
- Now: pause week plus the Bodyweight-only preset.
- Missing: one Help answer "Travelling?" pointing to both.
- P3. Treatment: improve existing (copy). Later.
- Sources: PS-Q134.

**G-13 Reached gain goal has no next step**
- Evidence: en.js goal.next.reached; lib/maintenance.js (lose/recomp only);
  past goals in data.goals never shown.
- P3. Treatment: defer (graduation is "Could").
- Sources: PS-Q45, PS-Q49.

**G-14 Install card and APK name don't match the brand**
- Evidence: en.js install.card.file "fitness-os.apk"; lib/installGuide.js:8;
  .github/workflows/android.yml asset fitness-os-<v>.apk.
- P3. Treatment: improve existing (owner decision on the asset name).
- Sources: RT-Q13.

---

## 2. Training

**G-20 Beginner-only limit skipped when a plan is picked (C-1)**
- Now: fitnessLevel.js applies the gate. gentleDay and beginner swaps soften it.
- Missing: three pickers ignore the gate and give or offer intermediate
  plans (full-body-3, upper-lower-4, ul-ppl-5) to people flagged for
  pregnancy, heart, injury or under 18.
- Evidence: lib/setup.js:pickRoutine (called at :147 from finishSetup);
  lib/splitFit.js:bestFit and splitTip; lib/checkIn.js:betterRoutine
  (hard-codes 'some'); only lib/fitnessLevel.js:experienceFor applies it.
- Impact: more days and heavier main lifts for the most at-risk people.
- P1. Treatment: build now.
- Sources: coach C-1, PS-Q168, xreview-a sec 1.

**G-21 Pain note goes nowhere**
- Now: "Anything hurt?" is saved and lowers the Recovery score.
- Missing: no link to injury limits, no reminder next time.
- Evidence: views/Workout.jsx (finish sheet, ~:827); lib/bodyScores.js:334;
  views/History.jsx:184.
- Impact: a known pain is repeated next session.
- P2. Treatment: improve existing. Needs physio wording. After the RC.
- Sources: PS-Q81, PS-Q82, PS-Q160, S-COACH-1, S-JRN-2 (merged).

**G-22 No "short on time" path**
- Now: per-exercise skip; "Save as a short session" after the fact.
- Missing: say "30 minutes today" before starting.
- Evidence: lib/tweaks.js; workout.saveShort; lib/calendar.js sessionMinutes.
- Impact: guess only. Common for early-morning trainers (guess).
- P3. Treatment: defer to after the pilot; merge with Save as short.
- Sources: PS-Q24, PS-Q73, S-COACH-2, S-PERS-3.

**G-23 Routine list hard to compare**
- Now: 20 routines in one flat list.
- Missing: two plans named "Full body, 3 days"; no minutes; no groups.
- Evidence: content/starter_plan.json:3 and content/routines.py:207 (same name);
  views/Routines.jsx; lib/calendar.js sessionMinutes (unused there).
- P2 rename (build now, XS). P3 minutes and groups (improve existing, after pilot).
- Sources: PS-Q69 to PS-Q72, S-COACH-3.

**G-24 Plan and Today ignore a recovery week**
- Evidence: views/Workout.jsx:260 uses recoveryDay; views/Plan.jsx:156,171 and
  views/Today.jsx:265 use safeDay only.
- Impact: Plan shows full sets, the workout shows fewer.
- P3. Treatment: improve existing. Later.
- Sources: RT-Q61.

**G-25 Risky lookalikes offered as swaps to people with no limits**
- Evidence: lib/similar.js swapPicks (guillotine bench under bench press).
- P3. Treatment: improve existing (never-recommend list). Later.
- Sources: RT-Q100.

**G-26 Routine copy promises outcomes**
- Evidence: content/routines.py:517 (walk-to-run "5 km"), :585 (football "injury-free").
- P3. Treatment: build now (folded into the causal copy task).
- Sources: RT-Q58.

**G-27 Coach assumptions unreviewed**
- Open: 2.5 kg dumbbell step (lib/progression.js:41-47), two warm-up schemes
  (content/routines.py:22 vs lib/warmup.js), comeback 90/80/fresh,
  ppl-3 labelled beginner, how-to steps from free-exercise-db, NG/HG/DB names.
- P2. Treatment: research (qualified coach).
- Sources: RT-Q60, RT-Q170, RT-Q16, RT-Q86, RT-Q88, PS-Q158, PS-Q162.

**G-28 Weekday-bound schedule**
- Evidence: lib/schedule.js sessionKeyOn; Start picker has no "not done" mark.
- P3. Treatment: defer ("Could"). Cheap first step S-JRN-6 later.
- Sources: PS-Q77, PS-Q155, RT-Q53, RT-Q185.

**G-29 No self-chosen "lighter today"**
- P3. Treatment: research after the recovery work lands. No readiness score.
- Sources: PS-Q127, RT-Q186, S-PERS-4.

---

## 3. Nutrition

**G-40 "Something else" sheet ignores Hide calories**
- Now: every other meal surface hides kcal.
- Missing: the sheet shows kcal on the stepper, saved foods and barcode match.
- Evidence: components/OtherFoodSheet.jsx (no kcalHidden call; :75, :88, :100).
  Hide calories is set by the eating answer and a skipped check
  (lib/safety.js:47, :237).
- Impact: exactly the people the gate protects see calories.
- Note: the panel claim "must type calories" was refuted; defaults pass.
- P1. Treatment: build now.
- Sources: PS-Q90, PS-Q91, PS-Q101, S-NUT-1 AC1, xreview-a.

**G-41 Plan default kcal shown as "your" target**
- Evidence: views/Meals.jsx:201 meals.ofKcal shows "/ 1970 kcal" from the plan
  when the profile is empty; gated only on hideKcal. Setup promises no kcal
  until the profile is filled (en.js ~:2013).
- P1. Treatment: build now.
- Sources: RT dietitian F6 (still open per dietitian panel), O1 in xreview-b.

**G-42 Calorie floor can sit above maintenance on a lose goal**
- Evidence: lib/macros.js:energyTarget (:146-148 `if (kcal < floor) kcal = floor`).
  Example: 45 kg, 150 cm, 75 y woman, TDEE about 1019, target 1200 "lose".
- Impact: a surplus labelled as a cut. Rare, but wrong.
- P2. Treatment: build now, with dietitian sign-off on the copy and rule.
- Sources: RT-Q25, RT-Q103.

**G-43 Scaling up overloads protein**
- Evidence: lib/portions.js optionChoices and keepTo (protein foods grow with the
  factor above 1); CLAMP 0.7-1.4 (:20).
- Impact: a 16 y gainer with a 98 g target gets 218-251 g (panel probe).
- P1. Treatment: improve existing. Needs a dietitian rule first.
- Sources: RT-Q105, RT-Q171, RT F1, PS-Q102.

**G-44 Refeed day shown to everyone, unexplained**
- Evidence: content/meal_plan.py:53 is_refeed; views/Meals.jsx:178 and :232
  (hard-coded English sentence).
- Impact: maintain, gain and no-deficit people are told to eat more.
- P3. Treatment: build now (XS).
- Sources: RT-Q190, RT-Q165.

**G-45 Ramadan switch-on has no health note**
- Evidence: views/RamadanSettings.jsx (no gate note); lib/ramadan.js keeps
  the deficit at 0 silently for no_fasting_deficit.
- Impact: pregnancy, diabetes, kidney and eating answers get no
  "check with your doctor" line. Ramadan starts about 8 Feb.
- P1 before 8 Feb. Treatment: build after the pilot, before Ramadan.
  Needs clinician wording.
- Sources: S-NUT-4, xreview-a.

**G-46 Ramadan meal and training slots**
- Evidence: lib/ramadan.js:127 (snack2 iftar+240, dinner iftar+255, 15 min apart);
  one training slot TRAIN_AFTER_IFTAR.
- Note: the risk of reminders inside the fast was refuted by xreview-a.
- P2. Treatment: improve existing before 8 Feb. Coach decides pre-iftar training.
- Sources: RT-Q119, PS-Q28, PS-Q133, S-PERS-2 (AC3/AC4 cut).

**G-47 Off-plan food needs numbers**
- Now: steppers with defaults; protein and kcal.
- Missing: a "smaller / same / bigger" choice for food with no label.
- Evidence: components/OtherFoodSheet.jsx; lib/myFoods.js cleanFood.
- P2. Treatment: improve existing, after the pilot. Dietitian sets factors.
- Sources: PS-Q91, S-NUT-1 (rest), E6.

**G-48 Common Egyptian street food must be typed**
- Evidence: content/food_items.py composite rows (not offered);
  content/eating_out_guide.py exported, never shown (scripts/export_content.py:126).
- P3. Treatment: research (owner decides if a short list is a "food database").
- Sources: PS-Q98, S-NUT-2.

**G-49 Swaps don't show the difference**
- Evidence: views/MealRow.jsx:31 (absolute numbers); lib/mealLibrary.js recommend.
- P3. Treatment: improve existing. Later.
- Sources: PS-Q89, RT-Q108, S-NUT-3.

**G-50 Targets not called an estimate**
- Evidence: views/Profile.jsx:104-126 shows the sum; no "estimate, about ±10%" line.
- P2. Treatment: build now (copy, in the causal copy task).
- Sources: RT-Q169, RT-Q172, RT-Q103.

**G-51 Target check needs 80% meal ticks**
- Evidence: lib/targetCheck.js MEALS_SHARE.
- Impact: people who weigh in but don't tick never get an adjustment.
- P3. Treatment: research (dietitian).
- Sources: PS-Q41.

**G-52 Small logging gaps**
- Blank carbs/fat summed as 0 (lib/foodExtras.js extrasTotals) RT-Q111.
- Same name silently replaces a saved food (lib/myFoods.js rememberFood) RT-Q112.
- "3.5 pc" on the shopping list (lib/shopping.js formatShoppingQty) RT-Q115.
- EAN-8 skips the check digit (lib/myFoods.js cleanBarcode) RT-Q114.
- P3. Treatment: improve existing. Later.

**G-53 No vegetarian week**
- Evidence: 3 vegetarian lunches, 6 dinners; no vegetarian tag in content/.
- P3. Treatment: defer ("Could"), only if a pilot user needs it.
- Sources: PS-Q27, PS-Q164, RT-Q189.

---

## 4. Progress and motivation

**G-60 Copy claims causes the app can't prove**
- Evidence: en.js:1626 ov.keptNote ("the loss is mostly fat");
  en.js:672 goal.next.holding ("it will move");
  lib/insights.js:258-266 weightVs compares two single weigh-ins.
- P1. Treatment: build now (copy).
- Sources: PS-Q105, PS-Q111, PS-Q119, xreview-a.

**G-61 Photo nudge ignores Hide weight**
- Evidence: lib/photos.js:81-88 photosDue; lib/homeCard.js:21;
  views/Today.jsx:378-380 links to /photos while Stats hides Body (Stats.jsx:744).
- Impact: fires only when photos exist, so rare. But it hits the gated person.
- P1. Treatment: build now.
- Sources: PS-Q29, PS-Q129, S-PERS-1, xreview-a.

**G-62 Bodyweight and hold work never sets a best**
- Evidence: lib/data.js:270 e1rm(0, reps) = 0; data.js:302, :316 personalBests;
  lib/records.js (load only).
- Impact: home trainees never see "new best". Effort M (records, badges, chips).
- P2. Treatment: improve existing, after the pilot (depends on the persona call).
- Sources: PS-Q103, PS-Q107, S-MOT-1.

**G-63 Ranks and score lines ignore the Quests switch**
- Evidence: components/BodyScores.jsx (rank letter); views/History.jsx:61.
- P2. Treatment: owner decision (contradicts the strategist's plan).
- Sources: PS-Q114, PS-Q115, S-MOT-3.

**G-64 Same idea shown many ways**
- "Train consistently" 6 ways; "strength" 4; "water" 4; "badge" means two things.
- Evidence: lib/quests.js, lib/habits.js, lib/challenges.js, lib/achievements.js,
  lib/ranks.js, content/milestones.py.
- P3. Treatment: research in the pilot, then owner decision.
  Fixed rule: points rework only if friends ask.
- Sources: PS-Q4, PS-Q183, RT-Q4, RT-Q11, RT-Q192, S-STR-5, S-MOT-4, E7.

**G-65 A quest asks for more sessions than the plan**
- Evidence: lib/quests.js:82 three_sessions_week.
- P3. Quests are off for new installs. Treatment: improve existing, later.
- Sources: PS-Q109.

**G-66 Body-size rewards and loss-first copy**
- "Belt notch" (lib/achievements.js:41); "Transformation Elite"
  (content/milestones.py:6); back.eased opens with the loss; "(s)" plurals.
- P3. Treatment: improve existing (copy), later.
- Sources: RT-Q134, RT-Q177, PS-Q108.

**G-67 Records sorted A to Z only**
- P3. Treatment: improve existing (newest first). Later.
- Sources: PS-Q110.

**G-68 Motivation default for eating-disorder answers**
- Quests are off for new installs, but an ED answer does not force it.
- P2. Treatment: research (clinician).
- Sources: RT-Q135, PS-Q101.

---

## 5. Privacy and offline operation

**G-80 Send backup is plain JSON, and nobody is told**
- Now: Send backup works via the share sheet (#304).
- Missing: release users can't set a passphrase, so every sent file is plain:
  weights, gates, pain notes. help.lost.a talks about a passphrase they can't set.
- Evidence: store/autoBackup.js:96-99 sendableBackup; :171 setRecoveryPassphrase
  bails when !canAutoBackup(); lib/flags.js:15 auto_backup release:false;
  en.js:376 help.lost.a. CSV export is also plain.
- P1 (disclosure). P2 (encryption, after the BAK-1 phone test).
- Treatment: build now (copy). Encryption: owner decision, later.
- Sources: PS-Q141, PS-Q150, S-trust-1, xreview-a.

**G-81 Privacy page misses a copy and lists a hidden one**
- Evidence: views/PrivacyPage.jsx, lib/privacy.js PRIVACY_KEYS: no Google-account
  backup row; "Automatic backup: Off" for a feature release users can't find.
- P2. Treatment: build now (copy).
- Sources: PS-Q143, S-trust-2.

**G-82 Store listing and PRIVACY.md over-promise**
- Evidence: docs/play/listing.md:41-42 (automatic backup; "never leaves your
  phone" ignores Google backup); "a meal plan that fits your goal";
  PRIVACY.md:42 lists Internet (removed in the manifest).
- P2. Treatment: build now (docs).
- Sources: RT-Q167, RT-Q183, PS-Q184.

**G-83 New-phone help hides that photos stay behind**
- Evidence: en.js help.newPhone.a; lib/dataFile.js PHOTO_FILE excluded.
- P2. Treatment: build now (copy).
- Sources: PS-Q140, S-trust-2 AC3.

**G-84 "Sent" counted while still in the outbox**
- Evidence: lib/sendBackup.js shareOutcome; en.js send.done.
- P3. Treatment: build now (copy: "check it arrived").
- Sources: PS-Q138, S-trust-2 AC4.

**G-85 Wipe sheet offers a phone-only export**
- Evidence: en.js wipe.export.
- P2. Treatment: build now (link to Send backup).
- Sources: PS-Q50.

**G-86 "Share a copy" can't be read or restored**
- Evidence: views/Settings.jsx:300; lib/dataFile.js toShareCopy.
- P3. Treatment: improve existing (cut). Later.
- Sources: PS-Q148.

**G-87 Safety answers never expire**
- Evidence: screened_on written at lib/safety.js:88, :231, never read.
  Age updates itself (isMinorNow); pregnancy, injury, heart don't.
- P2. Treatment: research (clinician on cadence), then improve existing.
- Sources: PS-Q48, S-JRN-4, xreview-a.

**G-88 Gate wording vs plain backups**
- Evidence: en.js:1191, :2269 "Answers are not saved, only the limits";
  pregnancy_safe maps 1:1 to an answer and travels in plain backups.
- P3. Treatment: owner decision (reword or strip gates from plain exports).
- Sources: RT-Q21.

**G-89 Data edge cases**
- Newer encrypted backup says "damaged" (lib/backupCrypto.js readEncrypted) RT-Q147.
- CSV round trip duplicates workouts (lib/csv.js toCsv vs previewImport) RT-Q148.
- Newest-wins on the wall clock (lib/durable.js pickNewest) RT-Q140.
- Health Connect corrections ignored (lib/health.js mergeWeighIns) RT-Q130, PS-Q152.
- P3. Treatment: improve existing. Later.

---

## 6. Android and technical reliability

**G-100 No phone test recorded**
- Evidence: docs/DEVICE_MATRIX.md lists 6 checks and 6 phones; 0 results recorded.
- Impact: v1.1.50 crashed at every rest; CI could not see it.
- P1 (pilot gate). Treatment: research (run the tests below).
- Sources: RT-Q153, RT-Q168, PS-Q189, P-6.

**G-101 Day 21+ journeys have no e2e**
- Evidence: mobile/e2e/journeys.mjs covers setup, workout, resume, weigh-in,
  restore, gate. Comeback, wrap-up, target check, maintenance are unit-only.
- Impact: a 14-day pilot can't reach them.
- P2. Treatment: build now (tests only, time-travel fixtures).
- Sources: journeys panel (test coverage), xreview-b M1.

**G-102 CSV export fails on Android 8-10**
- Evidence: views/Settings.jsx:261-264; JSON export already falls back
  (lib/sendBackup.js exportWithFallback).
- P3. Treatment: improve existing. Later.
- Sources: RT-Q175.

**G-103 CI gaps**
- Monkey test not in CI, no double-tap or background step (e2e/monkey.mjs) RT-Q174.
- Stats and History speed not measured (e2e/device.mjs) RT-Q161.
- No APK size print (scripts/check-apk.sh) RT-Q163.
- P3. Treatment: improve existing. Later.

**G-104 Today widget clips when shrunk**
- Evidence: android res/xml/widget_today_info.xml minResize 110x70 dp.
- P3. Treatment: improve existing. Later.
- Sources: RT-Q159.

### Phone tests still owed

Run on the pilot phones (A55, Xiaomi/Redmi, Infinix/Tecno; an Android 8-10
phone if one exists). Write each result, dated, into docs/DEVICE_MATRIX.md.

- PT-01 DEVICE_MATRIX steps 1-6 (update over install, reminders, rest buzz locked,
  photo lock, bug report, midnight). RT-Q153, RT-Q168.
- PT-02 BAK-1: Send backup, fresh install, restore; counts match.
  KDF time on the oldest phone. PS-Q31, S-trust-1.
- PT-03 Rest buzz with screen off, Doze, battery Restricted, within 2 s.
  RT-Q79, RT-Q154.
- PT-04 Shade timer: +15, Skip, Pause from shade and app; one notification.
  RT-Q82.
- PT-05 Superset with partner skipped still gives rest (or add a journey).
  RT-Q78.
- PT-06 Time zone change mid-rest and in background. RT-Q36, RT-Q166.
- PT-07 Rotate on Workout and Meals; decide portrait lock. RT-Q44.
- PT-08 Storage full: log a set, kill, reopen. RT-Q138.
- PT-09 Google-account backup restore with a screen lock. PS-Q31.
- PT-10 Reboot with a missed reminder: nothing older than 30 min. RT-Q160.
- PT-11 Widget shows the new day within 30 min of midnight. RT-Q158.
- PT-12 60-min session memory flat on a low-end phone. RT-Q162.
- PT-13 TalkBack: setup, workout, meal tick, backup. RT-Q179, PS-Q135.
- PT-14 Camera denied: Photos and barcode. PS-Q33.
- PT-15 One-handed, left thumb, 360 px. PS-Q34.
- PT-16 Back from a cold-started reminder. RT-Q41.
- PT-17 Auto-backup folder revoked, renamed, full. Only before the flag flips.
  RT-Q150.
- PT-18 Unaided first run by a pilot friend (this is pilot task 1). RT-Q5.

---

## 7. Accessibility and localization

**G-110 Hard-coded English on Meals**
- Evidence: views/Meals.jsx:231-232 ("with these picks", the refeed sentence).
- P2 (blocks Arabic). Treatment: build now (with G-44).
- Sources: RT-Q165.

**G-111 Native strings outside t()**
- Evidence: android TodayWidget.java:154, WeekWidget.java:40-44,
  WaterWidget.java:78-84.
- P3. Treatment: defer until Arabic is scheduled.
- Sources: RT-Q156.

**G-112 Shade timer buttons unlabeled for TalkBack**
- Evidence: android res/layout/notif_timer_big.xml (n_less, n_more, n_pause, n_skip).
- P3. Treatment: improve existing. Later.
- Sources: RT-Q83.

**G-113 Text size stops at 130%**
- Evidence: lib/theme.js:48-57; AppActivity.java:101 setTextZoom(100).
- P3. Treatment: owner decision (a 160% step plus a harness pass).
- Sources: RT-Q44, RT-Q164, PS-Q136.

**G-114 Gym mode promises big buttons it doesn't have**
- Evidence: lib/settingsPages.js:62; styles.css:943-950.
- P3. Treatment: improve existing (drop the words or enlarge). Later.
- Sources: RT-Q84.

**G-115 No Arabic text yet**
- Now: RTL works at 360/390/412 in the harness; strings go through t().
- Missing: Arabic strings, register choice (Egyptian or MSA), bidi isolation
  of typed Latin names.
- P2. Treatment: owner decision (see OWNER_DECISIONS D-08).
- Sources: PS-Q99, PS-Q130, PS-Q131, PRODUCT.md (deferred 19 Nov).

---

## Rejected (see PRODUCT_STORY.md for the log)

Demo mode, ownership center, tone and handedness settings, ingredient-swap
engine, live prices, custom milestones, separate graduation or fundamentals
path, warm-up builder, gym shortlist, new points or ranks, pantry inventory,
energy and enjoyment fields on Finish, another review round before the pilot.
