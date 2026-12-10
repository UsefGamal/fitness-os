# Product story (10 Dec 2026)

Main v1.1.119. No pilot yet: user claims are guesses unless
they cite the 6 Nov friend or the founder's own use.
IDs: G-xx gaps, T-xx tasks, D-xx owner decisions.

## Narrative

Tafra is for people who train alone, with no coach, and want
the small weekly calls made for them: what to lift and at what
weight, what to eat, what to buy, when to change calories.

Free apps log lifts (Hevy, Strong) or count food. Apps that tell
you what to do next cost coach money, need an account and send
body data to a server.

Tafra puts a vetted routine, a high-protein meal plan built for
Egyptian kitchens and weekly coach-style calls in one free app
that never leaves the phone. It knows Ramadan, Cairo time and
mid-range Androids. Open it, do the one thing it says, close it.

Proposed promise (D-01, option A): "Tafra tells you what to lift
and what to eat this week, and adjusts both as you go. Free,
private, no coach needed."

## Personas and situations

| | Persona | Trigger | Basis |
|---|---|---|---|
| P1 | Gym regular on a cut | "What do I lift today?" | Evidence (founder, friend) |
| P2 | Plan-chooser | Today's session doesn't suit | Evidence (6 Nov friend) |
| P3 | Beginner or returner | New Year, long break | Guess |
| P4 | Time-squeezed, home | 25 free minutes | Guess |
| P5 | Ramadan faster | First fast, ~8 Feb | Guess (strong cultural base) |
| P6 | Gated or weight-neutral | Screening, body nudge | Guess (gates exist) |

Pilot persona: P1 recommended (D-02).
Not served on purpose: wants a coach, food search, profiles, pounds.

## Jobs to be done

| Job | Today |
|---|---|
| J1 Today's session, logged fast | Met |
| J2 Eat to my goal without counting | Partly: one base plan |
| J3 Show progress honestly | Met; copy overclaims (G-60) |
| J4 Get back after a gap | Met (comeback) |
| J5 Fit my week and season | Partly: Ramadan slot (G-46) |
| J6 Train around a limit | Partly: gate leak (G-20) |
| J7 Keep my data if the phone dies | Met; plain file (G-80) |
| J8 Low-energy day, not quitting | Missing (G-29) |

## Journey map

| Stage | State | Main gap |
|---|---|---|
| First launch | Works | Long: setup, tour, welcome, card |
| First value | Weak | "Still time today?" on day 0 (G-03) |
| Repeat use | Works | Pain note goes nowhere (G-21) |
| Progress review | Weak | Five places, three pages (G-08) |
| Interruption, return | Weak | Pause only pauses the streak (G-09) |
| Goal transition | Weak | Gain goal has no next step (G-13) |
| Leaving | Works | Wipe offers a phone-only export (G-85) |

The pilot is 14 days: it can't reach day 21+ (target check,
check-in). Time-travel tests cover those (T-15).

## Epics (from cross-review B)

| Epic | Outcome | Tasks |
|---|---|---|
| E1 Safe by default | No gated person sees what they were shielded from | T-01 to T-05, T-17, T-21, T-22 |
| E2 Your data survives you | Lost phone costs nothing; no unknown readable copy | T-06, T-07, T-14, T-23, T-43 |
| E3 First two weeks land | 5 core tasks unaided; 2 sessions a week | T-08, T-09, T-12, T-16 |
| E4 Tafra makes the call | User can name this week's one change | T-10, T-25 |
| E5 Life happens | Illness, travel, Ramadan don't break the plan | T-18, T-24, T-26 |
| E6 Food that fits real days | Off-plan meal in one tap; portions fit | T-20, T-30 to T-33 |
| E7 One calm motivation layer | One streak, honest records | T-45, T-46 (D-05) |

## Opportunity portfolio

Scores from cross-review B: 9 criteria, 1-5 each, max 45
(value, evidence, reach, frequency, difference, cheapness,
safety, privacy, low upkeep).

| # | Opportunity | Score | When |
|---|---|---|---|
| O1 | Gate integrity fixes | 37 | Batch 1 |
| O2 | Send backup disclosed, then encrypted | 37 | Batch 1 copy, M2 |
| O4 | Honest promise copy | 34 | Batch 1 |
| O3 | Calm first 14 days | 32 | Batch 1 |
| O5 | One weekly call (in wrap-up) | 29 | M2 |
| O6 | Pain note leads somewhere | 29 | M2 |
| O7 | Life-happens controls, Ramadan | 29 | Read-out, M2 |
| O9 | One calm motivation layer | 29 | After pilot, D-05 |
| O8 | Number-free off-plan logging | 27 | M2, M3 |
| O10 | Short on time | 22 | Only with evidence |

## Rejected ideas log

Decided 10 Dec 2026 (every row).

| Idea | Reason | Reopen if |
|---|---|---|
| Demo mode | Can mix demo and real data | A safe sandbox store exists |
| Ownership center | Data and Privacy pages cover it | Friends can't find their data |
| Tone setting | No evidence | 2+ friends ask |
| Handedness setting | No evidence | One-handed test (PT-15) fails |
| Ingredient-swap engine | Upkeep, safety paths | Dietitian sets fixed swaps |
| Live prices | Needs a network | Never while offline-only |
| Custom milestones | Overlaps records, badges | Motivation is cut to one layer |
| Graduation or fundamentals path | Starter and check-in cover it | Plan finishers ask |
| Warm-up builder | Warm-up ramps exist | Coach finds them wrong |
| Gym shortlist | Equipment presets cover it | Crowded-gym swaps fail often |
| New points or ranks | One in, one out | Friends ask (fixed rule) |
| Pantry inventory | High daily upkeep | Never planned |
| Energy and enjoyment on Finish | More taps, little use | Wrap-up "how did it feel" fails |
| "This week's call" on Home | Breaks the one-card rule | Wrap-up version is missed |
| Stored free-text "why" (S-MOT-5) | New data for little gain | Friends write notes anyway |
| More review rounds pre-pilot | Next input is the pilot | Pilot can't run |
