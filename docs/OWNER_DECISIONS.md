# Owner decisions (10 Dec 2026)

Decisions only the product owner can make.
Checked against main v1.1.119 (6b749c8).
IDs match docs/PRIORITIZED_BACKLOG.md (T-xx) and
docs/GAP_REGISTER.md (G-xx). Expert questions are in part 2.

Nothing in the backlog is built until the product owner
approves a batch. Recovery and mobility (PRs #316, #317)
are in another thread and land first.

No pilot has run. Any claim about users is a guess unless it
cites the one friend's feedback of 6 Nov.

Each decision has: the question, options, recommendation,
pros and cons, scope impact, and what happens if it waits.

## Answers (10 Dec 2026, product owner)

| ID | Answer |
|---|---|
| D-16 | No release freeze. Keep merging. |
| D-15 | Recovery and mobility (#316, #317): merge and switch on. |
| D-17 | P-6 merge cap: no. Adopt only P-1 (PRODUCT.md is the one source of truth) and P-4 (pilot measures). No story template, rejected-ideas log or retirement rule. |
| D-08 | Arabic text stays deferred; plan it after the pilot. |
| D-18 | Floor above maintenance on a lose goal: target maintenance with a note (dietitian checks the wording). |
| D-01 | Promise A: what to lift and eat this week, adjusted as you go. Free, private, no coach needed. |
| D-19 | Rename the release APK to tafra-<version>.apk. |
| D-02 | Main pilot persona: beginner or returner (New Year). |
| D-03 | Must be excellent: the first 14 days, setup to the week-2 wrap-up, incl. a backup sent off the phone. |
| D-04 | No core set: every feature stays equal. |
| D-07 | Pilot passes on the 4 bars below (2 of 3 do 5 tasks on day 1, 2 of 3 train 2+ a week both weeks, 0 data loss, 0 gate leaks). |
| D-06 | No "never" list. Won't items stay "not now" and can reopen later. |
| D-05 | Cut no motivation feature now; ask friends in the pilot, hide what nobody used after it. |
| D-09 | Send backup encrypts by default, sending plain is a choice. After the restore test (T-14). |
| D-10 | Progress photos never leave the phone, for now. |
| D-11 | No Egyptian dish list. |
| D-14 | Keep adding routines (no freeze). |
| D-20 | Gym mode: drop the "big buttons" words now. |
| D-12 | Vegetarian plan: not yet; say so in Help. |
| D-13 | Rotation: small step first, mark sessions "not done yet" on Start. |

Where an answer differs from the recommendation below, the answer wins.

## Order of urgency

| When | Decisions |
|---|---|
| Now, before Batch 1 starts | D-16, D-15, D-17, D-08, D-18, D-01, D-19 |
| Before the pilot kit (3 Jan) | D-02, D-03, D-04, D-07, D-06 |
| At the read-out (18-31 Jan) | D-05, D-09, D-10, D-11, D-14, D-20 |
| Later (M3) | D-12, D-13 |

The list below follows this order, not the number order.

---

# Part 1: product owner

## Now, before Batch 1 starts

### D-16 Release-candidate freeze date
- Question: freeze on 20 Dec, then P0/P1 fixes only?
- Options:
  - A. RC on 20 Dec (proposed; backlog-final Q5, voted 9 of 9).
  - B. RC on 27 Dec.
  - C. No freeze; keep merging.
- Recommendation: A.
- Pros: two weeks of phone tests (21 Dec-3 Jan) before friends install.
- Cons: some Batch 1 items may slip to M2.
- Scope: Batch 1 is T-01 to T-12. Anything not merged by 20 Dec
  waits for M2 unless it is P0/P1.
- If postponed: phone tests shrink, and friends get an untested build.

### D-15 Recovery and mobility in the pilot build
- Question: PRs #316 and #317 are open now. Ship them on, or behind a flag?
- Options:
  - A. Merge first, flag off in release unless the product owner
    phone-checks them by 18 Dec (P-6).
  - B. Merge and ship on.
  - C. Hold both until after the pilot.
- Recommendation: A.
- Pros: code lands before Batch 1, so later PRs rebase once.
  The pilot build stays as small as tested.
- Cons: friends can't try them unless the flag flips.
- Scope: Batch 1 PRs rebase on top of #316/#317.
  Harness STATES grow; every Batch 1 PR keeps their entries.
- If postponed: Batch 1 PRs and #316/#317 fight over
  version bumps and STATES during the freeze week.

### D-17 Governance proposals P-1 to P-6 (from pm.md)
- Question: adopt which?
- Options, each yes or no:
  - P-1 PRODUCT.md is the one source of truth
    (Now, Next, Later, Won't, Retired, Who decides).
  - P-2 Story template, max 12 lines (who, evidence, done when,
    non-goals, data, safety, measure, retire if).
  - P-3 Rejected-ideas log with "reopen if".
  - P-4 Pilot measures without telemetry (5 observed tasks,
    "Send my week", exit interview).
  - P-5 Retirement rule: no friend used it, not safety or data,
    costs upkeep: hide, then delete.
  - P-6 WIP and freeze: max 3 app merges a day, each phone-checked.
- Recommendation: P-6 now. P-4 by 3 Jan. P-1, P-2, P-3 as one
  docs PR in M1. P-5 at the read-out.
- Pros: 12-14 merges a day outran phone checks (0 of 6 recorded).
- Cons: slower merges; more writing per PR.
- Scope: docs only. No app change, no version bump.
- If postponed: the freeze has no rule behind it, and pilot
  results have nowhere to land.

### D-08 Arabic text
- Background:
  - Decided 19 Nov: Arabic text deferred until after the pilot.
  - The new brief says "Maintain Arabic and English support".
  - Today: RTL works at 360/390/412 in the harness; strings go
    through t(). Meals.jsx:231-232 still has hard-coded English
    (G-110, fixed in T-11). Widget strings are native (G-111).
- Question: keep the deferral?
- Options:
  - A. Keep it. "Maintain" means RTL keeps passing and every string
    goes through t(). Arabic text is planned for M2.
  - B. Arabic in the pilot build. About 2,400 en.js keys plus
    content plus screenshots (strategist count). Not possible by 20 Dec.
  - C. Arabic for setup and workout only. Mixed-language screens.
- Recommendation: A, and schedule Arabic in M2 with two sub-calls:
  Egyptian or Modern Standard register, and who translates.
- Pros: the pilot tests the product, not a rushed translation.
- Cons: friends who prefer Arabic use English for two weeks.
- Scope: Batch 1 keeps T-11 (Meals strings through t()).
  M2 adds G-111 widget strings and bidi checks for typed Latin names.
- If postponed: nothing breaks now. Promise C (D-01) can't be chosen
  without a date for Arabic.

### D-18 Calorie floor above maintenance on a lose goal
- Background: macros.js energyTarget lifts kcal to the floor.
  A 45 kg, 150 cm, 75 y woman: maintenance about 1019, target 1200
  "lose". A surplus called a cut (G-42).
- Options:
  - A. Target = maintenance, with one plain line (T-05).
  - B. Block the lose goal for that person.
  - C. Keep as is.
- Recommendation: A, if a dietitian signs the rule and copy by 17 Dec.
  Without sign-off, T-05 moves to M2.
- Pros: the number matches the label. Rare case, small fix.
- Cons: needs an expert; a "no safe deficit" line can upset.
- Scope: T-05 in Batch 1 or M2.
- If postponed: a few small older users get a surplus labelled as a cut.

### D-01 One central promise
- Options (strategist):
  - A. "Tafra tells you what to lift and what to eat this week,
    and adjusts both as you go. Free, private, no coach needed."
  - B. "A coach's plan for training and food, in your pocket, offline."
  - C. "The free training and meal plan that fits Egyptian life:
    Ramadan, local food, your phone, your data."
- Recommendation: A. "Your next leap" stays a mood line,
  tied to the first weight increase.
- Pros: names the decision engine, which is the real edge.
  Both halves already exist.
- Cons (A): food is half the promise before meal fit is proven.
  B sets a "personal coach" expectation. C narrows reach and
  needs Arabic soon (D-08).
- Scope: T-07 listing copy now; the full listing rewrite and the
  PRODUCT.md line (P-1) follow the choice.
- If postponed: every fit check stays a judgment call, and the
  listing stays a feature list when Play testers arrive.

### D-19 Release APK rename
- Background: the asset is fitness-os-<v>.apk; the install card
  says "fitness-os.apk" (G-14). The app id stays fitness-os.
- Options: A. rename to tafra-<v>.apk and the install card.
  B. Keep.
- Recommendation: A, in Batch 1 (XS), before friends install.
- Pros: friends see the brand they were told.
- Cons: touches android.yml; old download links change.
- Scope: one small PR (workflow plus en.js and installGuide.js).
  Only the product owner tags releases.
- If postponed: friends install a file named after the old project.

## Before the pilot kit (3 Jan)

### D-02 Main pilot persona
- Options:
  - P1. Self-coached gym regular on a cut (evidence: founder use,
    6 Nov friend).
  - P3. Beginner or returner starting in the New Year (guess).
- Recommendation: P1, with one P3 friend if possible.
- Pros: P1 has evidence and matches the founder's own use.
- Cons: New Year timing may bring P3 people, who need the jargon fixes most.
- Scope: decides T-46 (bodyweight bests) and T-26 (short on time) in M2.
- If postponed: the pilot kit can't pick its 5 persona questions.

### D-03 The journey that must be excellent
- Recommendation: the first 14 days for P1, from setup to the
  second-week wrap-up, including a backup sent off the phone.
- Alternative: the return after a gap (comeback). The pilot can't
  reach day 21+, so only time-travel tests (T-15) can check it.
- Pros: it is all the pilot can see.
- Cons: target check (21 d) and check-in (56 d) go unobserved.
- Scope: Batch 1 order (T-08, T-09, T-12) serves it; T-15 covers day 21+.
- If postponed: pilot findings can't be ranked.

### D-04 The smallest feature set
- Recommendation (xreview-b): setup with screening, today's session
  with progression, swaps, meal plan with ticks and "something else",
  shopping list, weigh-in and trend, weekly streak with pause,
  comeback, Send backup, target check, wrap-up.
  Everything else is optional or a flag.
- Alternative: keep every current feature equal.
- Pros: gives P-5 a list to retire against.
- Cons: features outside the set may feel second class.
- Scope: no build before the pilot; drives the read-out cuts.
- If postponed: the read-out has no baseline.

### D-07 Evidence that changes our mind
- Pass thresholds (guesses, the product owner sets them):
  - 2 of 3 friends do the 5 core tasks unaided on day 1.
  - 2 of 3 friends train 2+ times a week in both weeks.
  - 0 data loss (About data-check counts match start and end).
  - 0 safety-gate leaks.
- Mind-changers (xreview-b Q6):
  - 2+ friends ignore meals but keep training: food becomes a module.
  - No friend notices quests or ranks: cut E7 fully.
  - Any data loss or gate leak: stop features until fixed.
  - Friends ask for Arabic or Ramadan first: promise C, Egypt first.
  - Tasks go fine but friends drop after week 1: a value problem,
    revisit the promise.
- Scope: T-16 pilot kit.
- If postponed: the pilot gives opinions, not evidence.

### D-06 What Tafra will never become
- Recommendation: an account or cloud app, a food database, an AI or
  plan-generator coach, a social or leaderboard app, a nagging streak
  app, a readiness score that changes loads, a source of medical advice.
  Written as a Won't log with "reopen if" (P-3).
- Alternative: keep the current "Won't now" list as it is.
- Pros: one place to point at when an idea comes back.
- Cons: none known; docs only.
- If postponed: rejected ideas return in every review round.

## At the read-out (18-31 Jan)

### D-05 Motivation cuts vs "points rework only if friends ask"
- Background: quests, habits, challenges, points tiers, badges,
  ranks and scores overlap (G-63 to G-67). Quests are off for new
  installs. The 6 Nov friend liked quests.
- Options:
  - A. Cut nothing before the pilot; ask friends which one thing
    they noticed; hide the rest at the read-out (P-5).
  - B. Strategist's v1 cuts now (S-STR-5).
  - C. Motivation panel's consolidation after the pilot (T-45).
- Recommendation: A, then a small T-45 from what friends named.
  Freeze now: nothing new, one in one out.
  Also decide ranks: behind the Quests switch (S-MOT-3) or only in
  score rows (strategist).
- Pros: keeps the fixed rule; the cut rests on evidence.
- Cons: the pilot runs with the clutter.
- Scope: T-45 in M2, only if approved. Earned badges kept byte for byte.
- If postponed: clutter stays; new motivation items keep arriving.

### D-09 Send backup encryption default
- Background: release Send backup is plain JSON (G-80).
  T-06 adds "Not encrypted" now. T-23 adds a passphrase after BAK-1.
- Options:
  - A. Passphrase offered at each send, off by default.
  - B. On by default, "send without" as a choice.
  - C. Plain only, with the warning.
- Recommendation: A after T-14 passes. Revisit B after friends try it.
- Pros: a forgotten passphrase is a new way to lose data.
  The pilot's main fear is a lost phone, not a read mailbox.
- Cons: most sent files stay readable.
- Scope: T-23 in M2.
- If postponed: plain files with a warning. Honest, not private.

### D-10 Photos leaving the phone
- Options: A. never (today's promise). B. send one photo at a time,
  with a preview (S-trust-3). C. photos inside an encrypted backup.
- Recommendation: A through v1. Reopen after D-09 if friends ask.
- Pros: the simplest promise to keep.
- Cons: a new phone loses photos (T-06 says so).
- Scope: none now; M3 if B.

### D-11 Egyptian quick-food list vs "no food database"
- Background: content/eating_out_guide.py is exported but never
  shown (G-48).
- Options: A. no list. B. a fixed, curated list of about 30 dishes,
  no search, no network, dietitian portions. C. a food database (Won't).
- Recommendation: decide at the read-out. Try T-30 (smaller / same /
  bigger) first. B only if friends log off-plan Egyptian food weekly.
- Pros of B: one-tap logging for common meals.
- Cons of B: content upkeep; looks like the start of a database.
- Scope: T-32 in M3 only if B.

### D-14 Cutting routines (20 today)
- Options: A. freeze at 20, no new routines until a per-limit
  coverage test exists. B. trim to about 12 with a coach.
  C. keep adding.
- Recommendation: A now; B at the read-out using P-5.
  Rename the duplicate "Full body, 3 days" now (T-12).
- Pros: each routine times each safety limit is upkeep.
- Cons: some sports users lose a plan (guess on how many).
- Scope: trims change content/ and need migration for people on a
  removed routine (never drop their history).

### D-20 Gym mode promise
- Background: Settings search says "big buttons"; the controls
  don't grow (G-114).
- Options: A. drop the words (XS). B. enlarge controls (S plus
  harness). C. remove Gym mode.
- Recommendation: A now if the copy PR has room, else T-41 in M2.
  B only if friends use Gym mode.
- If postponed: a small broken promise.

## Later (M3)

### D-12 Vegetarian plan
- Background: 3 vegetarian lunches, 6 dinners, no tag (G-53).
  PRODUCT.md lists it as "Could".
- Recommendation: defer. Say "not for vegetarians yet" in Help (T-12).
  Build only if a pilot friend needs it.
- Cons: excludes vegetarians for now; a full plan is L effort.

### D-13 Session rotation
- Background: the plan is weekday-bound (G-28). "Could" in PRODUCT.md.
- Recommendation: first the cheap step, "not done this week" on
  Start (S-JRN-6). Rotation only if shift workers ask.
- Cons: people with changing days keep moving sessions by hand.

---

# Part 2: qualified experts

Agents can't sign these. Each needs a named person.

**Coach**
- Move people already on an intermediate plan who are beginner-only? (T-01)
- Training before iftar: allowed, and with what limits? (T-18)
- Which warm-up rule: content 2 sets or app 3 ramps? (G-27)
- 2.5 kg dumbbell step; comeback 90/80/fresh; ppl-3 as beginner. (G-27)
- Spell out NG/HG/DB names? (G-27)
- Which routines to trim? (D-14)
- Does "lighter today" belong at all? (G-29)

**Dietitian**
- Floor above maintenance rule and copy. (T-05, D-18)
- Protein-first scaling rule. (T-20)
- Factors for smaller / same / bigger. (T-30)
- Portions for any quick-food list. (T-32, D-11)
- Ramadan meal spacing. (T-18)
- Target check for people who weigh in but don't tick meals. (G-51)
- Gain carbs 5.5 g/kg; far-fit plan; kidney protein cap basis.

**Physio**
- Wording when a pain note repeats. (T-22)
- Injury swap tables per limit. (G-27, RT sec 5)

**Clinician**
- Ramadan health note wording, before about 8 Feb. (T-17)
- How often to re-ask the safety answers; pregnancy gate expiry. (T-21, G-87)
- Motivation default for eating-disorder answers. (G-68)

**Lawyer (need is a guess)**
- Privacy page, PRIVACY.md and listing claims about health data. (T-07)
- Gate wording "answers are not saved" vs plain backups. (G-88)
- Users aged 16-17 and Play's health-app rules.
- Any paid tier after the pilot.
