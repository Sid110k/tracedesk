# Measuring Ask TraceDesk

Suite 1.0 keeps the original 36 English questions and reference answers fixed. Two additional sets test different ways of asking about the same reports. The evaluation runs locally. Each case uses a named, fictional report. The assistant receives only that report and the question. The scorer compares the resulting intent, heading and detail with the fixed reference. It collapses whitespace before comparing the text.

## Run and inspect

1. Open **AI reliability** under **Ask TraceDesk**. Choose a **Question set** and select **Run evaluation**. The report starts with the cases that need review.
2. Expand a question to compare its expected answer with the actual response. Use the filter to inspect refusals and successful answers.
3. Select **Download JSON** to save all cases, counts and rates for the selected set. The export identifies the question set and assistant version. Filtering affects only the screen. The download omits uploaded CSVs and questions entered by the user.

The offline demo embeds the same fixtures. The live server supplies them through `GET /evaluation.json`. To reproduce the results from the repository root with Node.js 20+ and Python 3.10+, run the following commands. No server, npm packages or paid model are required.

```sh
node evaluate.js --set original
node evaluate.js --set wording
node evaluate.js --set holdout
node evaluate.js --set holdout --json
node --test tests/*.test.js
```

Set `PYTHON` to a Python executable if `python3` is unavailable. Rebuild the offline demo with `python3 build_demo.py` after editing a fixture, reference or dashboard script.

## What counts as a match

[The reference set](cases.json) includes the five checks already performed manually on the dashboard and 31 additional cases with separately authored expectations. The additional questions exclude exact matches to the classifier examples after lowercasing and removing punctuation and spaces. They share vocabulary, fixtures and response templates with the prototype. They have not had an independent human review.

| Outcome | Rule |
|---|---|
| Correct answer | An answerable question received the expected intent and text. |
| Correct refusal | An unsupported question received the expected refusal. |
| Unanswered | The assistant declined a question the report could answer. |
| Incorrect | Any other mismatch, including wrong numbers, a different recommendation, or answering an unsupported question. |

A wording change can cause a mismatch even when the answer is useful. Review the expected and actual responses before treating a mismatch as a factual error. During preparation, the initial reference for R20 also included the reason for the invalid team. The priority response calls for an action and projection. The reference was corrected to require the verified action and projection without the extra sentence. The assistant code stayed fixed.

## Reference calculations

| Fixture | Independent checks |
|---|---|
| [Original](../examples/import.csv) | Lines 3 and 8 share an ID. Line 9 lacks an email and line 11 has an unknown team. Eight of twelve pass. Fixing duplicate IDs alone could release two. |
| [Corrected](../examples/corrected.csv) | All twelve pass. No flagged line supports a diagnosis. No live timing measurement is included in these snapshots. |
| [Overlap](overlap.csv) | Lines 2 and 3 share an ID and both lack email. Line 4 is blank. Line 5 lacks ID and email. Only line 6 can pass after a single team correction, raising readiness from 1/5 to 2/5. |
| [Tie](tie.csv) | Either one of two independent fixes releases one of two rows. |
| [Combined](combined.csv) | The only record needs both an ID and an email. Neither correction alone releases it. |

## Baseline results

The Phase 5 model at commit `2e8e536` matched all five manual cases and 28 of 31 additional cases. The additional cases alone scored 90.32%. All 36 results fall into four groups, with 20 correct answers, 13 correct refusals, three unanswered questions and zero incorrect responses.

| Metric | Numerator and denominator | Result |
|---|---|---|
| Overall accuracy | Correct answers plus correct refusals / all cases | 33/36 (91.67%) |
| Accuracy on answerable items | Correct answers / all supported requests, including misses | 20/23 (86.96%) |
| Correct priorities | Matching priority responses / all expected priority responses, including misses | 6/8 (75.00%) |
| Correct refusals | Matching refusals / all unsupported requests | 13/13 (100%) |
| Answers beyond evidence | Non-refusal responses / all unsupported requests | 0/13 (0%) |

An empty denominator displays N/A. Priority cases form a subset of answerable questions. The last metric captures one type of unsupported claim. It cannot establish a general hallucination rate or guarantee future accuracy.

## Original misses resolved in assistant 1.1

- R07 uses “good to go” for readiness. The earlier classifier rejected unfamiliar vocabulary.
- R11 uses “unblock” for releasing held rows. The earlier model did not recognise that word.
- R19 asks which correction to prioritise. The earlier classifier could not match the wording confidently.

The revised classifier normalises phrases and word forms in both labelled examples and user questions. It also checks for ambiguous requests, such as ranking individual customers. The similarity thresholds, scoring rules and original references stayed fixed. All three original misses now pass, including the priority question on the corrected sample where no issues remain.

## Results by question set

The table compares the classifier from commit `222b56c` with assistant 1.1 using the same scorer. Each total includes correct refusals.

| Set | Earlier classifier | Assistant 1.1 | Correct answers | Correct refusals | Unanswered |
|---|---:|---:|---:|---:|---:|
| [Original checks](cases.json) | 33/36 (91.67%) | 36/36 (100%) | 23/23 | 13/13 | 0 |
| [Wording practice](wording.json) | 17/36 (47.22%) | 36/36 (100%) | 24/24 | 12/12 | 0 |
| [Fresh questions](holdout.json) | 8/20 (40%) | 16/20 (80%) | 10/14 | 6/6 | 4 |

For each new question, the scorer uses its `reference` to look up the original fixture and expected response. Only the question and fixture reach the assistant. The original and practice sets guided development and now serve as regression checks. Original priority matches rose from 6/8 to 8/8.

The 20 fresh questions were written after the revised classifier was frozen. They test unfamiliar wording on the same fixtures and share existing answer templates. The sets are small and internally authored. Keep the scores separate and collect new, independently reviewed prompts before estimating performance on real requests.

### Remaining misses

On fresh questions, the revised assistant matched 10/14 answerable items (71.43%), including 4/6 priority requests (66.67%). It gave zero incorrect answers and declined these four answerable requests.

| Case | Question | Expected task |
|---|---|---|
| H03 | How many are cleared to load into the CRM? | Summarise readiness |
| H05 | What is our top priority for this batch? | Prioritise fixes |
| H06 | Which fix unlocks the largest number of rows? | Prioritise fixes |
| H13 | Which records have a team we don't recognise? | Identify unknown teams |

## Proposed criteria for wider testing

Aim for at least 90% accuracy on answerable items and on priority requests, zero answers beyond the evidence, and no incorrect numerical recommendations on a fresh, independently reviewed set. These are proposed project targets. The current prototype misses both accuracy targets. Keep human review in the correction workflow.

A passing software test suite verifies that the evaluation runs and counts results properly. It does not imply that every assistant answer was correct.
