# Implementation roadmap (10 Dec 2026)

Checked against main v1.1.119 (6b749c8).
Tasks are T-xx from docs/PRIORITIZED_BACKLOG.md.
Decisions are D-xx from docs/OWNER_DECISIONS.md.
Gaps are G-xx from docs/GAP_REGISTER.md.

## Two rules first

1. Nothing is built until the product owner approves a batch.
   This page is a plan, not a go.
2. Recovery and mobility (PRs #316, #317) are in another thread.
   They land first. Every Batch 1 PR rebases on them and keeps
   their harness STATES entries. In the release they stay flag-off
   unless phone-checked by 18 Dec (D-15).

Effort: XS under 2 h, S half a day, M 1-3 days (agent time,
plus the product owner's phone check). All efforts are estimates.

## At a glance

| Phase | Dates | What |
|---|---|---|
| M1 Batch 1 | approval to 20 Dec | small fixes, then the RC |
| M1 Phone tests | 21 Dec-3 Jan | real phones, restore, pilot kit |
| M1 Pilot | 4-17 Jan | friends use it; P0/P1 fixes only |
| M1 Read-out | 18-31 Jan | decide cuts, Ramadan before ~8 Feb |
| M2 | Feb-Mar (guess) | post-pilot work, chosen by evidence |
| M3 | later | experiments, each needs evidence first |

---

# M1 "Pilot-safe first fortnight" (now to 31 Jan)

Outcome (thresholds are guesses; the product owner sets them, D-07):
- 2 of 3 friends do the 5 core tasks unaided on day 1:
  setup, log a workout, tick meals, weigh in, send a backup off the phone.
- 2 of 3 friends train 2+ times a week in both pilot weeks.
- 0 data loss. 0 safety-gate leaks.

## Batch 1: build-now fixes (before the 20 Dec RC)

Objective: close the safety holes and honesty gaps a friend
could hit in the first two weeks. Fixes only, no new features.

Tasks, in merge order (one PR each unless grouped):
1. T-01 Beginner-only gate at every routine picker (S)
2. T-02 "Something else" sheet respects Hide calories (XS)
3. T-03 No photo nudge when weight is hidden or off (XS)
4. T-04 No plan-default kcal shown as "your" target (XS)
5. T-06 + T-07 Backup and privacy honesty, one PR (XS + XS)
6. T-08 Calm day 0 (XS-S)
7. T-09 Sheets keep what you typed (S)
8. T-10 + T-11 + T-12 One copy PR (XS each)
9. T-05 Calorie floor at maintenance (S), only with dietitian sign-off
10. D-19 APK rename (XS), if approved

Safety PRs (1-4) are never bundled with polish.

Dependencies:
- D-16 (freeze date), D-15 (flag), D-17 P-6 (max 3 merges a day).
- D-08 confirms the Arabic deferral; T-11 still moves
  Meals.jsx:231-232 into en.js either way.
- D-18 and a dietitian for T-05. No sign-off by 17 Dec: T-05 moves to M2.
- D-01 for the listing line in T-07 (the meal-plan line ships either way).
- T-01: a coach answers migration later; Batch 1 only stops new offers.

Definition of done (each PR):
- Unit test beside the helper; harness STATES entry for every
  screen, sheet or state touched.
- `npm run check`, `npm run e2e`, `pytest` pass in the session.
- Screenshots at 360 and 412 px, dark and light, bars on, plus open sheets.
- Version bump and a whatsNewNotes.js entry; PR ends with a Phone check.
- No open P0/P1 at the RC.

Risks:
- About 10 PRs in 8 working days with serial version bumps.
  Merge order above keeps rebases small.
- #316/#317 slip: Batch 1 waits, or they go to M2 (owner call).
- Copy PR grows: cap it at the T-10/11/12 bullets.

Effort: about 4-6 agent days plus one phone check per PR.

## Phone tests and pilot prep (21 Dec-3 Jan)

Objective: prove the RC on real phones and get the pilot kit out.

Tasks:
- T-13 Phone tests PT-01 to PT-17 on the A55, a Xiaomi/Redmi and an
  Infinix/Tecno. Results dated in docs/DEVICE_MATRIX.md.
- T-14 BAK-1: Send backup, fresh install, restore, on two phones.
  Note the KDF time on the oldest phone (feeds D-09).
- T-15 Time-travel journeys: comeback 7/14/28 days, wrap-up,
  target check at 21 days, maintenance (tests only).
- T-16 Pilot kit sent by 3 Jan (P-4).
- Docs PR for P-1, P-2, P-3 (no app change), if D-17 approves.

Dependencies: the RC build. D-02, D-03, D-04, D-07 for the kit.

Definition of done:
- DEVICE_MATRIX has a pass or fail per phone per step.
- BAK-1 counts match on Xiaomi and Infinix.
- T-15 journeys run in `npm run e2e:journeys` at 360 px, Cairo time.
- Kit sent; thresholds written down.

Risks:
- A P0/P1 found here: fix it, re-cut the RC, re-run the failed tests.
- Holidays: fewer phone hours. The product owner may need to
  borrow the Infinix/Tecno.
- T-15 is tests-only, so it doesn't bump the version.

Effort: T-13 M (human time), T-14 S, T-15 S-M, T-16 S.

## Pilot (4-17 Jan)

Objective: watch 2-3 friends use the real build for two weeks.

Tasks:
- Day 1: 5 observed tasks (time, wrong taps, questions asked).
- Sundays: "Send my week" from each friend.
- Read About data-check counts at the start.
- Fix P0 and P1 only. Everything else goes on a list.

Dependencies: T-16 kit. RC installed on each friend's phone.

Definition of done: both weeks run; every P0/P1 found is fixed
or written up; the list of other findings exists.

Risks:
- 2-3 friends is a small sample; treat results as signals.
- A friend drops for life reasons, not the app: ask, don't guess.
- Temptation to ship features mid-pilot. The freeze holds.

Effort: owner time. Fixes as needed.

## Read-out (18-31 Jan), incl. Ramadan before ~8 Feb

Objective: turn the pilot into decisions, and get Ramadan safe.

Tasks:
- 15-minute exit interviews; data-check counts at the end.
- Score the pilot against D-07.
- Apply P-5: list features no friend used or named.
- Decide D-05, D-09, D-10, D-11, D-14, D-20.
- Pick M2 from the backlog using the evidence.
- Ramadan, to ship before about 8 Feb:
  - T-17 Ramadan health note (XS, clinician wording).
  - T-18 Ramadan meal spacing and training slot (S-M,
    dietitian and coach), or only the spacing if the coach is late.

Dependencies: pilot done; clinician for T-17; coach and dietitian for T-18.

Definition of done:
- A one-page read-out with pass/fail per threshold.
- PRODUCT.md Now / Next / Won't updated (P-1).
- T-17 merged and phone-checked before about 8 Feb.

Risks:
- Ramadan date shifts by a day; ship by 5 Feb to be safe.
- No clinician wording in time: T-17 ships a plain "check with your
  doctor" line the product owner approves, or waits (owner call).

Effort: T-17 XS, T-18 S-M, read-out about 2 days of owner time.

---

# M2 After the pilot (Feb-Mar, guess)

Objective: fix what the pilot showed, then make the weekly
decision engine visible. One batch at a time, each approved.

Likely tasks (final pick at the read-out):
- Safety and data: T-20 protein-first scaling (M, dietitian),
  T-21 safety re-check (S, clinician), T-22 pain note (S, physio),
  T-23 passphrase on Send (M, after T-14 and D-09).
- Core journey: T-24 pause week quiets reminders (S),
  T-25 weekly adjust in the wrap-up (M), T-27 routine cards (S).
- Nutrition: T-30 number-free "something else" (M), T-31, T-33.
- Android: T-34 to T-37.
- UX, a11y, l10n: T-38 to T-44. Arabic planning (D-08).
- Motivation: T-45 only if D-05 approves; T-46 if D-02 brings in home trainees.
- Only with evidence: T-26 short on time.

Dependencies: D-02, D-05, D-08, D-09 and the expert answers
in OWNER_DECISIONS part 2.

Definition of done: as Batch 1, plus each batch includes at
least one cut (P-5) and updates PRODUCT.md.

Risks: scope creep back to 12+ merges a day. P-6 stays on.
Expert answers arrive late: those tasks wait, others go ahead.

Effort: about 3-5 weeks of agent time across batches (guess).

# M3 Later and experiments

Objective: test ideas only when evidence or a decision asks for them.

Candidates (one line each in the backlog):
- "Not done this week" on Start, then session rotation (D-13).
- "Lighter today", no score (G-29).
- Coach or physio report, fields off by default.
- Send one progress photo at a time (only if D-10 says yes).
- Vegetarian week (D-12). Batch cook (S-NUT-5).
- Egyptian quick foods (T-32, only if D-11 says yes).
- Chart marks for paused, recovery and Ramadan weeks.
- Arabic text (D-08), if not done in M2.
- Label capture with the camera. Automatic folder backup
  in release (after PT-17). Biometric app lock.

Dependencies: each item names its decision or evidence first.
Definition of done: same gates as every app PR.
Risk: M3 turning into a feature list. Each item needs a
"reopen if" met before it is picked.
