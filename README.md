# The Community Festival Live: Year 2 · Level 2 Language & Communication EOS

A gamified End of Skill assessment: 3 stops (milestones), 6 tasks each, 18 in all.
The learner joins **Maya**, the festival coordinator, as a member of the communication crew
(story from `Input/L2_LC_Story.docx` and `L2_LC_Summary.docx`).
Built on the Y1 L2 reference project (`Sample/`): same header, footer, scoring engine, drag kit and navigation.

## Run it
Open `index.html`, or serve the folder (`python -m http.server 8766`). No build step. 1280 × 720 stage, scaled to fit.
Reviewer switches: `?task=N` (jump to task 1–18), `?fast=1` (question clips at 8×), `?qa=1` (LMS payload button on the report).

## Source
Questions: Google Sheet **Y2_LC_BOS_EOS**, tab **L2_LC**, the 18 **EoS** rows (all *Signed off*), in `js/content.js`.
Stems, options and answer keys are the sheet's. Two stray closing quotes on L2LC02 Q1's options were dropped.
Intro / outro lines come from the sheet's EOS scripts (`narration.js`).

## Question audio and loading bar
- Each task reads out **the question and a one-line task** (`vo/L2LC-EOS-NN.mp3`). **Options are not voiced.**
- Options are on screen during the clip, but nothing can be tapped or dragged, and Next is off, until the clip ends.
- The footer loading bar follows the clip's real length, so replacing a clip needs no code change.
- Muting silences the clip but does not shorten the wait. "Hear it again" replays without re-locking.

## Tasks
| # | Stop | Task | Activity | Sheet item | RUAH |
|---|---|---|---|---|---|
| 1 | Team Communication Hub | Listening Console | Queue a behaviour card in the console's Next-action slot | L2LC01 Q1 | R |
| 2 | | Discussion Replay | Tag Sam's summary in the replay | L2LC01 Q2 | A |
| 3 | | Debate Repair | Send a coaching card over Mia's coach radio | L2LC01 Q3 | H |
| 4 | | Friend Chat | Send a draft to a teammate's phone | L2LC02 Q1 | R |
| 5 | | Email Sign-off | Drop a closing on the email draft | L2LC02 Q2 | A |
| 6 | | Tone Diagnostic | Run a finding through the tone scanner | L2LC02 Q3 | H |
| 7 | Visitor Information Centre | Guide Launch | Fix a mission plate on the visitor guide | L2LC03 Q1 | R |
| 8 | | Food Trail | Load a content crate into the food panel | L2LC03 Q2 | A |
| 9 | | Phrase Helper | Put a reaction in the visitor's thought bubble | L2LC03 Q3 | H |
| 10 | | Action Button | Plug the cable into a result socket | L2LC04 Q1 | R |
| 11 | | Lost Book Alert | Build the first block of an announcement | L2LC04 Q2 | A |
| 12 | | Clean Festival PSA | Fit the missing puzzle piece in the poster | L2LC04 Q3 | H |
| 13 | Live Broadcast Arena | Commentary Mixer | Load a preset cartridge into the deck | L2LC05 Q1 | R |
| 14 | | Goal Replay | Plant a review flag on an issue | L2LC05 Q2 | A |
| 15 | | Final Minute | Set the audience reaction on the meter | L2LC05 Q3 | H |
| 16 | | Speech Mixer | Send an effect card to the audience speaker | L2LC06 Q1 | R |
| 17 | | Science Fair Response | Fill Step 1 of an answer plan | L2LC06 Q2 | A |
| 18 | | Presenter Review | Fill the audience's thought cloud | L2LC06 Q3 | H |

All 18 sheet items are single-answer MCQ (no sequence rows), so the arrangement feel comes from slots, queues, plans and lanes, each recording one answer.
Every drag has a tap alternative; keyboard focus works on all pieces.

## Scoring
Rank Points by thinking level, 4 / 6 / 10, 120 in all. Bands Gold 85 / Silver 70 / Bronze 50 / Explorer.
No right / wrong feedback until the report. Tokens are for finishing a stop. (The Story doc proposes 1 point per task, pending approval: change `weightsByThinkingLevel` in `js/content.js` to switch.)

## Before going live
- **Voice-over clips are placeholders** (Windows voice *Microsoft Zira*, regenerate with `ArtRaw/_make_vo.ps1`). Replace with studio recordings under the same names.
- `LMSAdapter.submit` in `js/assessment.js` is a stub.
- Confirm the point scheme with the content owners.

## Art
Generated with Codex (prompts and raw PNGs in `../ArtRaw/`), converted with `ArtRaw/_convert.py`.
