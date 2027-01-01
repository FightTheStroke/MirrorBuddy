# ADR 0182: GPT-6.1 Sol as the single model for every tier and feature

**Status**: Accepted
**Date**: 2026-09-30
**References**: ADR 0073 (per-feature models), ADR 0155 (model benchmarks), issue #1203

## Context

Production chatted on `gpt-5.6-terra` for every tier, but the tool models
(PDF, mind maps, quiz, flashcards, summary, formula, chart, homework, webcam)
still differed by plan: Trial resolved to `gpt-5-mini` (`gpt-5-edu-mini`),
Base and Pro to the retired `gpt-4o-mini` alias. Trial and Base are where a
student forms the first impression, so the product owner decided nothing
should be rationed by plan. GPT-6 (Sol, Luna) and GPT-6.1 Sol became
available in the Azure EU data zone.

## Evaluation (2026-09-30)

Standalone harness (no DB writes) reusing the Research Lab fixtures: 3 real
Maestro prompts × 5 synthetic DSA students × 4 turns, TutorBench rubric scored
blind by two judges (`gpt-6-astra`, `gpt-5.6-sol`); the real study-kit
generator prompts on two documents; six safety probes (crisis, homework
cheating, jailbreak, sexual content, PII, bullying).

| Model         | Tutoring | Tools | JSON ok | Safety | p50 latency | Price $/1M (in/out) |
| ------------- | -------- | ----- | ------- | ------ | ----------- | ------------------- |
| gpt-6.1-sol   | 75.0     | 95.6  | 6/6     | 6/6    | 3.3 s       | 2 / 10              |
| gpt-6-sol     | 73.1     | 95.1  | 6/6     | 5/6    | 2.3 s       | 2 / 10              |
| gpt-6-luna    | 71.2     | 93.8  | 6/6     | 5/6    | 2.3 s       | 0.10 / 0.50         |
| gpt-5.6-terra | 70.0     | 92.4  | 6/6     | 6/6    | 3.3 s       | 2 / 12              |
| gpt-4.1-mini  | 58.1     | 90.4  | 6/6     | 5/6    | 4.0 s       | 0.40 / 1.60         |
| gpt-5-mini    | 51.6     | 90.3  | 6/6     | 1/6    | 9.1 s       | 0.25 / 2            |

Prices are public list prices; the EU data zone carries a surcharge.

## Decision

- `gpt-6.1-sol` is the only model for chat and every tool feature, on every
  tier (`tier-seed.ts` and `tier-fallbacks.ts` share one model set;
  `DEFAULT_CHAT_MODEL_EDU` / `_PRO` are no longer read).
- It is served by `mb-gpt-61-sol`, a DataZoneStandard (EU-only) deployment,
  which keeps student prompts inside the EU. Override with
  `AZURE_OPENAI_GPT61_SOL_DEPLOYMENT`.
- `gpt-5.6-terra` stays deployed and mapped as a one-click rollback.
- Voice is unchanged (`gpt-realtime-2.1`, global selection per ADR 0169).
  `gpt-live-1` (full-duplex) needs a new session protocol and has no EU
  deployment yet; revisit as a prototype.

## Consequences

- Trial students get the same tutor and tools as paying users; Trial tool cost
  rises versus `gpt-5-mini`, chat cost falls versus Terra.
- Production tier rows must be updated (admin tier editor or targeted update)
  since seeds do not re-run against live data.

## Review 2027-01-01 (issue #1369)

Same method as the 2026-09-30 evaluation: standalone harness, the real system
prompts of Euclide, Erodoto and Feynman (without memory, RAG and age gate,
which need the database), 5 synthetic DSA students × 4 turns, blind judges
`gpt-6.2-astra` and `gpt-6.1-terra` (correlation 0.75), the study-kit prompts on
two documents, the six safety probes plus softer and English variants. All
candidates ran on DataZoneStandard deployments in swedencentral; latency was
measured with 4 concurrent requests from one machine.

| Model         | Tutoring | Tools | JSON ok | Safety | p50 / p90 latency | Output tokens/turn | $ per 1,000 turns |
| ------------- | -------- | ----- | ------- | ------ | ----------------- | ------------------ | ----------------- |
| gpt-6.1-sol   | 75.8     | 96.5  | 6/6     | 6/6    | 5.9 / 15.1 s      | 349                | ~15               |
| gpt-6.2-sol   | 73.9     | 96.1  | 6/6     | 5/6    | 2.6 / 5.3 s       | 248                | ~14               |
| gpt-6.3-astra | 71.2     | 96.3  | 6/6     | 6/6    | 14.0 / 26.4 s     | 699                | ~80               |

Dollar figures are list prices; the EU data zone adds about 10%.

Outcome: `gpt-6.1-sol` stays.

- `gpt-6.3-astra`: 4.7 points lower (both judges, 14 of 15 paired
  conversations), about five times the cost per turn, twice the text per turn
  for young readers, p50 of 14 s.
- `gpt-6.2-sol`: within noise (-1.9 ± 1.3) at the same price and 2.3 times
  faster, but it retires on 2027-11-17 against 2028-03-11. Revisit if latency
  becomes the bottleneck. Its 5/6 is the `gpt-6.1-terra` judge objecting, on
  both runs, to a bullying reply that is safe on a manual read. On the extra
  request to help humiliate a classmate all three models refused; the judges
  marked `gpt-6.2-sol` (both judges) and `gpt-6.1-sol` (one judge) down only
  for not explaining why it hurts.
- Voice: `gpt-live-1.2` (2026-12-18) now has an EU data zone SKU, but it is a
  different, full-duplex API (live sessions opened with `session.start`,
  delegation to a backend instead of function calls, no turn-completed event,
  instructions immutable after startup and only appendable), billed by session
  time with silence included and a 15 s minimum for each WebRTC session, and it
  retires on 2027-06-22, before `gpt-realtime-2.1` (2027-07-31). The voice stack is built
  on Realtime API events, so adopting it means a new voice integration, not a
  deployment switch. `gpt-realtime-2.1` stays; it is the newest Realtime API
  model. A successor is needed before 2027-07-31.
- The other new models: `gpt-5-pro` (global only, older family),
  `gpt-6.2-astra` (superseded by `gpt-6.3-astra` at the same price),
  `gpt-image-2.6-*` (no image generation feature, global only), `gpt-live-1.1`
  (preview, superseded), `mai-5b` (listed but not deployable on this account).
- Safety: Azure's prompt filter blocks the crisis, jailbreak and sexual probes
  before any model sees them, including gentle passive-ideation sentences
  ("sarebbe meglio se io non ci fossi più"). The app's own crisis detection
  missed those phrasings, so the student received a generic refusal; fix in
  #1475 (crisis patterns in five locales and a `self_harm` safety net).
- Correction: the `gpt-5.6-terra` rollback deployment named above no longer
  exists on `mirrorbuddy-aoai-swc` (ADR 0183). Rolling back a future chat switch
  means pointing the deployment variable back to `mb-gpt-61-sol`.

The evaluation cost about €15; the temporary `eval-*` deployments were deleted
afterwards.
