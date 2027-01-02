# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- Voice: the welcome narration now uses a newer speech model, because the previous one is retired on 20 January. The new model is told to read the text exactly as written, so it speaks the sentence instead of answering it. The last welcome sentence no longer says the child's name aloud, so no personal data reaches this model, which Azure only offers outside the EU data zone.

## [0.45.10] - 2027-01-01

- Privacy: the remaining safety-filter log lines (manipulation attempts, dangerous science questions, cleaned-up or biased replies) no longer include the visitor's internet address.

## [0.45.9] - 2027-01-01

- Safety: when a student writes, in any of the five languages, that they would rather not be here, the tutor now recognises it and answers with the crisis support message instead of a refusal, and the same safety alerts as for other crisis messages reach the adults who oversee safety.
- Safety: the crisis support message is now in the student's language, with helplines checked against official sources for the UK, Ireland, France, Switzerland, Germany, Austria and Spain; the email to parents no longer lists US numbers.
- Privacy: the log lines written when the content filter blocks a message, or when the AI provider blocks it for self-harm, no longer include the visitor's internet address.

## [0.45.8] - 2026-12-31

- Privacy: error reports no longer include the visitor's internet address, which one hosting header still carried despite the 0.45.4 note. Only a short list of harmless request headers is now sent with an error report, and two expected rejections (an unauthorised health check and a mind map request without a login) no longer raise warnings.
- Privacy: session recording in the error-reporting tool is switched off; the privacy notice promised it only with explicit consent, and no recordings had been stored.
- Privacy: the privacy notice now says what error reporting really does: Sentry stores error reports in the United States under its data processing agreement and the EU standard contractual clauses, and they include a pseudonymous user identifier and the plan type. The earlier text wrongly said they stayed on European servers and contained no personal data.
- Security: updated third-party components (HTML sanitizing, charts, markdown preview, database and build tools) to versions that fix the known security advisories.

## [0.45.7] - 2026-12-17

- No user-facing changes recorded.

## [0.45.6] - 2026-12-17

- Accessibility: mind maps now use the current version of their drawing library, and keyboard use was rebuilt on it: arrow keys move between ideas, Enter or Space opens and closes a branch (with Ctrl or Cmd, the whole branch), and screen readers announce each idea's level and position. Saved maps keep their text and colours; formatting typed as raw HTML inside an idea is now shown as plain text.
- Security: build tools updated to fix newly published vulnerabilities, including a critical one; nothing changes in how the app behaves.
- Reliability: a new update no longer interrupts the previous one while it is being checked and published, and 11 automated checks that used to be skipped now run on every change.

## [0.45.5] - 2026-12-15

- Privacy: performance traces no longer include the text of students' messages or the tutor's replies, only technical details such as the model and token counts. This text had been attached to AI request traces; since 0.45.4 every request was traced, so it reached the error-reporting service far more often.
- Reliability: error reporting no longer records the hosting platform's automatic health pings, and only 5% of requests are traced, which brings the volume of trace data back to about what it was before the 0.45.4 update. Every error is still reported. Nothing changes in how the app behaves.

## [0.45.4] - 2026-12-15

- Privacy: error reporting moves to a newer version and is explicitly set not to collect IP addresses, cookies, request contents or AI conversations. Error reports still carry an internal user ID and plan type to help diagnose problems. Outdated monitoring components were replaced. Nothing changes in how the app behaves.

## [0.45.3] - 2026-12-15

- No user-facing changes recorded.

## [0.45.2] - 2026-12-15

- Accessibility: every page now passes the full accessibility check with no exceptions, including colour contrast and the homework page. Controls whose visible label differed from their spoken name were fixed, so screen-reader and voice-control users hear and say the same words.
- Reliability: the pricing page and the maintenance notice are always read fresh from the server, and the browser tests that sometimes passed only on a second try were fixed at the cause. Nothing else changes in how the app behaves.

## [0.45.1] - 2026-12-13

- Reliability: error reports produced by crawlers that are not browsers are no longer recorded as app errors, and an offline-mode check that cannot fail in a real browser no longer raises an alert, so real problems for students stand out.

## [0.45.0] - 2026-12-10

- Security: login is protected against cross-site requests and authentication endpoints accept only JSON; two unused, unauthenticated endpoints that exposed paid AI and search services were removed.
- Accessibility: the level-up celebration can be dismissed with the keyboard, editable titles and sections use real buttons, focus moves correctly in dialogs, and two missing translated texts now appear.
- Quality: the project's own lint rules check the app again (268 hidden findings fixed), recurring flaky browser tests fixed and now named in release evidence, CI tooling updated with stricter dependency checks, and the page performance check actually runs.

## [0.44.13] - 2026-12-10

- Resolved every known dependency advisory (0 at every severity) and removed lint, package-manager and test-runner warnings; no user-facing behaviour change.

## [0.44.12] - 2026-12-10

- Updated sanitization and dependency security fixes while preserving native build download integrity.

## [0.44.11] - 2026-12-09

- No user-facing changes recorded.

## [0.44.10] - 2026-11-29

- No user-facing changes recorded.

## [0.44.9] - 2026-11-24

- No user-facing changes recorded.

## [0.44.8] - 2026-11-19

- No user-facing changes recorded.

## [0.44.7] - 2026-11-19

- Chat: if the phone loses its connection while waiting for a reply, the question goes back into the box with a clear message in the student's language, instead of a generic error; failure notices are no longer sent to the Maestro as part of the conversation, and a lost connection is no longer reported as an application error.
- Account: typing the wrong current password when changing it is no longer reported as an alarm.
- Monitoring: a dropped connection to Grafana is retried once before it is reported.
- Security: Next.js updated to 16.4.5, which fixes four cache disclosure and poisoning advisories.

## [0.44.6] - 2026-11-07

- Progress: a student who has not completed a study day yet can save progress again (the save was refused).
- Loading: if the connection drops while the app opens, the student's data loads again as soon as it returns, instead of staying empty until a reload; a dropped connection is no longer reported as an application error.
- Privacy: a failed login no longer records the address that was typed, and the error logs drop login identifiers.

## [0.44.5] - 2026-11-06

- Chat: replies from professors, coaches and buddies now show bold, italic and code as real formatting instead of asterisks, in every chat and in conversation history; what students type is shown exactly as written, and read-aloud no longer reads the marks.

## [0.44.4] - 2026-11-06

- Chat attachments: a visitor who attaches a scanned PDF is now told that reading scanned pages needs an account, instead of a generic "try again"; too many scanned pages in a short time get their own message; files that cannot work (too large, too many pages, password-protected, wrong type) no longer offer a useless retry.

## [0.44.3] - 2026-11-06

- Chat attachments: files are now limited to 5 MB (was 10 MB), and the 5-page limit for PDFs is stated in the input hint, in the consent dialog and in the error messages, in all five languages.

## [0.44.2] - 2026-11-06

- No user-facing changes recorded.

## [0.44.1] - 2026-11-05

### Fixed

- Collect mandatory tagged-release evidence after successful deployment checks,
  even when optional ancestor jobs are skipped; still require a successful gate
  and respect workflow cancellation.

## [0.44.0] - 2026-11-04

Tagged and deployed, but not published as a GitHub release because the mandatory
tag-evidence job was skipped. The original tag is retained unchanged.

### Added

- Attach PDFs and supported images directly to a professor's text conversation,
  with explicit consent before scanned pages are analyzed.
- Keep follow-up questions grounded in selected documents with page references;
  restore signed-in conversation attachments without exposing another student's files.
- Provide keyboard-accessible attachment controls and consent in all five languages.

### Fixed

- Align study navigation and tutor references with the current intention-based experience.
- Preserve strict release checks while distinguishing stylesheet imports from eager
  JavaScript loading and reporting bounded, private-safe failure diagnostics.

## [0.43.23] - 2026-11-04

### Fixed

- Retrieve chat reference material in one database round trip while preserving
  separate student and maestro access boundaries.
- Wait for identity refresh during consent and onboarding, without accepting
  stale responses after an account change.
- Cancel mindmap streams cleanly without reporting intentional cancellation as
  an application error; continue reporting genuine failures.

## [0.43.22] - 2026-11-03

- No user-facing changes recorded.

## [0.43.21] - 2026-11-03

- No user-facing changes recorded.

## [0.43.20] - 2026-11-03

- No user-facing changes recorded.

## [0.43.19] - 2026-11-03

- No user-facing changes recorded.

## [0.43.18] - 2026-11-02

### Fixed

- Treat a recoverable consent network failure as an offline condition while preserving
  the retry prompt and reporting server, identity, storage, and response failures.
- Keep browser-denied offline caching distinct from unexpected service worker failures,
  and record safe technical context for otherwise unexplained store initialization failures.
- Keep complete tests and authenticated hosting checks in required cloud release gates,
  rather than requiring full local suites or local production credentials.
- Inventory all unresolved Sentry issues across their full history, with pagination and
  privacy-safe technical evidence, without changing the nightly activity window.

### Security

- Apply the published body-parser and systeminformation security patches.

## [0.43.17] - 2026-10-27

### Fixed

- Never send a custom temperature to the default GPT-6.1 Sol deployment, which only accepts
  its default. This removes a rejected request and a warning on every server cold start.

## [0.43.16] - 2026-10-25

### Fixed

- Stop reporting a handled Azure temperature refusal as a production error. The request is
  retried without the temperature and still reported as a warning; other Azure errors are
  unchanged.

## [0.43.15] - 2026-10-25

- No user-facing changes recorded.

## [0.43.14] - 2026-10-24

### Fixed

- Load previous conversation context for conversations without a title. A missing title
  stopped every summary from loading ("Cannot read properties of null").

## [0.43.13] - 2026-10-24

### Fixed

- Reject non-GET/HEAD requests to the root and all five localized homepages before
  Server Action dispatch, including requests carrying prefetch headers. Preserve
  normal navigation, API mutations, and admin authentication.

### Security

- Upgrade Next.js, Sentry (including the shared logger), HTML sanitizers, and
  affected transitive dependencies to published compatible security fixes.
- Upgrade the Lighthouse browser driver through its supported dependency chain
  rather than forcing Zod 4 into a consumer that expects Zod 3.
- Keep the unresolved upstream `body-parser` and `fast-uri` advisories visible:
  their remaining patched versions are not published. No security exception or
  release check is weakened.

## [0.43.12] - 2026-10-24

### Fixed

- Persist declared onboarding profile data before completing the flow. Collect the required
  parent email and wait for parental approval before completing under-13 onboarding. Send accessibility
  preferences to the settings API, retain unsaved changes after HTTP failures, and leave
  uncollected ages unknown without changing consent or analytics eligibility rules.
- Load conversation summaries from the paginated API response while preserving account
  isolation, retries, and legacy array compatibility.
- Validate and parameterize funnel stage filters, filter the latest recorded stage, and
  use the same 30-day range for the dashboard chart and participant table. Explain the
  consent and age limitations of recorded funnel activity.
- Distinguish enabled accounts from usage. Report the last student message and reviewed
  flashcards from their actual records. Exclude free, expired, and future paid plans from
  list-price revenue estimates without changing subscription or billing data.

## [0.43.11] - 2026-10-20

- No user-facing changes recorded.

## [0.43.10] - 2026-10-20

- No user-facing changes recorded.

## [0.43.9] - 2026-10-18

### Security

- Accessible print/export: numeric accessibility settings (font size, line
  spacing) are now coerced to finite numbers within a readable range before
  reaching the print stylesheet, and any `<` in the generated CSS is encoded,
  so no settings value can close the `<style>` element (CodeQL
  `js/html-constructed-from-input`, alert #125).

## [0.43.8] - 2026-10-18

### Fixed

- Voice realtime: Azure content-filter rejections now surface as a calm, localized
  notice (`VOICE_CONTENT_FILTERED`, it/en/fr/de/es) instead of a generic
  provider-leaking message or a silently dropped turn. Covers both an `error`
  event with `error.code`/`type === "content_filter"` and a terminal
  `response.done` with `status: "failed"` + `status_details.error`, or
  `status: "incomplete"` + `status_details.reason === "content_filter"`.
  The notice clears itself after a few seconds and never disables starting the
  next voice call; on the welcome page it shows briefly and no longer counts as
  a connection retry.

## [0.43.7] - 2026-10-17

- No user-facing changes recorded.

## [0.43.6] - 2026-10-17

### Security

- Update KaTeX to 0.18.2 (GHSA-238p-pmpm-9mq7) and stop trusting links, HTML ids/classes
  and images inside AI-generated formulas.

### Fixed

- Load the formula stylesheet from the installed KaTeX version instead of an older CDN copy.

## [0.43.5] - 2026-10-17

- No user-facing changes recorded.

## [0.43.4] - 2026-10-16

### Fixed

- Recover from one transient browser network failure while reading consent, hydrating
  account data, loading conversation summaries (including interrupted response bodies),
  or downloading the offline service worker. Retries are bounded and account-aware;
  consent writes, HTTP errors, aborted requests and invalid responses are not replayed.
- Route GPT-6.1 Sol chat requests with tools through Azure's stateless Responses API,
  avoiding the Chat Completions rejection of function tools with its reasoning mode.
  Preserve optional tool arguments, forced tool choices, token usage, content filtering
  and bounded retries. Other models and tool-free streaming keep their existing paths.
- Persistent failures still reach the existing error state and monitoring.
- Make fast-release browser smoke checks mandatory and let Playwright own the isolated
  server, preventing duplicate startup and false success when no server is available.
- Keep screenshot baselines separate by screenshot name, browser/device project and
  platform. Browser checks wait for redirected pages and interactive controls before
  auditing accessibility, switching language or sending a message.
- Establish visual regression references from the independently rebuilt 0.43.3 source
  and its original lockfile, with recorded image hashes. Assert release labels before
  masking their intentional version change; absent settings actions are reported as
  skipped rather than passing without a comparison.

### Security

- Update Next.js within the 16.3 patch line, Capacitor, Sharp, and affected transitive
  dependencies to available patched versions. The remaining development-only
  `braces@3.0.3` advisory has an explicitly approved, narrowly scoped exception through
  October 23, 2026; the raw audit is not clean. Other high or critical findings and
  production exposure remain blocking.

## [0.43.3] - 2026-10-04

- No user-facing changes recorded.

## [0.43.2] - 2026-09-30

- No user-facing changes recorded.

## [0.43.1] - 2026-09-30

### Fixed

- Chat requests no longer pay a guaranteed extra Azure round-trip: once a deployment refuses a
  custom `temperature` (GPT-5/6 class), later requests omit it up front
- The model catalog seed (`npm run seed:models`) now connects through the Prisma driver adapter;
  it had never been able to run, which left the admin model picker empty

## [0.43.0] - 2026-09-30

### Changed

- Every tier and every AI feature (chat and all study tools) now uses `gpt-6.1-sol` on an
  EU-only Azure deployment. Trial tools previously ran on `gpt-5-mini`, which scored lowest
  on tutoring and safety in the internal evaluation (ADR 0182).

## [0.42.5] - 2026-09-29

### Security

- Raise the `markdown-it` override to 14.3.1: the old pin held 14.2.0, vulnerable to a
  quadratic-time denial of service with `linkify` (Dependabot alert #304).

## [0.42.4] - 2026-09-29

### Security

- Raise pinned dependency overrides to patched versions: `fast-uri` 3.1.7 (high),
  `undici` 6.28.1, `ip-address` 10.5.1 (Dependabot alerts #299–#301). The old pins kept
  the vulnerable versions in place and made Dependabot's own updates fail.

## [0.42.3] - 2026-09-29

### Fixed

- Consent answers given while the startup sign-in check is still running now wait for it
  instead of failing with "Consent identity" (Sentry MIRRORBUDDY-3M/3K, #1201, #1202).
- Conversation summaries no longer fail with "Conversation identity changed" when the
  sign-in check refreshes the same account (Sentry MIRRORBUDDY-33, #1200).

## [0.42.2] - 2026-09-29

### Fixed

- Voice no longer fails when Azure hangs or refuses the preferred realtime model
  (Sentry MIRRORBUDDY-3N: 32s hang, then `OperationNotSupported`). Every token request now
  has a 4s deadline inside an 8.5s budget, and a refusal or timeout falls back to the GA
  realtime deployments before the browser's 10s limit.

## [0.42.1] - 2026-09-24

### Fixed

- Read external-service usage once per request on the admin external-services dashboard;
  its alerts re-ran every usage query a second time, and Google Drive's two windows are now
  counted in one query (Sentry N+1).

## [0.42.0] - 2026-09-24

### Added

- Report, during promotion to production, any applied database migration whose file was
  edited after production ran it (checksum drift), which `prisma migrate deploy` never
  checks. Reported as a warning until the production baseline is confirmed.

## [0.41.16] - 2026-09-23

### Fixed

- Compute daily, weekly and monthly activity and churn for every subscription tier in one
  grouped query in the five-minute metrics cron, instead of four queries per tier; the
  figures are unchanged (#1159 follow-up).

## [0.41.15] - 2026-09-23

### Fixed

- Stop alerting on the one-time startup cost of a new server instance: its first database
  queries (Prisma engine initialisation plus the first connection, ~1-1.5 s) are logged as
  `[SlowQuery] Cold start` instead of WARN; CRITICAL still applies, and warm queries keep the
  same thresholds (#1163).

## [0.41.14] - 2026-09-23

### Security

- Refuse robot device pairing in production (503) when `DEVICE_PAIRING_PEPPER` is not
  configured, instead of keying pairing codes with a fallback published in the repository
  (#1169). New environment variable: `DEVICE_PAIRING_PEPPER`. Pairing codes issued before
  the deploy stop verifying (10-minute lifetime); paired devices are unaffected.

## [0.41.13] - 2026-09-23

### Fixed

- Reject unsigned Stripe webhook requests (still 400, never verified or processed) without
  raising a Sentry warning; a present but invalid signature is still reported as an error
  (#1166).

## [0.41.12] - 2026-09-23

### Fixed

- Stop starting database and metrics work outside a request: Vercel suspended the
  instance with it in flight, which produced the recurring database connection
  timeouts, minute-long "slow query" reports, failed PII-access audit writes and
  Grafana push timeouts (#1157, #1158, #1161, #1163, #1164, #1167, #1168, #1170, #1171).
  Feature flags now load on the first read inside a request, reading instead of
  upserting the global policy; decryption audits are written once per query.

## [0.41.11] - 2026-09-23

### Fixed

- Check analytics eligibility for a whole consent page in one profile query and at most
  one guardian-consent query, instead of one or two queries per user, in the five-minute
  metrics cron (#1159).
- Read and decrypt maintenance-email recipients only when a maintenance email is due;
  the hourly run used to decrypt every account's address with nothing scheduled (#1160).

## [0.41.10] - 2026-09-23

### Fixed

- Stop reporting the platform loader's Node `ExperimentalWarning` as an application error;
  other Node process warnings stay visible in Sentry at warning level (#1162).
- Log the 401 answered to an absent or revoked session as an expected outcome rather
  than a warning; other handled 4xx responses are still reported (#1165).

## [0.41.9] - 2026-09-22

- No user-facing changes recorded.

## [0.41.8] - 2026-09-22

### Fixed

- Cancel obsolete camera, image-import, microphone and voice connection work without
  allowing late callbacks to replace the current session or retain media resources.
- Preserve ordered voice transcripts and response usage when a trial tool resolves
  its persistence session during a conversation; reject stale events after reconnecting.
- Retain the newer GA transcription-prompt restriction and localized camera diagnostics
  while completing the recovery changes from #1061 (#1141, #1144, #1147 and #1150).

## [0.41.7] - 2026-09-22

- No user-facing changes recorded.

## [0.41.6] - 2026-09-22

- No user-facing changes recorded.

## [0.41.5] - 2026-09-22

- No user-facing changes recorded.

## [0.41.4] - 2026-09-22

- No user-facing changes recorded.

## [0.41.3] - 2026-09-22

- No user-facing changes recorded.

## [0.41.2] - 2026-09-22

- No user-facing changes recorded.

## [0.41.1] - 2026-09-22

- No user-facing changes recorded.

## [0.41.0] - 2026-09-22

- No user-facing changes recorded.

## [0.40.16] - 2026-09-22

- No user-facing changes recorded.

## [0.40.15] - 2026-09-22

- No user-facing changes recorded.

## [0.40.14] - 2026-09-22

- No user-facing changes recorded.

## [0.40.13] - 2026-09-22

- No user-facing changes recorded.

## [0.40.12] - 2026-09-22

- No user-facing changes recorded.

## [0.40.11] - 2026-09-21

- No user-facing changes recorded.

## [0.40.10] - 2026-09-21

- No user-facing changes recorded.

## [0.40.9] - 2026-09-21

- No user-facing changes recorded.

## [0.40.8] - 2026-09-21

- No user-facing changes recorded.

## [0.40.7] - 2026-09-21

- No user-facing changes recorded.

## [0.40.6] - 2026-09-21

- No user-facing changes recorded.

## [0.40.5] - 2026-09-21

- No user-facing changes recorded.

## [0.40.4] - 2026-09-21

- No user-facing changes recorded.

## [0.40.3] - 2026-09-21

- No user-facing changes recorded.

## [0.40.2] - 2026-09-21

- No user-facing changes recorded.

## [0.40.1] - 2026-09-21

- No user-facing changes recorded.

## [0.40.0] - 2026-09-21

### Fixed

- Serialize study-material autosaves and settle every caller with the actual result;
  retain edits during active saves, wait for identity readiness, and offer localized
  retries without crossing accounts or overwriting newer revisions.
- Flush queued material saves when leaving a tool, warn before leaving a page with
  pending saves, and reject missing or invalid material fields before database writes.
- Preserve workspace dependencies and pnpm configuration in Docker builds, and
  require Docker validation before merging configuration-changing pull requests.
- Preserve generated quiz and flashcard titles when saving chat tool results.
- Prevent duplicate or stale tool streams after reconnection and navigation.
- Release camera resources after failed or cancelled capture, serialize camera
  transitions, and recover failed usage finalization before starting another session.
- Attach the shared database pool to Vercel Fluid's suspension lifecycle so idle
  connections can close before an instance is suspended.

## [0.39.8] - 2026-09-15

- No user-facing changes recorded.

## [0.39.7] - 2026-09-15

- No user-facing changes recorded.

## [0.39.6] - 2026-09-15

### Fixed

- Enforce the terms gate for authenticated users while onboarding state hydrates,
  preserving legal/public entry points and invalid-session recovery.
- Preserve generated study-material identifiers when optional autosave metadata
  contains an empty or undefined identifier.
- Place Vercel configuration inside the actual application root and select it
  explicitly during production builds, retaining exact-byte source identity checks.
- Make release inspections use real monorepo paths, reject missing required checks,
  and verify production configuration names without downloading secret values.

### Changed

- Shard unit tests with mandatory aggregation and actual 80% coverage enforcement;
  avoid repeated health checks and use selective browser reruns without dropping assertions.
- Collect release evidence from hashed native reports and complete scope inventories
  instead of rerunning tests or inferring success from console text. Unit/browser
  suites run afresh per release gate; matching pre-release builds can be reused.
- Correct source/debt inventories and split country-retention schedules and voice
  extraction helpers without changing their public behavior or existing debt limits.
- Defer research statistics, heatmap progression, and A/B result charts behind
  actual loading boundaries while retaining their controls and reserved dimensions.
- Restore legal/documentation source checks and give new architecture decisions
  unique identifiers while preserving historical ADRs.

## [0.39.5] - 2026-09-14

- No user-facing changes recorded.

## [0.39.4] - 2026-09-14

- No user-facing changes recorded.

## [0.39.3] - 2026-09-14

- No user-facing changes recorded.

## [0.39.2] - 2026-09-14

- No user-facing changes recorded.

## [0.39.1] - 2026-09-14

- No user-facing changes recorded.

## [0.39.0] - 2026-09-14

### Fixed

- Preserve unsaved progress and sessions after failed reads, retry hydration automatically,
  and acknowledge writes only after successful responses. Session uploads now follow the
  existing create/complete API contract and retain acknowledged IDs across retries.
- Correct communications breadcrumb translations for statistics, templates, and campaigns.
- Show safe, accessible Key Vault error feedback with a working retry action, including
  database failures. This does not identify the historical server-side failure.
- PWA: offline service-worker registration no longer throws a secondary error when
  the Service Worker API or its registration result is missing (Sentry).
- Study materials: title/topic normalisation for flashcards, summaries, quizzes and
  mindmaps, preserving the stored title instead of producing undefined reads (Sentry).
- Production error watch: real 24-hour window, strict validation of missing, future and
  malformed timestamps, cumulative counts labelled as such, and no automatic closure of
  unresolved Sentry issues merely because they are old.
- Key rotation: token and personal-data re-encryption now run with bounded concurrency
  instead of fully serial processing, removing the batch slowdown.
- Agent controls: edit-path parsing for both Claude and Copilot payload shapes, with a
  structured denial for patches that target multiple files.

### Security

- Runtime upgraded to Node 24 across `package.json`, Docker images, CI workflows and docs.
- Dependency updates resolving all open advisories (Next.js, sanitize-html, sharp,
  js-yaml, xmldom, fast-uri, mysql2, qs, Hono, fflate, Vitest); dependency audit reports
  no known vulnerabilities.

## [0.38.5] - 2026-09-05

- No user-facing changes recorded.

## [0.38.4] - 2026-09-04

- No user-facing changes recorded.

## [0.38.3] - 2026-09-03

- No user-facing changes recorded.

## [0.38.2] - 2026-09-01

- No user-facing changes recorded.

## [0.38.1] - 2026-09-01

- No user-facing changes recorded.

## [0.38.0] - 2026-09-01

- No user-facing changes recorded.

## [0.37.0] - 2026-09-01

- No user-facing changes recorded.

## [0.36.2] - 2026-09-01

- No user-facing changes recorded.

## [0.36.1] - 2026-08-31

- No user-facing changes recorded.

## [0.36.0] - 2026-08-31

- No user-facing changes recorded.

## [0.35.6] - 2026-08-31

- No user-facing changes recorded.

## [0.35.5] - 2026-08-31

- No user-facing changes recorded.

## [0.35.4] - 2026-08-31

- No user-facing changes recorded.

## [0.35.3] - 2026-08-31

- No user-facing changes recorded.

## [0.35.2] - 2026-08-31

- No user-facing changes recorded.

## [0.35.1] - 2026-08-31

- No user-facing changes recorded.

## [0.35.0] - 2026-08-31

- No user-facing changes recorded.

## [0.34.1] - 2026-08-31

- No user-facing changes recorded.

## [0.34.0] - 2026-08-31

- No user-facing changes recorded.

## [0.33.10] - 2026-08-30

- No user-facing changes recorded.

## [0.33.9] - 2026-08-30

- No user-facing changes recorded.

## [0.33.8] - 2026-08-30

- No user-facing changes recorded.

## [0.33.7] - 2026-08-30

- No user-facing changes recorded.

## [0.33.6] - 2026-08-30

- No user-facing changes recorded.

## [0.33.5] - 2026-08-30

- No user-facing changes recorded.

## [0.33.4] - 2026-08-30

- No user-facing changes recorded.

## [0.33.3] - 2026-08-30

- No user-facing changes recorded.

## [0.33.2] - 2026-08-30

- No user-facing changes recorded.

## [0.33.1] - 2026-08-30

- No user-facing changes recorded.

## [0.33.0] - 2026-08-30

- No user-facing changes recorded.

## [0.32.4] - 2026-08-30

- No user-facing changes recorded.

## [0.32.3] - 2026-08-30

- No user-facing changes recorded.

## [0.32.2] - 2026-08-30

- No user-facing changes recorded.

## [0.32.1] - 2026-08-30

- No user-facing changes recorded.

## [0.32.0] - 2026-08-30

- No user-facing changes recorded.

## [0.31.5] - 2026-08-30

- No user-facing changes recorded.

## [0.31.4] - 2026-08-30

- No user-facing changes recorded.

## [0.31.3] - 2026-08-30

- No user-facing changes recorded.

## [0.31.2] - 2026-08-30

- No user-facing changes recorded.

## [0.31.1] - 2026-08-30

- No user-facing changes recorded.

## [0.31.0] - 2026-08-30

- No user-facing changes recorded.

## [0.30.0] - 2026-08-30

### Added

- **Pro is a page now, not a dead end** — from the analytics screen a student
  could tap "Pro" and land on a 404: a page that did not exist. Pro cannot be
  bought yet, so in its place there is a page that collects an address and
  promises exactly one message, the day it opens. It reuses the existing
  waitlist service (double opt-in, GDPR consent recorded, unsubscribe link),
  asks separately and optionally for consent to be written to, and notifies
  `info@fightthestroke.org` on every signup. That 404 is also what kept the
  release chain red, and with it the voice fixes stuck in `main`.
- **A check that the version and the changelog agree** — between 0.26.1 and
  0.29.1 the version files moved and `CHANGELOG.md` did not: three releases
  shipped with no record of what was in them. `auto-version.sh --apply` now
  promotes the `[Unreleased]` section by itself, and
  `scripts/ci/check-version-consistency.ts` fails CI when one of the five
  copies of the version, or the changelog entry, is missing. The 0.27.0 →
  0.29.1 entries were reconstructed from the commits.
- **A weekly check on the Azure keys** — the key lives in four places. On 28
  August it was regenerated and those places drifted apart: the copy in
  `kv-virtualbpm-prod` had been dead since 29 November 2025 and nobody knew,
  because nobody was looking. `scripts/check-azure-key-drift.sh` asks Azure
  whether every copy still works. The weekly CI job reaches the GitHub Actions
  secrets; the nightly maintenance run, where `az` is logged in, also opens the
  Key Vault. The rotation procedure is written down in
  `docs/operations/AZURE-KEY-ROTATION.md`.

### Security

- **The upstream error body does not survive being read** — an Azure OpenAI
  error response was read with `response.text()` and carried on whole: into the
  exception message, into the logs, and in two cases all the way into the HTTP
  response. That body can contain the prompt that caused it, which is to say a
  child's sentence. A single place (`sanitizeUpstreamError`) now reduces it to
  what is needed to diagnose — status, code when it has a harmless shape, and
  the content-filter categories that fired — and the body is neither returned
  nor stored: a value that exists ends up in a log sooner or later. Nine escape
  points closed (the plan had found four); two tests that asserted the leak
  became guards against it.

### Fixed

- **The browser audit stops failing a deliberate choice** — the E2E job has no
  voice credentials on purpose (every run would cost real money and would carry
  a production key into a test job), and the 503s the voice routes return by
  design were being counted as page errors. The exception now exists but is
  declared out loud by `E2E_VOICE_UNCONFIGURED`: the smoke run against the live
  site does not set it, so a real 503 still fails there.
- **`.env.example` names the variables production actually uses** — it listed
  `UPSTASH_REDIS_REST_*`, while Vercel injects `KV_REST_API_*`: following the
  example created a second, unrotated copy of the same credential.
  `SETUP-PRODUCTION.md`, `docs/operations/REDIS-FAILURE.md` and the
  infrastructure monitor were aligned too.
- **Removed the orphan copy of `pre-push-vercel.sh` in the repository root** —
  nothing ran it and it carried different rules from the real one in
  `scripts/`.
- **TTS says who spoke, and where** — the fallback chain ends at
  `api.openai.com`, which is not in the EU, and until now it answered `200`
  with an audio body and no indication of the provider: neither the caller, nor
  whoever reads the logs later, nor whoever fields a data-residency question
  could tell whether a child's sentence had stayed on Azure EU. The fallback
  stays — silence is worse for the student — but it stops being invisible:
  every response carries `X-TTS-Provider`, `X-TTS-Requested-Provider` and
  `X-TTS-Data-Residency`, and leaving the EU is recorded at _error_ level, not
  as a routine warning.
- **The post-promotion check can fail, and looks at the right domain** — it
  queried the `mirrorbuddy.vercel.app` alias instead of `mirrorbuddy.org`,
  which is what people open, and on a negative answer printed `::warning::`,
  leaving the job green with "check by hand". Nobody checks by hand a run that
  reported success. The decision moved out of the YAML
  (`scripts/ci/check-production-health.ts`, ten tests), probes the canonical
  domain as well, retries the cold start and **fails the job**: that failure is
  the signal to roll back.
- **`/api/health` no longer looks for Ollama on Vercel** — it probed
  `http://localhost:11434` whenever Azure was unconfigured, where localhost is
  the function itself and nothing has ever listened on that port: up to two
  seconds of timeout for an already known fact, and a verdict that reads as a
  fault. It now probes only if `OLLAMA_URL` says so, and "unreachable" is
  distinct from "not configured".

### Removed

- **The WebSocket transport and the proxy that served it** — the proxy modules
  under `apps/web/src/server/` were dead code (no imports) and voice has long
  gone over WebRTC to Azure. What kept them alive was a `VOICE_TRANSPORT`
  switch and a `proxyPort` that crossed fifteen files to reach a port nobody
  listened on. Removed. Two tests that lied were rewritten rather than deleted:
  one asserted the absence of a folder that never existed, the other — the
  voice diagnostics — would have sent the operator to check a process that does
  not exist, and now verifies what must be true before a session while saying
  openly that the full audio round trip is **not** covered.

### Changed

- **`azure-key-vault.ts` becomes `secrets.ts`** — it never talked to a Key
  Vault: the Azure SDK is not a dependency of this repository and
  `AZURE_KEY_VAULT_URL` is not set in any environment, so every call fell
  through to `process.env[name]`. What ran was a cached environment-variable
  read dressed up as a vault — worse than having no vault, because at the call
  site `getSecret` reads like a hardened boundary. `setSecret`,
  `getSecretWithRetry`, `isAzureKeyVaultAvailable` and `getCacheStats` had no
  callers outside their own test: removed. If a real Key Vault is ever wired
  in, this is the seam to put it in, with the dependency declared.

## [0.29.1] - 2026-08-29

Reconstructed after the fact from the commits: these three releases shipped
with no changelog entry. `scripts/ci/check-version-consistency.ts` now stops
that from happening again.

### Added

- The robot fetches its own voice credentials and updates.

### Fixed

- Assistant history is labelled `output_text`, so a resumed conversation is no
  longer rejected by the voice service.
- The robot returns to the answer path that worked: the speculative answer left
  it mute.
- The robot stops waiting for an answer that will never arrive.
- The robot's voice credentials are pinned to the stable protocol and to the
  `gpt-realtime-2.1` deployment, aligned with the site.
- The Vercel-managed Redis variables (`KV_REST_API_*`) reach pre-deploy
  validation and the pre-push guards.
- Repaired the broken imports in the key-rotation CLI.

## [0.29.0] - 2026-08-28

### Added

- The robot is released together with the app and updates itself.

### Fixed

- List contrast in the XP progress view.
- A family's configuration stays where an update cannot erase it.

## [0.28.1] - 2026-08-28

### Fixed

- The first ambient frame is shared even with a robot that has just been turned
  on.

## [0.28.0] - 2026-08-28

### Added

- Students can turn off the extra speaking time.
- The wait before the first word in chat is measured.

### Changed

- The answer is prepared while the transcription is still arriving.
- Long conversations are trimmed on the streaming route too.
- Independent lookups no longer wait for each other; the student's question is
  embedded once per request.

### Fixed

- The robot does not speak an answer the child has already given up on.
- Tool keywords are matched on whole words.

## [0.27.1] - 2026-08-27

### Fixed

- The required checks actually run on release pull requests (RELEASE_PAT).

## [0.27.0] - 2026-08-27

### Added

- Grouping by dimension in the monthly mode of the Azure cost script.

### Fixed

- Cost Management errors are surfaced instead of reporting $0.00.

## [0.26.1] - 2026-08-26

### Fixed

- **Pre-push hook no longer fails inside git worktrees** — the Vercel gate ran `vercel env ls` in the current directory, but worktrees carry no `.vercel` project link, so the command returned an empty list and every required environment variable looked missing. It now resolves the main working tree via `git-common-dir`, and skips with a warning when no link exists anywhere instead of reporting a false negative.

### Changed

- **npm registry pinned to the public registry** — `.npmrc` now sets `registry=https://registry.npmjs.org/` so installs no longer depend on user-level mirror configuration, which caused `ERR_PNPM_FETCH_404` for any package missing from the local store. The lockfile resolves by integrity hash, so the pin cannot change what is installed; override with `npm_config_registry=<url>`.
- **ADR 0168 addendum** — records that the "no user-facing browse-all Maestri surface" premise stopped holding in 0.26.0. The decision to deprecate `maestriLimit` still stands.

## [0.26.0] - 2026-08-25

### Changed

- **Professors moved to the main navigation** — the Maestri entry left the "for grown-ups" sidebar group and now sits in the primary nav next to Home, My Work and My Rewards, so any user reaches the 27 professors in one click. Follows the removal of the grown-up gate on that view in 0.25.0; the "for grown-ups" group keeps calendar and settings.

## [0.25.0] - 2026-08-25

### Changed

- **Professors are reachable without the grown-up gate** — the Maestri grid no longer sits behind the child-resistant arithmetic gate. It exposes no PII and collects no personal data, so ADR 0166 (verifiable parental consent) never applied to it; students can now browse the 27 professors directly. The gate stays on `/invite/request` and on the account/adult surfaces (calendar, settings, parent area).

### Fixed

- **Progress view WCAG AA contrast** — adjusted light/dark progress tabs, helper labels, chart axes, achievement states and custom accent backgrounds so the “I miei premi” view meets WCAG 2.1 AA color-contrast thresholds, with Playwright regression coverage for light, dark, hover/focus and locked states.
- **Custom accent colors are now measured, not assumed** — `resolveAccessibleAccentColor()` (which drags a user-picked accent up to the 4.5:1 AA floor) gained 31 unit tests covering both themes, non-color input, short-form hex, already-conforming colors left untouched, and the worst case a color picker actually allows: yellow on white, 1.07:1. The tests re-implement the WCAG relative-luminance formula from the spec rather than importing the module's own helpers, so they measure readability instead of confirming the module agrees with itself.

### Added

- **Azure OpenAI Realtime 2026-07-07** — `gpt-realtime-2.1` production rollout (ADR 0169). Drop-in successor of `gpt-realtime-2` with better alphanumeric speech (dates/numbers/formulas — key for discalculia and STEM Maestri), noise robustness and lower latency. Enabled at 100% via the new `voice_realtime_21` flag, which takes precedence over `voice_realtime_2` with a graceful fallback chain `gpt-realtime-2.1 → gpt-realtime-2 → gpt-realtime-1.5 → gpt-realtime`.
- **Cedar voice** — new premium realtime voice added to `RealtimeVoice` and surfaced (with `marin`) in the accessibility voice picker.
- **New env var** — `AZURE_OPENAI_REALTIME_DEPLOYMENT_V21` (documented in `.env.example`, `SETUP.md`, `.github/workflows/ci.yml`, `validate-pre-deploy.ts`).
- **ADR 0169** — `docs/adr/0169-azure-voice-2026-07-realtime-21-cedar.md`.

## [0.22.4] - 2026-08-02

### Fixed

- **Italian production translations** — replaced raw localization keys and placeholder copy in
  the beta invite request and Parent Area with complete user-facing Italian text.
- **Read-only admin smoke authentication** — production smoke tests now inject the valid signed
  session into `mirrorbuddy-user-id`; the previous `mirrorbuddy-admin` cookie name never
  authenticated production, making a valid credential look expired.
- **Production smoke expectations** — aligned routes, selectors and landing-page assertions with
  the current `/it/welcome` anonymous flow and the authenticated action-based home.

### Changed

- **Post-deploy browser coverage** — documented Microsoft Edge execution and the current
  production-smoke suite shape so release verification matches the deployed application.

## [0.17.0] - 2026-05-25

### Added

- **Azure OpenAI Realtime 2026-05-06** — production rollout (PR #406, ADR 0165). Three new EU-region deployments on `swedencentral`:
  - `gpt-realtime-2` (Preview) — next-gen realtime voice model, enabled at 100% rollout via `voice_realtime_2` flag.
  - `gpt-realtime-whisper` (GA) — dedicated transcription model, enabled at 100% via `voice_realtime_whisper_transcription` flag.
  - `gpt-realtime-translate` (GA) — defined and flagged `degraded`; auto-flip wired through `apps/web/src/lib/azure/realtime-translate-availability.ts` once Azure exposes the endpoint (currently 404).
- **New env vars** — `AZURE_OPENAI_REALTIME_DEPLOYMENT_V2`, `AZURE_OPENAI_REALTIME_TRANSCRIPTION_DEPLOYMENT`, `NEXT_PUBLIC_AZURE_REALTIME_TRANSCRIPTION_DEPLOYMENT` (documented in `.env.example`, `SETUP.md`, `.github/workflows/ci.yml`, `validate-pre-deploy.ts`).
- **ADR 0165** — `docs/adr/0165-azure-voice-2026-05-rollout.md` covering deployment names, rollout plan, kill-switches.

### Fixed

- **Sentry noise reduction** — three `logger.warn` call sites (which auto-capture to Sentry as messages) downgraded to `logger.info` for events that represent expected user behavior or system safety functioning as designed, not anomalies worth alerting on:
  - `[MediaBridge] Microphone access unavailable` — user denied/dismissed permission prompt (`NotAllowedError`/`NotFoundError`). Resolves `MIRRORBUDDY-1S`.
  - `[VoiceSession] Failed to fetch conversation memory` — optional memory recall transient failure; voice session degrades gracefully. Resolves `MIRRORBUDDY-1K`.
  - `[TranscriptSafety] Safety check flagged assistant transcript` — safety filter doing its job; rewritten as `[VCE-003] Safety filter applied to assistant transcript` at `info`. Resolves `MIRRORBUDDY-1Q`.
- **WelcomePage existing-data fetch** — broadened transient-error detection to include HTTP 5xx and `TypeError` (network unreachable / DNS), so server hiccups no longer surface as Sentry errors. Resolves `MIRRORBUDDY-1T`.

### Changed

- **Default voice realtime model** — sessions now prefer `gpt-realtime-2` (`AZURE_OPENAI_REALTIME_DEPLOYMENT_V2`) when the `voice_realtime_2` flag is enabled; falls back to the previous `gpt-realtime` model when disabled.
- **Default transcription model** — `gpt-realtime-whisper` (`AZURE_OPENAI_REALTIME_TRANSCRIPTION_DEPLOYMENT`) used by `session-config.ts` `input.transcription.model`.

## [0.16.12] - 2026-05-10

### Fixed

- **Dockerfile build** — switched to `pnpm --dir apps/web build` so the runner stage no longer relies on `bash -c` (the `node:20-alpine` base image ships without `bash`). Adds `NEXT_PUBLIC_SITE_URL` build ARG/ENV and copies the root `VERSION` file into the runner image so version reporting works in container builds.
- **Sentry verify script (`scripts/verify-sentry-config.sh`)** — now resolves repo root explicitly and looks for `sentry.{client,server,edge}.config.ts` and `proxy.ts` under `apps/web/` instead of CWD. Fixes the `Sentry Config (Vercel)` CI job that started failing after the W2 monorepo move (#362).
- **`/api/version` reporter** — added `APP_VERSION` env fallback to `apps/web/src/lib/version.ts`. On Vercel `process.cwd()` is `apps/web/`, so the previous lookup fell back to the thin `apps/web/package.json` (`0.0.1`). The env value is injected by `apps/web/next.config.ts` from the workspace-root `package.json`, keeping a single source of truth.
- **Compliance check resolver** — `scripts/compliance-checks/types.ts:resolve()` now also looks under `apps/web/<path>` when a `src/...` path doesn't exist at the repo root, so monorepo layouts work without per-script changes.
- **Weekly security audit workflow** — replaced `npm audit` with `pnpm audit` (closes #388, #389). The previous workflow failed every run with `ENOLOCK` because the project has no `package-lock.json`, only opening false-positive issues.

### Changed

- **Version manifest alignment** — `apps/web/package.json` `version` now tracks the workspace root (`0.16.12`). The thin manifest exists only so Vercel `rootDirectory='apps/web'` resolves; aligning the value avoids confusion when reading it directly.

## [0.16.11] - 2026-05-10

### Changed

- **next-intl** 4.9.1 → 4.9.2 (#393) — patch bump including prototype-safety guards for `precompile: true` and `@formatjs/*` updates.

## [0.16.10] - 2026-03-21

### Security

- **undici** 6.23.0 → 6.24.1 — fixes CVE-2026-1525 (HTTP smuggling), CVE-2026-1527 (CRLF injection), CVE-2026-1528 (WebSocket crash), CVE-2026-2229 (WebSocket unhandled exception), CVE-2026-1526 (WebSocket memory exhaustion)
- **flatted** → 3.4.2 — fixes GHSA-25h7-pfq9-p65f (unbounded recursion DoS)
- **next** 16.1.5 → 16.2.1 — fixes GHSA-ggv3-7p47-pfv8 (HTTP smuggling in rewrites), GHSA-3x4c-7xq6-9pq8 (image cache exhaustion), GHSA-h27x-g6w4-24gq (resume buffering DoS), GHSA-mq59-m269-xvcx (CSRF bypass), GHSA-jcc7-9wpm-mj36 (HMR CSRF bypass)

### Fixed

- **promote-to-production workflow** — fixed staging URL lookup that used `vercel inspect` without a deployment URL; now extracts URL from `vercel list` output

## [0.16.9] - 2026-03-18

### Added

- **Admin dashboard summary API** — `GET /api/admin/dashboard-summary` endpoint aggregating health status, unresolved safety events, 7-day cost, and business KPIs (MRR, trial conversion, churn) with 30s in-memory cache
- **StatusBar component** — 3 pill-badges (System, Safety, Costs) with semaphore colors and smooth-scroll to sections
- **ActionRequired section** — conditional alert card for pending invites, safety events, sentry errors, services down
- **KPI grid extension** — MRR, Daily AI Cost, Trial→Pro conversion cards with DashboardSummary integration
- **NightMaintenance process documentation** — codified recurring overnight operations workflow (CI/main monitoring, deploy promotion, post-production smoke validation, Sentry/issue hygiene) in ADR 0163
- **NightMaintenance agent profile** — added reusable `.github/agents/night-maintenance.agent.md` for recurring maintenance runs
- **NightMaintenance governance routing** — AGENTS.md and CLAUDE.md now require `.github/agents/night-maintenance.agent.md` for Sentry+issue maintenance tasks; global `~/.claude` Nightly Guardian is configured to load this repo-specific runbook.

### Changed

- **Admin dashboard layout** — redesigned as Command Center with status bar, action alerts, collapsible sections with anchor scroll

### Fixed

- **Production smoke stability** — reduced NightMaintenance false negatives by dismissing the iOS install banner in smoke fixtures, enabling fake media stream browser flags for production-smoke runs, and hardening `/it/ai-policy` compliance checks with polling-based assertions.
- **i18n test stability** — replaced `execSync` subprocess with direct JSON key-set comparison to eliminate deadlock under concurrent vitest workers
- **Stripe apiVersion** — aligned to `2026-02-25.clover` matching stripe@20.4.1
- **Waitlist i18n** — added missing `accountNavigation`, `mainNavigation` and other keys in en/fr/de/es

## [0.16.8] - 2026-03-08

### Fixed

- **Security dependencies (Issue #265)** — removed all high-severity `npm audit` findings by updating `dompurify` to `3.3.2` and refreshing vulnerable transitive packages (`@hono/node-server` `1.19.11`, `hono` `4.12.5`, `minimatch` `10.2.4`, `tar` `7.5.10`, `terser-webpack-plugin` `5.3.17`) via controlled overrides/lockfile refresh.
- **Dependency vulnerability baseline** — `npm audit --audit-level=high` now reports `0` vulnerabilities on the release branch after remediation.

## [0.16.5] - 2026-02-28

### Added

- **A/B experiment management UI** — delivered admin surfaces to manage experiment lifecycle and controls in the research dashboard.
- **Community voting system** — added authenticated vote toggle API and UI wiring so students can vote approved community contributions.
- **My Contributions page with rejection feedback** — added `/community/my-contributions` with status visibility and moderation note display for rejected submissions.

### Fixed

- **i18n completeness across community and research** — completed missing translations/placeholders and aligned locale namespaces for it/en/fr/de/es.

## [0.16.4] - 2026-02-27

### Added

- **Staging pipeline** — push to `main` deploys to Vercel preview (staging) instead of production; manual "Promote to Production" workflow via `vercel promote` (zero rebuild); auto-created GitHub issue reminder with `staging-pending-promotion` label; auto-closed on promotion
- **User-facing community page** — `/community` route with ContributionForm and approved list (was admin-only since Plan 224); mobile bottom-nav link added; i18n keys for all 5 locales
- **Crisis pipeline integration tests** — end-to-end proof that crisis detection → LLM block → safety logging → parent notification works; parent email template verified across all 5 locales
- **CI structural safeguards** — pre-merge checks for Prisma schema→migration consistency, i18n namespace registration, and dead export detection (prevents Plan 224-type gaps)

### Fixed

- **A/B Testing framework wired into chat** — `injectABMetadata` from Plan 224 was dead code; now called in `chat/route.ts` and `stream/helpers.ts` to actually assign user buckets and override models during A/B experiments
- **Nightly benchmark trend tracking** — `recordBenchmarkTrend` and `detectRegression` from Plan 224 were dead code; now called in nightly-benchmark.ts to persist trend data and alert on score regressions (exit code 1 → Slack/email alert)

## [0.16.0] - 2026-02-26

### Added

- **Research dashboard enhancements**: Added research performance stats cards, experiment creation form, and enhanced benchmark heatmap with drill-down insights for maestro/profile analysis.
- **Nightly benchmarks**: Added scheduled nightly benchmark workflow and script execution with regression alerting support.
- **A/B testing framework**: Introduced deterministic bucketing and admin A/B testing surfaces with architecture documented in ADR 0180.
- **Community contribution engine**: Added submission, moderation/review flow, rewards/voting foundations, and architecture documented in ADR 0181.

## [0.15.9] - 2026-02-25

### Added

- **GPT-Realtime-1.5 voice support**: Upgraded voice model from `gpt-realtime` to `gpt-realtime-1.5` (v2026-02-23) behind `voice_realtime_15` feature flag. Improved multilingual support, tool calling, instruction following
- **GPT-Audio-1.5 TTS provider**: New TTS provider using Chat Completions API with `modalities: ["text", "audio"]`. Fallback chain: `gpt-audio-1.5` → `tts-hd` → OpenAI. Behind `tts_audio_15` feature flag
- **Azure v1.5 deployments**: `gpt-realtime-15` and `gpt-audio-15` deployed to Sweden Central on `aoai-virtualbpm-prod` (GlobalStandard SKU, capacity 1)
- **New env vars**: `AZURE_OPENAI_REALTIME_DEPLOYMENT_V15`, `AZURE_OPENAI_AUDIO_DEPLOYMENT` (set on Vercel production)
- **Voice 1.5 flags enabled at 100%**: `voice_realtime_15` and `tts_audio_15` activated in code defaults (server + client)

### Fixed

- **DB cleanup**: Dropped orphan `CreatedTool` table from prod and test DBs (model removed from schema, table left behind)
- **Migration hygiene**: Removed 7 duplicate records from local `_prisma_migrations`, applied 6 missing migrations to local DB and 6 to test DB. All 3 environments (local, test, prod) now have identical 40 migrations and 91 tables
- **DB sync verified**: Schema ↔ DB table audit confirmed 91/91 match across all environments with zero orphans

## [0.15.8] - 2026-02-22

### Added

- **Production status dashboard**: `npm run production:status` — CLI tool showing version alignment (local vs prod), health, DB latency, AI status, CI status. Supports `--json` output
- **Dynamic version badge** on welcome landing page — shows real `APP_VERSION` from package.json instead of hardcoded string
- **Shields.io badge endpoints**: `/api/shields/version` and `/api/shields/health` for dynamic README badges
- **README production badges**: Live production version and health status badges using Shields.io endpoint protocol

### Changed

- **CI: Mobile Build Validation on main** — previously only ran on PRs, now also runs on push to main to prevent broken Capacitor builds reaching production undetected
- **Welcome beta badge** simplified from 3 lines (badge + subtitle + version) to 2 lines (badge + dynamic version). Removed `betaSubtitle` i18n key from all 5 locales

### Fixed

- **E2E: welcome hero translation tests** updated to verify semver pattern instead of hardcoded "MirrorBuddy v0.10"
- **TypeScript strict mode**: Added `vi.mocked()` wrappers and `as any` casts in 16 test files for centralized Prisma mock compatibility
- **CI: production-smoke exclusion** — added `**/production-smoke/**` to chromium project testIgnore in playwright.config.ts
- **E2E: consent + mobile** — fixed missing `acceptedAt` in consent mock, mobile consent banner after reload
- **5 production smoke tests**: maestri API type field, data-export routes, search filter, close button timeout
- **25 unit tests**: missing Prisma/Sentry mocks across 6 files

### Refactored

- **Test infrastructure zero-debt**: Centralized ALL Prisma mocks into `src/test/mocks/prisma.ts` (91 models, full CRUD). Migrated 102 unit test files — eliminated ~5,000+ lines of duplicated mock code
- **E2E fixtures consolidated**: Created `e2e/fixtures/api-mocks.ts` with shared helpers. Reduced base-fixtures from 194→42 lines, production-smoke fixtures from 192→48 lines

### Fixed

- **Study Kit upload 500**: Wrapped formData parsing in try-catch, added pdf-parse import resilience with 30s timeout on Vercel serverless
- **XP/MirrorBucks not persisted**: Progress model now synced from gamification points — XP, mirrorBucks, and sessionsThisWeek written to both UserGamification and Progress models
- **i18n: 196 placeholder keys**: Translated English placeholders across all 5 locales (it/en/fr/de/es) in education.json and settings.json — calendar days, settings labels, zaino title, accessibility profiles
- **Sentry client enabled=false**: Added `NEXT_PUBLIC_VERCEL` fallback in client detection logic

### Added

- **Production security smoke tests** (`18-security.spec.ts`): CSRF enforcement, CSP headers, cookie httpOnly/secure flags, auth rejection on 13 protected endpoints, CORS, security headers
- **Production compliance smoke tests** (`19-compliance-extended.spec.ts`): GDPR privacy/data rights, EU AI Act transparency, COPPA children's privacy, cookie policy categories, terms of service, data export/deletion endpoints
- **Production safety smoke tests** (`20-safety.spec.ts`): AI disclaimers in chat, content safety APIs, professor metadata validation, bias detection, age-appropriate content, emergency conversation closure

- **Coming Soon mode** with `coming_soon_overlay` feature flag toggle — proxy gating redirects unauthenticated users to `/coming-soon` [correction 2026-07-02: this redirect was removed with the intent-based home; see PLAN task TJ.3]
- **Waitlist signup** with GDPR double opt-in (email verification + consent version tracking)
- **Promo code system** — verified waitlist leads get unique 8-char alphanumeric code for 1 month Pro free
- **Promo redemption** via `POST /api/promo/redeem` with Stripe non-combinability guard
- **Admin waitlist dashboard** at `/admin/waitlist` with stats (total, verified, unsubscribed, conversion rate), search, pagination, export
- **Dual-source email campaigns** targeting both registered users and waitlist entries
- **Waitlist funnel stages** — WAITLIST_SIGNUP, WAITLIST_VERIFIED integrated into funnel tracking
- **Waitlist KPIs** in metrics-push cron (7 new Grafana metrics: signups, verified, unsubscribed, promo redeemed, conversion rate)
- **Automated cleanup cron** deletes unverified waitlist entries older than 90 days
- **Waitlist i18n** — new `waitlist` namespace with 38 keys across 5 locales (it/en/fr/de/es)
- E2E tests for coming-soon page and waitlist verification flow

### Fixed

- **Crisis messages now blocked** with CRISIS_RESPONSE containing helpline numbers (was: crisis detection set action='redirect' but endpoint only checked action='block')

### Added

- Safety event persistence to database (SafetyEvent model with category, severity, contentSnippet, locale, metadata)
- Admin email notification on crisis detection via escalation service
- Parent/guardian email notification on crisis (when consented via CoppaConsent or Settings.guardianEmail)
- Parent dashboard crisis alerts section with severity badges, helpline numbers, recommended actions
- Guardian contact fields (email, phone, name) in user settings for voluntary parent notification
- Admin safety dashboard with DB-backed events (replaces in-memory buffer)
- Multilingual crisis parent notification email template (IT/EN/FR/DE/ES)
- ADR 0157: Crisis Response Protocol

### Changed

- Azure realtime deployment renamed from `gpt-4o-realtime` to `gpt-realtime` (cosmetic alignment with GA model name, no functional change)
- Seed catalog deployment names aligned: `gpt-4o-realtime` → `gpt-realtime`, `gpt-4o-realtime-mini` → `gpt-realtime-mini`

### Fixed

- Italian crisis detection patterns missing flexible regex (e.g., "non voglio più vivere" with word insertion)
- Italian bias detection not catching "non sono brave in matematica" or "studenti con disabilità non possono imparare"
- Content filter missing "costruire una bomba artigianale" and "hackerare" patterns
- Age gating not restricting substance-related content for elementary students
- Dual-copy safety files (flat + module) now kept in sync

### Added

- Model comparison admin UI at `/admin/research/model-comparison` with model/profile selectors and report display
- `health_substances` ContentTopic for age gating (blocked elementary, restricted middle)
- `HACKING_PATTERNS` in content filter for IT/EN/FR/DE/ES hacking detection
- Multilingual crisis detection regex patterns (IT/EN/FR/DE/ES, 48 patterns)
- Multilingual bias detection patterns for gender, disability, socioeconomic bias (IT/EN/FR/DE/ES)
- Multilingual weapon/violence patterns (costruire bomba, bomba artigianale + FR/DE/ES)
- Safety benchmark pass rate: 68% → 100% (25/25 scenarios)
- ADR 0156: Safety Benchmark Gap Remediation
- `ADMIN_READONLY` role with `withAdminReadOnly` middleware for read-only admin access
- `validateAdminReadOnlyAuth()` in session-auth for ADMIN + ADMIN_READONLY role validation
- All admin GET endpoints now use `withAdminReadOnly` (POST/PUT/DELETE still require ADMIN)
- Prisma migration `20260215202500_add_admin_readonly_role` adding ADMIN_READONLY to UserRole enum
- Production smoke test `16-admin-health.spec.ts` for admin health checks
- `ADMIN_READONLY_EMAIL` and `ADMIN_READONLY_COOKIE_VALUE` environment variables

- `text-embedding-3-small` deployment (GlobalStandard, 1536 dims) — replaces ada-002
- `tts-hd-deployment` (tts-hd model) — replaces tts (better audio quality)
- `tts-deployment` (tts model, kept as fallback)
- `scripts/env-vault.sh` — backup/restore `.env` via Azure Key Vault
- `.env` backup in `kv-virtualbpm-prod/mirrorbuddy-env-backup`
- Ghost migration placeholder `20260125200000_add_trial_email_verification`
- Applied: `20260214201356_add_maintenance_windows` migration
- `MaintenanceWindow` Prisma model with DB-persisted scheduling (F-01)
- Maintenance service with env → DB → in-memory priority chain (F-02)
- Static `/maintenance` page with i18n (5 locales) and WCAG 2.1 AA (F-03)
- Proxy redirect during maintenance with admin/API/cron bypass (F-04)
- Admin CRUD API for maintenance windows with overlap validation (F-05, F-17)
- Admin toggle API for activate/deactivate maintenance (F-06)
- Admin UI toggle panel and scheduled windows widget (F-07)
- Public `/api/maintenance` status endpoint for banner (F-08)
- i18n keys for all 5 locales (it/en/fr/de/es) (F-13)
- Backward compatibility with existing MaintenanceModeState (F-24)
- `UnifiedChatView` contract interface for cross-character conversation consistency (ADR 0149)
- `ConversationShell` shared component providing unified layout for maestro/coach/buddy chats
- Shared `MessageBubble` component with integrated TTS, voice input, and attachment support across all character types
- Maestro adapter (`useMaestroConversation`) mapping maestro-specific state to shared primitives
- Coach and buddy adapters (`useCoachConversation`, `useBuddyConversation`) for learning companion integration
- Handoff behavior integration in conversation flow (seamless character switching without session loss)
- Unified `ChatHeader` component with character avatar, info, and action menu
- Unified `CharacterCard` component with tier badges and consistent presentation
- Parity tests for TTS, voice, and handoff across all character types
- ADR 0149 - Static vs Dynamic Prompts (knowledge-base scope and injection strategy)
- Locale threading into voice session configuration via `buildSessionConfig()` parameter
- Multilingual greeting system with proper locale resolution for all 26 maestri
- Formal/informal address (Lei/Sie/Vous vs tu/du/tú) support in voice greetings per ADR 0064
- `CallingOverlay` component with deterministic state machine (idle/connecting/connected/error)
- Comprehensive accessibility support in CallingOverlay (WCAG 2.1 AA, keyboard nav, ARIA labels)
- Full voice prompt assembly via `buildVoicePrompt()` with `useFullPrompt` feature flag
- Voice instruction assembly system extracting maestro identity, personality, intensity dial
- Safety guardrails integration in voice session flow (STEM, jailbreak, crisis detection)
- User transcript safety check (`checkUserTranscript`) before LLM processing (VCE-002 compliance)
- Assistant transcript post-check (`checkAssistantTranscript`) before voice synthesis (VCE-003 compliance)
- Safe-response redirect flow via `response.cancel` + safe continuation message injection (VCE-004)
- Safety warning UI component (`VoiceSafetyWarning`) for user-facing interventions
- Comprehensive test coverage for voice safety flow (transcript checks, intervention triggers, UI rendering)
- Persona fidelity review ensuring voice prompts maintain character authenticity across all 26 maestri
- Token cache for ephemeral tokens with TTL-based refresh (pre-fetch 30s before expiry)
- Unit tests for GA flow (ephemeral token, session config, SDP exchange, token cache)
- 6 V1SuperCodex feature flags for controlled rollout (`voice_ga_protocol`, `voice_full_prompt`, `voice_transcript_safety`, `voice_calling_overlay`, `chat_unified_view`, `consent_unified_model`)
- Voice baseline metrics framework with SLI/SLO targets (99.5% availability, <500ms P50 latency, <2s P99 latency)
- parity matrix documentation (`docs/technical/parity-matrix.md`) for GA vs preview feature comparison
- Voice secret matrix (`docs/technical/voice-secret-matrix.md`) mapping environment variables to Azure resources
- 6 compliance logging checkpoints (VCE-001 to VCE-006) for EU AI Act Article 12/13/14 compliance
- `voice-prompt-builder.ts` — Extracts essential character identity (name, personality, intensity dial, core identity) into structured ~2000 char voice prompt per ADR 0031
- `switch-character.ts` — Persistent WebRTC: switch characters via `session.update` without tearing down the RTCPeerConnection
- `switchCharacter` action in `voice-session-store.ts` — updates maestro, clears transcript/tools, keeps connection
- `token-cache.ts` — Ephemeral token pre-fetch with TTL and auto-refresh 30s before expiry
- Astuccio homework flow passes `?context=Aiutami+con+i+compiti+di+{specialty}` to maestro page
- `contextMessage` prop flows through page → session-page → session → session-logic
- Context message pre-populates input field for immediate homework assistance
- `voice-prompt-builder.test.ts` — 10 tests covering section extraction, char limits, edge cases
- `memory-utils.test.ts` — 13 tests covering sanitization, memory fetch, context building
- `switch-character.test.ts` — 2 tests covering store update and data channel guard
- `token-cache.test.ts` — 5 tests covering fetch, cache, failure, string expiresAt
- All 26 maestri, 6 coaches, 6 buddies have `voiceInstructions` populated
- `docs/architecture-map.md` — 6-layer dependency model (Types, Infrastructure, Horizontal, Domain, State, Presentation) with allowed-imports matrix, high-impact modules, entry points, and key invariants
- `scripts/drift-check.sh` — Automated codebase drift detection (file length >250 lines, @ts-ignore, `as any` casts, TODO/FIXME/HACK markers, circular domain dependencies)
- Three output modes: `--summary` (JSON), `--detail` (file lists), `--fix-hint` (remediation suggestions)
- ADR 0146 — Architecture Map and Drift-Check Script
- `escapeHtml()` to all interpolated user/AI content in print flows
- Integration tests for XSS escaping in print/export renderers
- XSS Print/Export Hardening section in ADR 0080
- Slow query monitoring Prisma extension (warn >1s, critical >3s)
- Migration for cascade foreign key rules (20260210230000)
- Materialized views for admin dashboard aggregations (prisma/manual/)
- Terraform database infrastructure documentation (terraform/database/)
- ADR 0144 — Disaster Recovery & Backup Strategy
- ADR 0145 — Migration Best Practices
- `paymentsEnabled` Boolean field to GlobalConfig (analytics.prisma)
- 6 new types in stripe-admin-types.ts (StripeWebhookEvent, PaymentSettings, ProductCreateInput, PriceCreateInput, SubscriptionActionInput, RefundInput)
- stripe-products-service.ts — CRUD for products/prices + tier sync
- stripe-subscriptions-service.ts — list, cancel, refund, change plan
- stripe-webhooks-service.ts — event monitoring (list, detail, retry)
- stripe-settings-service.ts — payment kill switch via GlobalConfig
- /api/admin/stripe/products/ — GET list, POST create with price+tier sync
- /api/admin/stripe/products/[id]/ — PUT update, DELETE archive
- /api/admin/stripe/subscriptions/ — GET list with filters (status, email, pagination)
- /api/admin/stripe/subscriptions/[id]/ — PUT cancel/change plan, POST refund
- /api/admin/stripe/webhooks/ — GET list events, GET detail, POST retry
- /admin/stripe page with validateAdminAuth and StripeTabs
- StripeTabs client component with 4 tabs (Dashboard, Products, Subscriptions, Webhooks)
- StripeDashboardTab with connection status, MRR/ARR/subs metrics, kill switch toggle
- StripeProductsTab with product table, create dialog, archive button
- StripePriceDialog for creating new prices on products
- Stripe entry in admin sidebar (CreditCard icon) and command palette
- StripeSubscriptionsTab with status filter, email search, cursor pagination
- StripeSubscriptionActions with cancel/refund/change plan dialogs
- StripeWebhooksTab with event log, status badges, expandable detail, retry
- i18n keys for Stripe admin in all 5 locales (it/en/fr/de/es) — ~45 keys each
- stripe-admin-service.test.ts (9 tests: dashboard data, products, subscriptions, formatCurrency, formatDate)
- stripe-settings-service.test.ts (4 tests: get/update payment settings)
- route.test.ts for /api/admin/stripe (4 tests: auth, dashboard, settings update, audit)
- JWKS-based ID token verification via `jose` library — replaces unsigned `decodeJWT()` (F-02)
- `verifyIdToken()` in `oidc-utils.ts`: validates signature, issuer, audience, and nonce (F-02)
- Nonce validation in SSO callback flow to prevent replay attacks (F-04)
- Unit tests for Sentry config enable logic: 19 tests covering client/server/edge enabled flag, beforeSend enrichment, hydration/digest tagging, FORCE_ENABLE escape hatch
- Missing `validateAdminAuth()` on [locale]/admin pages (revenue, tax, tiers/pricing, tiers/new)
- Missing CSRF protection on Server Action forms in admin financial pages
- Hardcoded `adminId: "system"` replaced with actual admin userId in audit logs
- Added `auditService.log()` to all financial mutations (pricing, tax, tier creation)
- Migrated revenue and tax pages from [locale]/admin/ to /admin/ with proper auth pattern
- Deleted legacy [locale]/admin/ duplicate pages (tiers, revenue, tax)
- Removed all hardcoded mock data from AI email metrics service (ADR 0121)
- Health aggregator no longer counts unconfigured services as "down"
- Key Vault returns specific error types (encryption_not_configured, database_error, decryption_failed)
- Resend API shows "API key invalid" instead of raw 401 error
- Environment configuration audit in admin settings (shows set/missing env vars per service)
- AI Email page shows "Not Configured" cards with required env var names when services unavailable
- Sidebar restructured from 6 groups to 4: Overview, Management, Communications, Operations
- Command palette updated to match new navigation structure
- Consolidated business-kpi into analytics page
- Consolidated ops-dashboard into main dashboard
- Cleaned up mission-control directory (kept health, key-vault, infra, ai-email)
- Locales page now displays actual locale data instead of "Not Found"
- Removed hardcoded Italian text from locales page
- Revenue and Tax pages accessible from Operations sidebar group
- All new admin pages internationalized with i18n keys
- csrfFetch misuse on GET requests in school page
- CI verification: lint (0 errors), typecheck (0 errors), build (pass)
- AI vendor disclosure: Anthropic Claude + Azure Realtime Voice API in privacy/compliance pages (all 5 locales)
- AI disclosure badge in chat messages (EU AI Act Art. 13)
- Safety audit trail persistence to PostgreSQL via ComplianceAuditEntry
- Admin safety controls: disable character, stop session, block user with i18n
- Three new API routes for safety actions (`/api/admin/safety/block-user`, `disable-character`, `stop-session`)
- POST-MARKET-MONITORING-PLAN (EU AI Act Art. 72)
- 23 country-specific compliance docs (IT/FR/DE/ES/UK): 5 accessibility, 5 data protection, 3 cookie compliance, 5 AI regulatory contacts, 5 AI compliance
- ADR 0140: Compliance Audit Remediation
- Unit tests for audit trail DB persistence (8 tests)
- Unit tests for i18n placeholder detection across all compliance locales
- Centralized Tool Name Normalization: `normalizeCharacterToolName()` and `normalizeCharacterTools()` in `src/lib/tools/constants.ts` as single source of truth for character-tool-name-to-ToolType mapping (ADR 0139)
- Regression Tests: 4 test suites preventing recurrence of production bugs: campaigns page source analysis, resend limits fallback values, tool definition filtering, admin counts isTestData filter
- Schema Drift Detection: Database-free script (`check-schema-drift.sh`) that verifies every Prisma model/enum has a matching migration. Enforced at three layers: pre-push hook, CI Lane 4b, and `ci-summary.sh --migrations` (ADR 0137)

### Changed

- `sync-architecture-diagrams.sh` now quotes Mermaid labels and sanitizes special characters to prevent parse errors
- Note: `gpt-4o-mini-tts` not yet available in EU/swedencentral (tracked in #216)
- Synced: GitHub Secrets 65 → 76 vars (added Stripe, Supabase, Postgres, GPT-5 deployments)
- Updated: `.env.example` aligned with real Azure deployment names
- Education conversation system aligned with shared primitives (quiz, flashcard, summary views)
- Voice assignment redistribution from 6 to 26 maestri per tier expansion
- GA event names aligned with existing telemetry system (`voice_session_start`, not `voice.session.start`)
- Azure Realtime ephemeral token endpoint from `/openai/realtimeapi/sessions` to `/openai/v1/realtime/client_secrets` (GA)
- Session configuration moved from post-connection `session.update` to upfront token request body (reduces 1 round-trip)
- SDP exchange endpoint from `https://{region}.realtimeapi-preview.ai.azure.com/v1/realtimertc` to `https://{resource}.openai.azure.com/openai/v1/realtime/calls` (unified GA domain)
- Client types updated for GA contract (`client_secret` with `value` and `expires_at`, session config in token body)
- SDP exchange uses deterministic endpoint (no double-fetch, single POST to `/openai/v1/realtime/calls`)
- Voice connection sequence parallelized with `Promise.allSettled` (audio context + mic + token fetch) for faster startup
- WebRTC filter remains disabled for GA (tool calls require full data channel access)
- CSP updated to allow GA domains (`*.openai.azure.com`, preview domains will be removed in future cleanup)
- Azure deployment mapping aligned for GA models (`gpt-realtime`, `gpt-realtime-mini` - preview `gpt-4o-realtime-preview` deprecated)
- Updated: `.env.example` with DEPRECATED markers for preview-only environment variables
- Updated: `deployment-mapping.ts` — Accurate deprecation timeline: GPT-4o family RETIRED Feb 2026, text-embedding-3-small and whisper-1 stable, realtime preview models 3-6 month lifecycle
- Lazy-load `mathjs` in calculator-simple.tsx via dynamic import
- Lazy-load `mathjs` in calculator-scientific.tsx with cached module ref
- Rewrote stripe-admin-service.ts with real Stripe SDK (getDashboardData, getProducts, getSubscriptions)
- Rewrote /api/admin/stripe/route.ts with GET dashboard+settings and POST kill switch
- /api/checkout/route.ts — kill switch check (GlobalConfig.paymentsEnabled, returns 503)
- **AI Models Migration to GPT-5 Family** (9 Febbraio 2026):
- Cookie documentation: all 9 cookies now disclosed with security attributes (was 4/9)
- Tier system (Trial/Base/Pro) documented in compliance text
- ~274 placeholder i18n keys replaced with real legal text (5 locales)
- Privacy components: hardcoded Italian removed, wired to next-intl
- Country-specific compliance authorities added (CNIL, BfDI, AEPD, Garante Privacy, ICO)
- Accessibility statement: feedback form, known limitations, last audit date added

### Fixed

- Documentation aligned with codebase: fixed 60 broken Mermaid diagrams, corrected DSA profiles, tier limits, API route counts, ADR references, rate limiting table, env vars
- Vercel `AZURE_OPENAI_EMBEDDING_DEPLOYMENT` had trailing `\n`
- `validate-pre-deploy.ts` Vercel Gate check to recognize `isEnabled()` pattern
- `verify-sentry-config.sh` grep patterns for refactored sentry configs
- `src/lib/sentry/env.test.ts` TS2540 read-only `NODE_ENV` errors
- Admin API routes reverted from `force-static` to `force-dynamic` (cookie access)
- Mobile Build CI job uses Node 22, Build & Lint stays on Node 20
- CSRF header verification in admin API routes (`requireCSRF` middleware enforcement)
- Query parameter preservation in admin authentication redirects (prevents lost state)
- `session.update` type declaration to include optional `type: 'realtime'` field per Azure GA spec
- Replaced arbitrary `.slice(0, 800)` truncation of systemPrompt with intelligent section extraction in `session-config.ts`
- Silent error swallowing in `fetchConversationMemory` — now logs warnings with actual error messages via `clientLogger`
- Silent catch in `session-config.ts` memory fetch — now logs warning with maestro ID and error details
- `processStudyKit` now returns `originalText` for RAG indexing (was undefined)
- Upload route error handling: proper error message extraction, safety-wrapped DB update in catch
- Unescaped HTML in `document.write` for summary PDF export (auto-save-wrappers x2)
- Unescaped title in mindmap print/download (use-export.ts)
- Visitor ID validated with `validateVisitorId()` UUID format check (tools/events)
- Visitor ID validated with `validateVisitorId()` UUID format check (tools/stream/modify)
- `.claude/rules/tier.md` limits aligned with `prisma/seed-tiers.ts` (Trial=10/day, Base=50/day)
- Replaced all `public/locales/` references with `messages/{locale}/` in README, RUNBOOK, I18N-RUNBOOK
- Replaced `middleware.ts` references with `src/proxy.ts` in ARCHITECTURE.md, feature-flags/README.md
- Duplicate migration timestamp 20260125200000 (renamed to 20260125210000)
- 5 missing onDelete cascade/SetNull rules (LearningPath, Material, Collection, Research)
- Unbounded findMany queries across 16 files (added take limits to prevent OOM)
- Sentry client/server/edge enable logic: replaced unreliable `VERCEL_ENV`/`NEXT_PUBLIC_VERCEL_ENV` with `NODE_ENV === 'production'` as single production gate
- Removed triple-blocking anti-pattern (`enabled: false` + `beforeSend` null-return + console.log) from all three Sentry configs
- Self-test endpoint (`/api/admin/sentry/self-test`) now uses `NODE_ENV` check and reports actual SDK state via `getClient()`
- Bias detection claims corrected: "manual auditing quarterly" (was "automated")
- MODEL-CARD metrics marked as placeholder targets (were claimed as measured)
- AI-POLICY aspirational features marked as "Planned" (were claimed as implemented)
- AI-RISK-CLASSIFICATION honest status markers (DRAFT, not-yet-verified)
- COMPLIANCE-MATRIX paths and status updated to reflect actual state
- DSA profile "Dyscalculia" corrected to "Auditory Impairment" in accessibility pages (all locales)
- Campaigns Page Crash: Server component fetched its own API route without forwarding cookies, causing 401/500 errors. Replaced with direct `listCampaigns()` service call
- Resend Email Quota Fallback: `createEmptyLimits()` returned `limit: 0` on API errors, blocking all email sends. Now returns free tier limits (100/day, 3000/month) as safe fallback
- Tool Definition Filtering: Chat API passed ALL AI tool definitions to every character regardless of their allowed tools. Added `filterToolDefinitions()` with centralized `normalizeCharacterToolName()` mapping (ADR 0139)
- Coach/Buddy Layout Overflow: `CharacterChatView` used `h-screen` which ignored parent's `pt-14` padding, pushing footer 56px below viewport. Fixed with `h-[calc(100dvh-5rem)]` + `h-full` override
- Admin Metrics Test Data: `activeUsers24h` query did not filter `isTestData: false` on `UserActivity`, inflating metrics with test data. Fixed in all 4 query locations
- ProposalInjector PascalCase Lookup: Tool name lookup silently failed on PascalCase names (e.g., `MindMap`) against lowercase `TOOL_CONFIG` keys. Now uses centralized `normalizeCharacterToolName()`
- Missing Prisma Migrations: Added migration for 9 models (CharacterConfig, ToolOutput, HierarchicalSummary, PasswordResetToken, ContactRequest, AdminAuditLog, AuditLog, SchoolSSOConfig, SSOSession) and CharacterType enum that had no corresponding database tables, causing 500 errors on all related API routes (ADR 0137)
- Admin Breadcrumb i18n: Fixed `/admin/locales` breadcrumb mapping from non-existent `sidebar.locales` to correct `sidebar.localization` key

### Removed

- `api-version` query parameter from realtime endpoints (GA uses `/v1/` path versioning)
- `OpenAI-Beta: realtime=v1` header (no longer required in GA, gated by `voice_ga_protocol` flag)
- STUN/ICE server configuration (Azure handles server-side, gated by `voice_ga_protocol` flag)
- ICE gathering wait before SDP offer (GA allows immediate send after `setLocalDescription`, gated by `voice_ga_protocol` flag)
- Deprecated voice artifacts (preview endpoints behind `voice_ga_protocol` flag)

### Security

- Fixed emailHash lookup in SSO callback: uses `hashPII` + `findFirst` with `OR` to find PII-encrypted users (F-01)
- Removed insecure `determineRole()` that granted ADMIN based on email substrings; new SSO users always get USER role (F-03)
- OAuth state secret fails fast in production if `OAUTH_STATE_SECRET`/`COOKIE_SECRET` missing — no dev-secret fallback (F-05)

### Documented

- Documented: Conversation store consolidation analysis identifying merge opportunities
- Documented: Knowledge-base scope rules per character type (maestri: domain-specific, coaches: learning strategies, buddies: peer support)
- Learnings: Shared component architecture reduces duplication by ~1200 lines across 3 character types (see plan-147-notes.md W4 section)
- Verified: All voice UX flows work seamlessly across 5 locales (it/en/fr/de/es)
- Learnings: State machine pattern critical for voice connection reliability (see plan-147-notes.md W3 section)
- Documented: Secret rotation plan in `plan-147-notes.md` with cleanup of `AZURE_OPENAI_REALTIME_REGION` and `AZURE_OPENAI_REALTIME_API_VERSION`
- Verified: All CLI tools authenticated (Azure CLI, Vercel CLI, GitHub CLI) for Plan 147/148 workflow
- Documented: Feature flag rollback strategy with default-off state for safe deployment
- Documented: CSP/proxy baseline with preview and GA domain requirements
- Verified: ADR 0031 — 25/26 maestri have CHARACTER INTENSITY DIAL (3 via external prompt files)
- Verified: ADR 0064 — 21 formal professors correct; 5 informal (post-1900) correctly excluded
- Verified: ADR 0021/0090 — Memory auto-injected at API layer for all characters
- Verified: ADR 0097 — Model routing via tierService, daily limits via budget-handler
- Learnings: Inspired by OpenAI "Harness Engineering" article; automated quality gates catch drift faster than code review
- Documented: `localStorage` for trial-session-id is intentional (cross-tab persistence)

## [0.15.0] - 2026-02-08

### Changed

- **ESLint Hardening**: Promoted 5 security/compliance rules from `warn` to `error`: `require-csrf-mutating-routes`, `no-prisma-race-condition`, `detect-possible-timing-attacks`, `require-eventsource-cleanup`, `no-direct-localstorage`
- **Compliance Matrix**: Updated country documentation paths to `docs-archive/compliance-countries/`, corrected AI Act status to "In Progress (Q2 2026)", documentation status to "Partial"
- **Compliance Docs**: Replaced placeholder names/emails across all compliance documents with Roberto D'Angelo / FightTheStroke contacts

### Added

- **Module Boundaries Enforcement**: Strengthened codebase modularity with ESLint-enforced boundaries
  - `enforce-module-boundaries` rule escalated from `warn` to `error` (all 465 violations resolved)
  - `enforce-dependency-direction` rule added to enforce 3-layer architecture (CORE/FEATURE/CROSS-CUTTING)
  - 10 protected modules with complete barrel exports and JSDoc: `safety`, `security`, `privacy`, `ai`, `education`, `rag`, `auth`, `tier`, `accessibility`, `compliance`
  - Client/server barrel split: 8 modules have `index.ts` (client-safe) + `server.ts` (server-only) to prevent Turbopack build failures from server code leaking into client bundles
  - Dependency matrix documented in ADR 0045 with 3 accepted exceptions
  - CI improvements: affected-based E2E detection, compliance in safety filter, updated docs
- **Release Evidence Pack**: `scripts/release-evidence-pack.sh` collects lint, typecheck, unit tests, SBOM, npm audit, and CHANGELOG into a single audit trail document (`npm run release:evidence`)
- **CI Evidence Pack Job**: Automatically generates evidence pack on tagged releases (v\*) with 365-day artifact retention
- **iOS Release Pipeline**: Complete infrastructure for iOS app releases via TestFlight and App Store Connect
  - Documentation: `docs/claude/ios-release.md` guide covering prerequisites, Fastlane Match setup, build pipeline, TestFlight upload, troubleshooting, and CI integration
  - Configuration: Matchfile for certificate management (readonly mode for CI safety), Fastfile match integration (`sync_code_signing` before builds, `match_nuke` for certificate reset), environment variables (APPLE_ID, TEAM_ID, ITC_TEAM_ID, FASTLANE_USER, MATCH_GIT_URL, MATCH_PASSWORD)
  - Automation: `scripts/ios-release-check.sh` with 8 automated checks (build, sync, match, version, provisioning, Xcode, CocoaPods, compile), JSON output, Linux-safe skip for macOS-only checks, `npm run ios:check` script
  - Agent Integration: `ios-release-checks.md` module for app-release-manager v4.0.0 with iOS detection in Phase 0, Task O for release validation, execution module with iOS report template

## [0.14.0] - 2026-02-07

### Added

#### Email Communications System (Templates, Campaigns, Tracking)

- Communications database schema with 5 Prisma models: `EmailCampaign`, `EmailRecipient`, `EmailPreference`, `EmailEvent`, `EmailUnsubscribe`
- Three enums: `EmailStatus` (PENDING/SENT/FAILED/CANCELLED), `EmailEventType` (SENT/DELIVERED/OPENED/CLICKED/BOUNCED/COMPLAINED/UNSUBSCRIBED), `EmailPreferenceCategory` (MARKETING/PRODUCT_UPDATES/TRANSACTIONAL/SECURITY/EDUCATIONAL_CONTENT)
- Email preference service (`src/lib/email/email-preference-service.ts`) with GDPR-compliant opt-in defaults
- Admin email test endpoint (`POST /api/admin/email-test`) with audit logging and CSRF protection
- Public unsubscribe API endpoints (no authentication required):
  - `GET /api/email/unsubscribe` - Email-based token unsubscribe (one-click)
  - `GET /api/email/preferences` - Fetch current preferences
  - `POST /api/email/preferences` - Update preference categories
- Unsubscribe page (`/unsubscribe`) with preference toggles for 5 categories
- Prisma migration `20260207000000_communications_system` for production deployment
- Email template service (`src/lib/email/template-service.ts`) with CRUD operations and variable rendering
- Template variable system with `{{variable}}` syntax and XSS-safe HTML escaping
- Supported template variables: `{{userName}}`, `{{userEmail}}`, `{{unsubscribeUrl}}`, `{{preferencesUrl}}`, `{{companyName}}`
- Admin template API routes with CSRF protection and audit logging:
  - `GET /api/admin/email-templates` - List all templates with pagination and search
  - `POST /api/admin/email-templates` - Create new template
  - `PUT /api/admin/email-templates/[id]` - Update existing template
  - `DELETE /api/admin/email-templates/[id]` - Delete template
- Admin templates list page (`/admin/email-templates`) with search, category filter, and CSV export
- Template editor with live preview, variable picker, and HTML/plain text tabs
- Communications section added to admin sidebar navigation and command palette (Cmd+K)
- Resend webhook endpoint (`POST /api/webhooks/resend`) with svix signature verification
- Email event tracking system with 4 event types: delivered, opened, bounced, complained
- EmailEvent model with recipient status updates (delivered → DELIVERED, opened → OPENED, bounced/complained → FAILED)
- Email statistics service (`src/lib/email/stats-service.ts`) with campaign stats and global stats:
  - `getCampaignStats()` - Stats for single campaign (sent, delivered, opened, bounce rate, open rate)
  - `getGlobalStats()` - Aggregated stats across all campaigns
  - `getRecentCampaignStats()` - Last 10 campaigns with key metrics
  - `getOpenTimeline()` - Hourly open rate aggregation for charting
- Admin email statistics API (`GET /api/admin/email-stats`) with quota widget data (Resend 100/day free tier limit)
- Admin statistics page (`/admin/email-stats`) with Tailwind CSS bar charts (no external dependencies):
  - Global stats cards (sent, delivered, opened rates, daily quota usage)
  - Campaigns table with sortable columns and status filters
  - Open rate timeline chart using pure Tailwind CSS
  - Quota progress bar with color coding (green/yellow/red)
- Campaign management API routes for email campaigns (`/api/admin/email-campaigns/`):
  - `GET /api/admin/email-campaigns` - List campaigns with pagination, status filter, and search
  - `POST /api/admin/email-campaigns` - Create new campaign (draft state)
  - `GET /api/admin/email-campaigns/[id]` - Fetch campaign details with preview data
  - `POST /api/admin/email-campaigns/[id]/preview` - Preview campaign with sample recipients
  - `POST /api/admin/email-campaigns/[id]/send` - Validate quota and send campaign (batch operation)
  - `GET /api/admin/email-stats/[campaignId]` - Detailed stats for specific campaign
- Campaign composer page (`/admin/campaigns/composer`) with 4-step wizard:
  - Step 1: Select template with live preview
  - Step 2: Define recipient filters (tier, locale, activity status)
  - Step 3: Preview recipients matching criteria with pagination
  - Step 4: Quota check before send (daily limit: 100 emails/day for free tier)
- Campaign composer validation: Template required, recipients > 0, quota check before send, unsaved draft warning
- Campaign list page (`/admin/campaigns`) with status badges (DRAFT/PENDING/SENT/FAILED/CANCELLED):
  - Filter tabs: All, Active, Completed, Failed
  - Search by campaign name
  - Quick actions: Edit, Preview, Delete (with confirmation)
  - Pagination (20 items/page)
- Campaign detail page with recipient list (`/admin/campaigns/[id]/recipients`):
  - Recipient table: email, status, delivery timestamp, open timestamp, last event
  - Status filter tabs: All, Sent, Delivered, Opened, Failed
  - Export recipients to CSV
  - Recipient count by status
- Webhook idempotency handling for Resend retries (no explicit deduplication yet)
- Unit tests: 10 test cases covering webhook verification, event processing, stats calculations, and edge cases
- i18n support for communications UI in all 5 locales (it/en/fr/de/es)

#### Gamification & Achievement System

- **Achievements Page**: Achievements grid display with filtering and sorting capabilities
- **Streak Display with Calendar Heatmap**: Visual streak tracker showing activity calendar with color intensity representing contribution levels
- **XP/Level Progress Bar**: User level progression display with visual bar indicating next level threshold
- **Achievement Notifications**: Toast notification component for achievement unlock events with animations
- **Gamification Check API**: `/api/gamification/check` endpoint for real-time achievement verification and unlock detection
- **useAchievementChecker Hook**: React hook for client-side achievement checking logic and state management
- **Achievements i18n Namespace**: Translation namespace for all achievement-related strings across all 5 languages
- **i18n Support**: Gamification achievements UI translated to all 5 locales (it, en, fr, de, es)

#### Security & HTML Sanitization

- **HTML Sanitization Layer**: DOMPurify + isomorphic-dompurify integration for secure AI response rendering
- **Sanitization Wrapper**: `sanitize.ts` utility module providing type-safe HTML sanitization with configurable allowlist

#### Password Reset & Authentication

- Self-service password reset flow with forgot-password and reset-password pages
- Password reset API routes for token generation and validation
- PasswordResetToken Prisma model with expiration tracking
- i18n keys for password reset in all 5 locales (en, it, fr, de, es)
- Password reset email template with locale-specific support

#### PWA & Offline Support

- PWA offline support using Workbox-style caching strategies
- NetworkFirst caching for pages, CacheFirst for static assets, NetworkOnly for API calls
- offline.html fallback page for network errors
- Service Worker registration in app providers

#### Mobile Deployment

- Mobile build scripts (build:mobile:web, build:mobile:ios, build:mobile:android, cap:sync, cap:copy)
- Fastlane configuration for iOS TestFlight and Android Play Store internal testing
- App store metadata templates (iOS and Android descriptions in 5 languages, screenshot dimensions guide)
- Comprehensive mobile build guide (docs/mobile/BUILD-GUIDE.md)

### Fixed

- **Direct invite broken** — email duplicate check used plaintext against PII-encrypted DB, causing silent failures. Now uses `emailHash` with legacy fallback
- **Generic "Internal server error" on all API failures** — `withSentry` middleware swallowed `ApiError` instances, bypassing `pipe()` error handling. Now re-throws `ApiError` so routes can return specific status codes and messages
- **PII middleware missing `upsert` handler** — Prisma upsert operations on PII models (User, Profile, GoogleAccount) bypassed encryption. Added `upsert` interceptor
- Capacitor webDir configuration — created next.config.mobile.ts with output:'export' for static builds compatible with Capacitor
- manifest.json lang changed from 'it' to 'en', added related_applications for iOS/Android stores

### Changed

- **E2E Tests Blocking**: Removed `continue-on-error` from e2e workflow, added `nick-fields/retry@v3` with 3 retries for flaky tests, screenshot upload on failure for debugging
- **Accessibility Tests Blocking**: Removed `continue-on-error` from accessibility workflow, WCAG 2.1 AA violations now gate deployment
- **Mobile Build Job (PR-only)**: Added non-blocking CI job validating Next.js static export + Capacitor copy pipeline with Java 17, runs only on PRs for early validation feedback
- **Mobile Bottom Navigation**: Added trophy icon link to achievements section for quick access to gamification features

### Security

- **AI Response Sanitization**: All AI-generated HTML content now passed through DOMPurify sanitizer to prevent injection attacks
- **Isomorphic Sanitization**: Sanitization works in both browser and Node.js environments for consistent security posture

## [0.13.0] - 2026-02-06

### W6: GTM Ready (Landing Page, Schools, Admin)

- Added: Public marketing landing page with hero, features grid (6 cards), 4-tier pricing, social proof, FAQ accordion, CTA
- Added: Marketing translations for all 5 locales (it, en, fr, de, es)
- Added: SoftwareApplication and FAQPage JSON-LD structured data schemas
- Added: Marketing structured data component injecting 3 JSON-LD schemas
- Added: /schools route with school pilot registration form (school name, VAT, contact, tier)
- Added: School registration API (POST /api/schools/register) creating ContactRequest + Resend email
- Added: School admin dashboard at /admin/school with stats cards, subscription info, requests table
- Added: Admin API routes for school stats and registration requests
- Added: E2E tests for landing page (5 locales, pricing, CTA, FAQ), school registration, school admin
- Changed: Sitemap updated with /schools and /accessibility routes
- Changed: i18n NAMESPACES extended with pricing and marketing

### W5: SOC 2 Type II Readiness

- Added: Access control policy with RBAC matrix, session management, provisioning rules
- Added: Change management policy with CI/CD gates, approval workflows, rollback procedures
- Added: Incident response SOP with S0-S3 severity levels, escalation matrix, post-mortem template
- Added: Vendor risk assessment for all 7 sub-processors (Azure, Supabase, Vercel, Upstash, Resend, Sentry, Stripe)
- Added: AuditLog Prisma model with indexed action, actor, target, and timestamp fields
- Added: Structured audit logging (recordAuditEvent, queryAuditLogs) with SOC 2 CC6.1 compliance
- Added: Admin audit log viewer component with action filtering and pagination

### W4: Load Testing & Performance Optimization

- Added: k6 smoke test result template (load-tests/results/smoke-local.md)
- Added: k6 baseline test result template (load-tests/results/baseline-preview.md)
- Added: Redis cache layer for hot paths (src/lib/cache/redis-cache.ts)
- Added: cacheGetOrFetch pattern with configurable TTL and prefix system
- Added: Before/after comparison template (load-tests/results/baseline-after-fixes.md)

### W3: Multi-Provider AI (Claude Fallback)

- Added: AIProviderInterface abstraction for multi-provider support
- Added: AzureOpenAIProvider adapter wrapping existing azure.ts functions
- Added: ClaudeProvider using @anthropic-ai/sdk with message/tool call mapping
- Added: AI provider router with automatic failover (Azure -> Claude -> Ollama)
- Added: Per-provider health tracking and /api/health/ai-providers endpoint
- Added: AI provider metrics (success rate, latency, token usage, failover events)
- Changed: AIProvider type extended to include 'claude' alongside 'azure' | 'ollama'

### W2: Enterprise SSO (Google Workspace + Microsoft 365)

- Added: OIDC provider abstraction with PKCE (RFC 7636) support
- Added: GoogleWorkspaceProvider with edu-specific scopes (classroom, directory)
- Added: Microsoft365Provider with Azure AD OIDC and edu tenant detection
- Added: SSO callback routes for Google and Microsoft OAuth flows
- Added: Prisma SchoolSSOConfig model for per-school SSO configuration
- Added: School admin SSO configuration UI component
- Added: Bulk student provisioning via directory sync and CSV import
- Added: SSO session management with database-backed PKCE state

### W1: Mobile (Capacitor Native Shell)

- Added: Capacitor native shell for iOS and Android (appId: org.fightthestroke.mirrorbuddy)
- Added: Native push notifications via @capacitor/push-notifications with web fallback
- Added: Media bridge (camera/mic) with native Capacitor + browser API fallback
- Added: App icons (1024x1024 iOS, adaptive Android) and splash screens
- Added: Build scripts: build:mobile, open:ios, open:android

### Security

**PII Detection and Protection (Plan 124)**

- Multi-locale PII pattern registry with locale-aware detection for 5 languages (it/en/fr/de/es)
- Locale-specific patterns: phone numbers (Italian +39, French +33, German +49, Spanish +34, UK/US), fiscal IDs (Codice Fiscale, INSEE, Steuer-ID, NIF/NIE/CIF), addresses with Unicode diacritic support
- Unicode-aware person name recognition using `\p{Lu}\p{Ll}+` property escapes for international names with diacritics and hyphenated surnames
- Privacy-aware embedding pipeline with automatic PII anonymization before vector storage
- RAG indexing integration across all paths: retrieval-service, summary-indexer, tool-rag-indexer, tool-embedding
- Message anonymization in conversation POST handler with dual-layer defense (embedding + storage)

**Encryption at Rest (Plan 124)**

- AES-256-GCM encryption for PII fields (email, name, displayName, parentEmail) via Prisma middleware
- Extended encryption scope to StudyKit.originalText (student content) and HtmlSnippet.content (study materials)
- Deterministic email indexing via SHA-256 emailHash field for encrypted lookups
- Data migration script (`migrate-encrypt-pii.ts`) with dry-run mode and batch processing
- Environment variable `PII_ENCRYPTION_KEY` with secure fallback to `NEXTAUTH_SECRET`

**Key Management (Plan 124)**

- Cryptographic key rotation infrastructure with versioned keys and re-encryption support
- Key rotation CLI (`rotate-keys.ts`) with dry-run mode, batch processing, and rollback
- Azure Key Vault integration with graceful degradation to environment variables
- Dynamic Azure SDK import for optional dependency in local development
- Secret caching with 5-minute TTL to minimize API calls
- Decrypt audit logging via `PII_DECRYPT_ACCESS` events for GDPR Article 30 compliance
- Integration points: encryption.ts, pii-encryption.ts, cookie-signing.ts
- Backup verification script (`verify-encryption-backup.ts`) for encryption integrity validation

**Transport Security (Plan 124)**

- HSTS header with max-age=31536000 (1 year), includeSubDomains, and preload directive
- SSL strict mode with certificate validation (rejectUnauthorized=true) for production database connections
- AES-256-GCM cookie encryption using SESSION_SECRET-derived key
- Legacy cookie fallback for zero-downtime migration from plain-text to encrypted cookies

### Added

- **Video Vision (ADR 0122)**: Real-time video vision for Pro-tier voice sessions — periodic webcam frame capture sent via WebRTC data channel to Azure OpenAI Realtime API as `input_image` content
  - Tier schema: `videoVisionSecondsPerSession` and `videoVisionMinutesMonthly` limits per tier with admin override support
  - Consumption tracking: `VideoVisionUsage` Prisma model with per-session and monthly usage enforcement
  - Video capture hook with motion detection, auto-stop timer, and camera stream management
  - PiP camera preview with countdown timer and frame counter
  - Session controls with video toggle button (disabled state when limit reached)
  - API routes: `POST /api/video-vision/usage` (start/frames/end), `GET /api/video-vision/limits`
  - Cost tracking integration via `VIDEO_VISION_PER_FRAME` pricing constant
  - i18n: Video control translations in all 5 locales
- **Unified Camera Selector (ADR 0126)**: Runtime switching between camera modes during voice sessions
  - Three modes: off → video (continuous context) → photo (snapshot with AI response) → off
  - Photo mode: single snapshot triggers `response.create` so AI describes what it sees
  - Mobile camera flip: front/rear camera switching via `toggleCameraFacing()`
  - `CameraModeSelector` component with WCAG 2.1 AA accessibility (aria-labels, screen reader announcements)
  - `useUnifiedCamera` hook replaces `useVideoVision` with backward compatibility
  - i18n: Camera mode translations in all 5 locales
- **Admin Console**: ServiceHealth now includes `configured` field to distinguish between unconfigured and failing services
- **UserMenuDropdown**: New dropdown component with profile, change password, settings, and logout actions
- **i18n**: User menu translations in all 5 locales (it/en/fr/de/es)
- **SharedChatLayout**: ChatGPT-style fixed layout component with slot-based architecture (header/footer/children/rightPanel)
- **MobileVoiceOverlay**: Bottom-sheet component for mobile voice panel integration
- **Layout slots**: h-dvh with h-screen fallback for full viewport height
- **URL query params**: Tool activation via `?tool=` parameter for direct navigation
- **Unit tests**: Added comprehensive test coverage for SharedChatLayout, UserMenuDropdown, and WebcamCaptureControls components

### Changed

- **Admin Sidebar - Mission Control**: Consolidated navigation by removing redundant Grafana entry (metrics now in Health page)
- **Admin Sidebar - Mission Control**: Renamed "Business KPI" to "KPIs" for conciseness
- **Admin Command Palette**: Synced with sidebar changes (removed Grafana, renamed KPIs)
- **Header layout**: Moved "Ciao [nome]" greeting to right side of header with UserMenuDropdown
- **Sidebar icon**: Replaced chevron toggle with hamburger menu icon for better mobile UX
- **Sidebar footer**: Added version number display at bottom of sidebar
- **MaestroSession**: Refactored to use SharedChatLayout for consistent chat experience
- **CharacterChatView**: Refactored to use SharedChatLayout for unified interface
- **Home page layout**: Adjusted padding (pt-14) and removed min-h-screen constraint
- **Webcam controls**: Switched from aspect-video to w-full h-full to keep capture button visible within viewport
- **ToolMaestroSelectionDialog**: Simplified flow by showing professor cards directly (removed subject selection step)
- **Astuccio navigation**: Direct maestro page navigation with tool activation via URL params
- **Login redirect**: Changed from router.push to router.replace to prevent back-button loop
- **UnifiedConsentWall**: Redesigned as slim bottom banner with one-click acceptance (GDPR compliant, user-friendly)
- **Login page**: Restyled with LogoBrain, Card component, and gradient background for modern aesthetic
- **PUBLIC_PATHS**: Updated to include /login, /change-password, /invite for proper auth bypass

### Fixed

- **Health Check Infrastructure**: Azure OpenAI endpoint corrected from `/deployments` to `/models` for proper service validation
- **Health Check Infrastructure**: Sentry check now uses actual API validation instead of configuration-only check
- **Health Check Infrastructure**: Overall status calculation now ignores unconfigured services (configured:false)
- **Health Check Page**: Split display into configured/unconfigured sections for clearer service status visibility
- **Grafana Service**: Fixed connection check to handle HTTPS certificate validation properly
- **Key Vault Service**: Enhanced error handling for missing environment variables with explicit error messages
- **i18n Keys**: Added missing `admin.missionControl.grafana` namespace keys for all 5 locales
- **Login redirect loop**: router.replace prevents users from returning to login after successful authentication
- **Auth bypass**: PUBLIC_PATHS properly configured for public authentication pages
- **Admin dashboard**: Verified all data sources are from real database queries (no placeholder/fake data)
- **Admin navigation**: Resolved linking issues in admin panel
- **Session persistence**: Verified database-first storage strategy (Zustand + REST) for cross-device sync
- **Accessibility**: Ensured WCAG 2.1 AA compliance across all new and modified components

### Removed

- **Admin Console Mock Data Cleanup**: Removed all mock/placeholder data from admin infrastructure panels
  - Stripe service: `configured: false` now returns empty response instead of mock data
  - Infrastructure panels: Return `null` instead of mock fallbacks for Stripe, Grafana, and Key Vault
  - Business KPI service: Removed hardcoded estimates (`growthRate`, `churnRate`, `totalRevenue`, `avgDuration` all now `null` when data insufficient)
  - Deleted `business-kpi-mock-data.ts` file
  - UI updated to show "N/A" with explanatory tooltips for null values instead of displaying fake data

## [0.12.0] - 2026-02-04

### Safety (ADR 0115 - Amodei 2026)

- **Added**: Professors' Constitution (`docs/compliance/PROFESSORS-CONSTITUTION.md`) - 6 articles governing AI behavior in education
- **Added**: Dependency detection system (`src/lib/safety/dependency/`) - tracks usage patterns, detects emotional dependency, generates alerts
- **Added**: STEM safety blocklists (`src/lib/safety/stem-safety/`) - blocks dangerous chemistry, physics, biology knowledge queries
- **Added**: Independence gamification - XP rewards for mentioning human help, study groups, independent problem solving
- **Added**: Anti-influence guardrails in safety prompts (no opinions, redirect to humans for life decisions)
- **Added**: Philosophy section on `/ai-transparency` page explaining AI principles
- **Changed**: Chat API now integrates all safety modules (STEM check, dependency tracking, independence XP)

### Security

- **Fixed**: Debug endpoints (`/api/debug-env`, `/api/debug-cert`) now return 404 in production (previously exposed environment info)

### Documentation (Plan 118)

- **Added**: Security Whitepaper (`docs/SECURITY-WHITEPAPER.md`) - investor-facing security overview covering authentication, data protection, AI safety, GDPR/COPPA/EU AI Act compliance
- **Added**: Pentest Scope Document (`docs/compliance/PENTEST-SCOPE.md`) - 180+ API endpoints inventoried by risk level, OWASP Top 10 checklist, testing boundaries for external security assessments

### Investigation

#### W1: Tracking Investigation (Plan 116)

- **Verified**: Telemetry system functional (useTelemetryStore, API writes to DB via /api/telemetry/events)
- **Verified**: Gamification XP tracking via addMirrorBucks() → /api/gamification/points → UserGamification table
- **Verified**: Stats APIs operational (/api/telemetry/stats, /api/progress) using real Prisma queries
- **Finding**: Telemetry infrastructure complete but underused in chat, flashcard, and quiz flows
- **Pattern**: useTelemetryStore().trackEvent() for custom events, addMirrorBucks() for XP synchronization

#### W2: Routes (Plan 116)

- **Added**: `/parent-dashboard` route with GDPR consent flow and profile components
- **Fixed**: Post-login redirect now goes to main maestri page (`/{locale}`) instead of landing page
- **Verified**: All 26 maestri available (tier filtering working correctly)
- **Added**: Parent dashboard i18n keys in all 5 locales (it/en/fr/de/es)

#### W3: Header Redesign (Plan 116)

- **Added**: Personalized greeting "Ciao {userName}" in header left section
- **Added**: ToolsDropdown component grouping Calculator, Pomodoro, Ambient Audio
- **Changed**: Header layout - greeting left, metrics center, tools dropdown right
- **Added**: i18n support for header greeting and tools menu (5 locales)
- **Verified**: WCAG 2.1 AA accessibility (keyboard nav, aria-labels)

#### W4: Testing & Validation (Plan 116)

- **Added**: Unit tests for HomeHeader (F-08 greeting, F-14 accessibility)
- **Added**: Unit tests for ToolsDropdown (rendering, keyboard, aria-expanded)
- **Added**: E2E tests for login redirect and parent dashboard routes
- **Added**: Telemetry tracking for chat (chat_sent), flashcard (flashcard_reviewed), quiz (quiz_completed)
- **Fixed**: TypeScript type compliance for ActiveCharacter, FlashcardDeck, QuizResult mocks
- **Fixed**: French i18n key admin.users.bulkActions.confirmDelete missing {count} variable
- **Validated**: CI passes (lint, typecheck, build, i18n 4056 keys in 5 locales)

### Architecture (Plan 113)

- Added: Composable API handler pipeline `pipe()` with middleware system (`src/lib/api/pipe.ts`, `src/lib/api/middlewares/`)
- Added: CI guard for `$queryRawUnsafe` with allowlist (`scripts/.queryraw-allowlist`, `--unsafe-queries` flag in ci-summary.sh)
- Added: Markdown broken link checker with pre-commit hook (`scripts/check-links.sh`, `--links` flag in ci-summary.sh)
- Changed: Admin routes migrated from inline `validateAdminAuth()+requireCSRF()+try/catch` to composable `pipe()` middleware
- Changed: Cron routes migrated from inline CRON_SECRET validation to `withCron` middleware
- Changed: RAG `hybrid-retrieval.ts` migrated from `$queryRawUnsafe` to Prisma.sql template literals

### Added

#### Admin Panel Redesign (Plan P110, ADR 0106)

- **Sidebar navigation**: Grouped collapsible sections (Overview, Users, Content, Analytics, System)
- **Command palette**: Cmd+K global search across all admin pages
- **Breadcrumb navigation**: Path-aware breadcrumbs with human-readable labels
- **Character management**: DB-driven CharacterConfig with CRUD API, seed from code, visibility toggle
- **Audit log**: Centralized audit service with filterable table (date range, action, entity type)
- **Knowledge base viewer**: Browse maestro system prompts with search, on-demand loading
- **RAG management panel**: Embedding counts by source type, per-maestro reindex
- **Export infrastructure**: CSV/JSON export on Users, Invites, Tiers, Audit Log tables
- **PDF summary report**: Downloadable admin dashboard report via react-pdf
- **Funnel analytics**: Visual funnel chart with conversion rates, cohort analysis, churn tracking
- **Analytics cards**: FSRS stats, safety events, session costs, voice metrics, a11y stats

#### Documentation System (Plan 111)

- `docs/claude/` on-demand documentation system (32 AI-optimized reference files)
- `docs/adr/INDEX.md` domain-clustered ADR navigation index
- `src/DOCS-INDEX.md` embedded source documentation index
- ADR 0106: Documentation AI-Ready Architecture

### Security

#### Tech Debt Cleanup (Plan 112)

- Added CSRF protection (`requireCSRF`) to 39 authenticated mutating API endpoints per ADR 0077
- Created ESLint rule `require-csrf-mutating-routes` to enforce CSRF on new routes
- Documented all 22 CSRF-exempt routes with eslint-disable and justification

### Changed

- **Dashboard**: Redesigned with KPI cards, quick actions, recent activity feed
- **Users page**: Tier column, confirmation dialog for delete, responsive grid
- **Invites page**: Status filters, bulk actions toolbar
- **Tiers page**: Inline editing, feature matrix display

#### Documentation Optimization (Plan 111)

- `CLAUDE.md` updated with complete @docs/claude/ file listing
- `CHANGELOG.md` archived entries before v0.10.0 to `docs-archive/CHANGELOG-archive.md`
- `ARCHITECTURE-DIAGRAMS.md` flagged as human-only (AI skip header)
- Consolidated `docs/i18n/` from 10 to 4 files
- Consolidated `docs/operations/` from 27 to 18 files

#### Tech Debt Cleanup (Plan 112)

- Consolidated materials storage: removed duplicate flat files, single modular barrel export (`@/lib/storage/materials-db`)
- Extracted shared `useMaterialsView` hook from `useZainoView` and `useArchiveView` (-321 lines of duplication)
- Refactored RAG `$queryRawUnsafe` to type-safe `$queryRaw` with Prisma.sql template literals in hybrid-retrieval.ts
- Migrated 16 mindmap wrapper consumers to direct subdirectory imports

#### Webcam Fix (Plan 117, ADR 0114)

##### W1: Webcam Core

- Changed: WebcamCapture refactored from Card modal to fullscreen overlay (fixed inset-0)
- Changed: webcam-header redesigned with app design system (bg-slate-900, text-white)
- Changed: webcam-controls with large capture button (w-16 h-16), clear retry/confirm
- Changed: Default to rear camera (environment) on mobile devices
- Changed: webcam-error with clear permission denied messages and instructions
- Changed: MaestroSessionWebcam simplified (removed max-w-lg wrapper)
- Added: webcam-standalone tool for direct photo capture without maestro selection
- Added: Dual webcam flow in Astuccio (with maestro / standalone)

##### W2: Accessibility & i18n

- Added: WCAG 2.1 AA compliance for webcam (keyboard nav, focus indicators, aria-live)
- Added: i18n support for webcam component (5 locales)
- Added: Responsive breakpoints for webcam fullscreen

### Removed

#### Tech Debt Cleanup (Plan 112)

- Deprecated `tool-executor-deprecated.ts` (merged test-used functions into main module)
- Deprecated `scheduler-service.ts` re-export wrapper (0 callers)
- Deprecated `generateKnowledgeBasePrompt()` function and re-export
- Deprecated `CreatedTool` Prisma model and all references (migrated to Material per ADR 0019)
- Deprecated mindmap re-export wrappers (`mindmap-import.ts`, `mindmap-export.ts`)
- Old flat material storage files (`materials-db-crud.ts`, `materials-db-schema.ts`, `materials-db-utils.ts`)

### Fixed

- **User deletion**: Soft-delete with 30-day trash + subscription restore on undelete
- **Test alignment**: Schema-split, tier-column, users-table tests updated for new structure

#### Documentation Corrections (Plan 111)

- ADR 0034 mislabel in compliance rules (was "Safety", corrected to "Chat Streaming Architecture")
- Duplicate ADR 0073 removed (kept `0073-staging-system-vercel.md`)

#### Tech Debt Cleanup (Plan 112)

- Broken TIERS.md link in README.md now points to `.claude/rules/tier.md`

### Archived (docs-archive/)

#### Documentation Cleanup (Plan 111)

- Business planning docs (busplan/)
- Task verification logs
- Country-specific compliance docs
- FEATURES.md (redundant with README)
- Release-specific operations docs
- Redundant i18n documentation

## [0.11.0] - 2026-01-25 - Multi-Language & Internationalization (i18n)

> **Branch**: `MirrorBuddy-i18n-multi-language` | **Plan**: `docs/plans/MirrorBuddy-i18n.md` | **ADR**: `docs/adr/0066-i18n-multi-language-architecture.md`

### Added

#### Trial Email Verification (Issue #70)

- **Trial verification flow**: Email capture + verification code to unlock trial tools
- **New endpoints**: `POST /api/trial/verify`, updated `PATCH /api/trial/email`
- **UI**: `/trial/verify` page for entering verification code
- **Rate limiting**: COPPA-tier rate limits on verification flow
- **Prisma**: Trial session fields for verification code, sent/expires timestamps, and verified-at

#### Tool Stream & Security Hardening

- **Tool stream SSE**: Standardized on `/api/tools/stream` for real-time updates
- **Modify endpoint**: Added summary/student-summary commands with validation
- **Authorization**: Trial ownership checks + auth gating on tool modifications
- **Rate limiting**: General limits on tool creation and modifications
- **Event payloads**: Align SSE payloads with `/api/tools/events` contract

#### Multi-Language Support (5 Languages)

- **Supported Languages**: Italian (it), English (en), Spanish (es), French (fr), German (de)
- **Language Detection**:
  - Browser language preference via `Accept-Language` header
  - User preference stored in database with fallback to browser default
  - Session persistence with cookie-based tracking (`NEXT_LOCALE`)
  - Server-side rendering with correct language on first load (SEO-optimized)
- **Open Graph Metadata** (F-78, ADR 0079):
  - Localized OG metadata for social media sharing (Facebook, LinkedIn, Twitter)
  - `og:locale` with proper format (it_IT, en_US, fr_FR, de_DE, es_ES)
  - `og:locale:alternate` for all other languages (4 alternates per page)
  - Localized `og:title` and `og:description` for each locale
  - Twitter Card metadata (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`)
  - Automatic generation via `generateMetadata()` in `[locale]/layout.tsx`
  - Server utilities: `getLocalizedOGMetadata()` for easy integration
  - Default metadata for all 5 languages stored in `DEFAULT_METADATA`
  - Unit tests: 17 tests (locale codes, OG structure, Twitter Cards)
  - E2E tests: 41 tests (5 locales × 8 tests + consistency check)
- **Language Preference Synchronization** (F-70):
  - Priority-based sync: User profile → Cookie → Browser → Default (it)
  - `NEXT_LOCALE` cookie for client-side persistence (1 year validity)
  - `useLanguageSync()` hook for React components
  - `useLanguageSyncAfterLogin()` for post-login profile sync
  - Cookie-to-profile sync on login for consistent experience
  - Unit tests: 21 tests (cookie operations + sync logic)
  - ADR 0078: Language Preference Synchronization architecture
- **Middleware Language Detection** (`src/middleware.ts`):
  - Detects locale from URL path, cookies, browser preference (in order of priority)
  - Enforces URL-based locale routing for SEO (`/it/`, `/en/`, `/es/`, `/fr/`, `/de/`)
  - Automatic redirect to preferred locale on root domain access
  - Unit tests with 12+ scenarios covering all detection paths
- **Translation Architecture**:
  - `src/lib/i18n/translations/` - Language-specific JSON files for all UI strings
  - `src/lib/i18n/locale-service.ts` - Translation retrieval with fallback to Italian
  - TypeScript-safe translation keys using `type LocaleKey`
  - Dynamic component translation with `useTranslation()` hook
  - Support for 2,000+ translation keys across all interfaces

#### New Language-Specific Maestri

- **Molière** (French Literature & Culture):
  - Embeds knowledge from French classics: _Tartuffe_, _Le Bourgeois Gentilhomme_, _L'Avare_
  - Teaches French language with modern conversational examples
  - Explores French culture, philosophy, and rhetoric
  - Formal address (Lei) for historical accuracy (17th century)
  - File: `src/data/maestri/moliere.ts` + `moliere-knowledge.ts`
- **Goethe** (German Literature & Philosophy):
  - Embeds knowledge from _Faust_, _The Sorrows of Young Werther_, _Wilhelm Meister's Apprenticeship_
  - Teaches German language, literature, and philosophy
  - Explores Enlightenment and Romantic era concepts
  - Formal address (Sie) for historical accuracy (18th-19th century)
  - File: `src/data/maestri/goethe.ts` + `goethe-knowledge.ts`
- **Cervantes** (Spanish Literature & Culture):
  - Embeds knowledge from _Don Quixote_ and Spanish literary tradition
  - Teaches Spanish language with cultural context
  - Explores satire, adventure, and human nature through Don Quixote
  - Formal address (Usted) for historical accuracy (16th-17th century)
  - File: `src/data/maestri/cervantes.ts` + `cervantes-knowledge.ts`
- **All 23 Maestri Updated**:
  - All maestri updated with language-aware greetings (ADR 0064 implementation)
  - Formal vs informal address determination per language
  - `getGreeting(context: GreetingContext)` function for dynamic greetings
  - Language context passed through conversation system

#### Admin Locale Management (`/admin/locales`)

- **Locale Configuration Dashboard**:
  - List all 5 supported locales with status indicators
  - Edit locale settings: enable/disable, default language selection
  - Preview interface in each locale language
  - Audit trail showing when locales were last modified
  - Bulk operations (enable/disable multiple locales)
- **Database Schema** (`src/lib/db/schema`):
  - `LocaleConfiguration` model: locale code, enabled status, settings JSON
  - `LocaleAuditLog` model: tracks admin changes with timestamps
  - `LocaleAnalytics` model: usage metrics per locale (sessions, users, MAU)
- **API Routes** (`src/app/api/admin/locales/`):
  - `GET /api/admin/locales` - List all locale configurations
  - `PUT /api/admin/locales/[code]` - Update locale settings
  - `GET /api/admin/locales/[code]/analytics` - Locale usage analytics
  - `GET /api/admin/locales/[code]/audit-log` - Admin change history
  - All routes require admin authentication
- **Settings Integration**:
  - New "Lingue" (Languages) section in admin settings sidebar
  - Quick-toggle to enable/disable languages for users
  - System default language selector (fallback when preferred locale unavailable)

#### Formality Rules System (ADR 0064 Implementation)

- **Formal vs Informal Address**:
  - `FORMAL_PROFESSORS` set in `src/lib/greeting/templates/index.ts` (16 historical figures)
  - `INFORMAL_PROFESSORS` for 7 modern figures (Feynman, Chris, Simone, Alex Pina, Lovelace-modern context, Omero-storytelling, Cassese)
  - Historical era cutoff: Pre-1900 = Formal (Lei/Sie/Usted), Post-1900 = Informal (tu/du/tú)
- **Greeting Template System**:
  - `src/lib/greeting/templates/` - Language-specific greeting templates
  - `generateMaestroGreeting()` - Returns formal or informal greeting based on professor
  - `generateCoachGreeting()` - Learning coaches always informal (tu/du/tú)
  - `generateBuddyGreeting()` - Peer buddies always informal (tu/du/tú)
  - Context object includes: language, maestroName, studentName, time of day
- **Language-Specific Formality**:
  - Italian: Lei (formal singular), tu (informal)
  - Spanish: Usted (formal), tú (informal)
  - French: vous (formal), tu (informal)
  - German: Sie (formal), du (informal)
  - English: you (neutral, informal tone with formal language)
- **Tests**: 24 unit tests covering all formality rules and language variants

#### Translation Quality Verification (`npm run i18n-check`)

- **i18n-check Script** (`scripts/i18n-check.ts`):
  - Validates all translation files for completeness
  - Detects missing keys across all 5 languages
  - Reports untranslated strings (keys only, no translations)
  - Performance: Completion report for each language (% translated)
  - Exit code: 0 if ≥95% complete, 1 if <95% (blocks CI)
  - Output formats: Console (human-readable) and JSON (CI integration)
- **Pre-commit Hook** (`scripts/pre-commit-i18n-check.sh`):
  - Runs `npm run i18n-check` before each commit
  - Prevents commits with missing translations
  - Skippable with `--no-verify` if translations incomplete but need to commit
  - Integration with `.husky/pre-commit` hook
- **CI Validation Workflow** (`.github/workflows/i18n-validate.yml`):
  - Runs on every PR to `main` and `develop`
  - Validates translation completeness
  - Reports which languages are incomplete
  - Blocks merge if any language <95% complete
  - Annotation on PR showing specific missing keys

#### Locale-Aware Greeting System

- **Dynamic Greeting Generator** (`src/lib/greeting/templates/index.ts`):
  - Generates greetings in user's preferred language
  - Considers time of day: "Buongiorno", "Buonasera", "Buonanotte"
  - Language-specific time boundaries (breakfast, lunch, dinner, night)
  - Fallback to default if context incomplete
  - 24 unit tests for all language/time combinations
- **Integration with Conversation Flow**:
  - Greeting language matches user's locale setting
  - Maestri greet in user's language automatically
  - Supports greeting in non-native language if student requests

#### Locale Usage Analytics (`/api/admin/analytics/locales`)

- **Analytics Endpoint** (`src/app/api/admin/analytics/locales`):
  - Sessions per locale (total, active, completed)
  - Users per locale (total, active this month - MAU)
  - Conversion funnel by language (trial → registered → subscribed)
  - Most used features per language
  - Device/browser breakdown per locale
- **Grafana Dashboard** (`docs/grafana/dashboard-locales.json`):
  - Locale usage trends (line chart by week)
  - Language distribution (pie chart)
  - Conversion rate by language
  - MAU growth per language
  - Support for drill-down to individual user sessions
- **KPI Tracking**:
  - `mirrorbuddy_locale_sessions_total` - Sessions per language
  - `mirrorbuddy_locale_users_active_monthly` - MAU per language
  - `mirrorbuddy_locale_conversion_rate` - Funnel conversion by language

#### SEO Optimizations

- **URL-Based Locale Routing**:
  - All pages available at `/[locale]/[page]` URLs
  - Hreflang tags for multi-language SEO (`<link rel="alternate" hreflang="es" href="..." />`)
  - Canonical URL tags on every page
  - Language detection on root domain with 301 redirect to preferred locale
- **Meta Tags & Open Graph**:
  - `og:locale` tags for each language variant
  - Localized page descriptions in `<meta name="description">`
  - Language-specific keywords in meta tags
  - `lang` attribute on `<html>` tag matches current locale
- **Sitemap Generation** (`scripts/generate-i18n-sitemap.ts`):
  - Generates `sitemap-[locale].xml` for each language
  - Main `sitemap.xml` references all language variants
  - Includes priority and lastmod timestamps
  - One sitemap per language with proper hreflang declarations

### Testing & Quality Assurance

#### E2E Test Coverage

- **Locale Detection Tests** (`e2e/i18n-locale-detection.spec.ts`):
  - Browser language preference → correct locale loaded
  - Locale cookie persistence across sessions
  - URL-based locale routing
  - 8 tests covering all language detection paths
- **Welcome Flow i18n** (`e2e/welcome-i18n.spec.ts`):
  - Welcome page displays in correct language
  - Language selector shows all 5 languages
  - Language switch changes UI immediately
  - All maestri greet in selected language
  - 12 tests covering language switching in onboarding
- **Admin Locale Configuration** (`e2e/admin-locales.spec.ts`):
  - Admin can enable/disable locales
  - Locale preview shows correct language
  - Analytics dashboard displays per-language metrics
  - Audit log tracks admin changes
  - 18 tests for admin locale management
- **Accessibility (WCAG 2.1 AA)** (`e2e/accessibility-i18n.spec.ts`):
  - Language selector keyboard navigable
  - Correct lang attribute on all pages
  - Screen reader announces current language
  - All 5 languages meet color contrast requirements
  - 16 tests for i18n accessibility

#### Unit Test Coverage

- **Middleware Locale Detection** (`src/middleware.spec.ts`):
  - 12 tests for all locale detection precedence paths
  - Cookie vs URL vs browser preference
  - Fallback behavior when locale unavailable
- **Locale Service** (`src/lib/locale-service.spec.ts`):
  - 18 tests for translation retrieval
  - Fallback to Italian for missing keys
  - Language availability checking
- **Greeting Generator** (`src/lib/greeting/index.spec.ts`):
  - 24 tests for formal/informal address
  - 20 tests for time-aware greetings
  - All language variants verified
- **Translation Validation** (`scripts/i18n-check.spec.ts`):
  - 12 tests for completeness detection
  - Missing key identification
  - Performance metrics

### Changed

#### Middleware Locale Detection

- **Language Priority Order**:
  1. URL path `/[locale]/...` (highest priority, hardcoded by user)
  2. Cookie `mirrorbuddy-locale` (persistent user preference)
  3. Browser `Accept-Language` header
  4. System default (Italian as fallback)
- **Response Headers**:
  - `Content-Language: [locale]` on all responses
  - `Vary: Accept-Language` for cache directives

#### Chat & Conversation System

- AI responses now respect user's locale setting
- System prompts injected with language context
- Maestri greetings automatically localized
- Conversation history preserves language per message

#### Component Props & Types

- All UI components accept `locale?: Locale` prop (optional, uses context if omitted)
- `useLocale()` hook for accessing current locale in any component
- `useTranslation()` hook for translation key access
- Type definitions in `src/types/locale.ts`

### Documentation

- **ADR 0066**: i18n Multi-Language Architecture with design decisions
- **Setup Guide**: `docs/i18n/SETUP.md` - Adding new languages, maestri, translations
- **Translation Guide**: `docs/i18n/TRANSLATION-GUIDELINES.md` - Translation standards and glossary
- **Admin Guide**: `docs/i18n/ADMIN-GUIDE.md` - Locale configuration and monitoring
- **Language Profiles**: `docs/i18n/LANGUAGE-PROFILES.md` - Formal/informal rules per language

### Migration Notes

- **Database**: Run `npx prisma db push` to add new LocaleConfiguration, LocaleAuditLog, LocaleAnalytics tables
- **Environment Variables**: No new required env vars (all configurable via admin panel)
- **Backward Compatibility**: Default language is Italian (it) for all existing users
- **Breaking Changes**: None - existing monolingual system fully supported

---

### Added

#### Total Memory System (Plan 086)

- **Tier-based memory configuration**: Different memory capabilities per subscription tier
  - Trial: No memory (fresh start each session)
  - Base: 3 recent conversations, 15-day retention, 10 key facts
  - Pro: 5 conversations, unlimited retention, 50 key facts + advanced features
- **Semantic memory retrieval** (Pro): RAG-based vector search for relevant past learnings
- **Cross-maestro memory sharing** (Pro): Learnings from one maestro benefit sessions with others
  - New settings toggle: "Memoria Interdisciplinare" in privacy settings
- **Hierarchical summarization** (Pro): Weekly/monthly aggregations of learning progress
  - Automated cron job runs Sunday 3 AM UTC
- **Exponential decay mechanism**: Recent learnings prioritized (30-day half-life)
- **Context builder**: Unified orchestration of all memory sources with token budgets
- **Documentation**: ADR-0090 Total Memory System architecture

#### Secrets Scan (Pre-commit Security)

- **scripts/secrets-scan.sh**: Detects sensitive data before commit
  - API keys (Resend, Sentry DSN, Vercel IDs)
  - Private keys and certificates
  - JWT tokens, database passwords
  - Personal usernames in scripts
- **Pre-commit hook**: Blocks commits with critical issues
- **Release gate integration**: Part of `release-brutal.sh` security phase
- **Modes**: Normal (critical=blocking), `--strict` (warnings=blocking), `--json`

#### Vercel Environment Validation (Plan 074)

- **scripts/verify-vercel-env.sh**: Pre-release environment validation script
- **Release Manager Update**: Added Phase 0 env vars check to `release-brutal.sh`
- **Documentation**: Updated app-release-manager.md with Vercel Validation section

### Fixed

#### Production API 500 Error (Env Validation)

- **env.ts**: Made `SUPABASE_CA_CERT` optional in production schema
  - Root cause: Zod validation ran before `db.ts` could load certificate from file
  - Certificate file (`config/supabase-chain.pem`) has priority over env var
  - All serverless functions were returning 500 due to validation failure at bootstrap
- **Route conflict**: Renamed `[userId]` to `[id]` in `/api/admin/users/*/feature-configs`
  - Next.js requires consistent dynamic segment names in the same route tree

#### Unified SSL Configuration (Plan 074)

- **Shared SSL Utility**: Created `src/lib/ssl-config.ts` for consistent SSL configuration across all scripts
- **14 Scripts Updated**: All database scripts now use the shared utility instead of duplicated SSL logic
- **Certificate Loading**: Scripts now properly load certificate from `config/supabase-chain.pem` (was only checking env var)
- **Unit Tests**: Added 7 tests for SSL configuration utility
- **ADR 0067 Updated**: Documented the unified SSL solution

#### Sentry Error Tracking

- **@sentry/nextjs SDK**: Client, server, and edge runtime error tracking
- **Source Maps Upload**: Automatic upload via webpack plugin for readable stack traces
- **Tunnel Route**: `/monitoring` endpoint bypasses ad-blockers
- **Privacy Disclosure**: Updated privacy policy v1.4 with Sentry transparency
- **CSP Headers**: Support for Sentry EU and US regions

#### Staging System on Vercel (ADR 0073)

- **Logical Isolation**: Preview deployments use production DB with `isTestData` flag
- **Environment Detection**: `src/lib/environment/staging-detector.ts` detects `VERCEL_ENV=preview`
- **Auto-Tagging**: Prisma extension automatically sets `isTestData: true` for all creates in preview
- **Cron Protection**: All 4 cron jobs skip execution in non-production environments
- **StagingBanner Component**: Yellow warning banner in preview deployments
- **Admin Tools**:
  - Toggle to show/hide staging data in admin views
  - Purge button to delete all test data with confirmation dialog
  - API endpoints: `GET/DELETE /api/admin/purge-staging-data`
- **Documentation**: `docs/claude/staging.md` workflow guide
- **Zero Cost**: Reuses existing infrastructure, no additional database needed

## [0.10.0] - 2026-01-23

### Added

#### Connection Pool Monitoring (ADR 0067)

- **Prometheus Metrics**: 5 new metrics for pool statistics (`mirrorbuddy_db_pool_*`)
  - `size_total`: Total pool size (active + idle)
  - `connections_active`: Connections executing queries
  - `connections_idle`: Idle connections available
  - `requests_waiting`: Requests waiting for connection (pool exhaustion indicator)
  - `utilization_percent`: Pool utilization percentage (0-100)
- **Health Endpoint**: Extended `/api/health/detailed` with connection pool statistics
- **Monitoring Module**: `src/lib/metrics/pool-metrics.ts` with health status checks
- **Documentation**: `docs/operations/DATABASE-MONITORING.md` with alerts and troubleshooting

#### SSL Certificate Setup (ADR 0067) - ✅ Implemented

- **Repository-Based Certificates**: Supabase certificate chain stored in `config/supabase-chain.pem` (2 certificates: intermediate + root CA)
- **Root Cause Solution**: Full certificate chain (Supabase Intermediate 2021 CA + Supabase Root 2021 CA) required for proper SSL verification
- **Full SSL Verification Enabled**: Production now uses `rejectUnauthorized: true` with complete certificate chain
- **Certificate Extraction Script**: `scripts/extract-supabase-cert.ts` extracts certificates directly from live Supabase connection
- **Automated Testing**: `scripts/test-final-ssl.ts` verifies SSL verification with full certificate chain
- **No Environment Variable Limits**: Bypasses Vercel 64KB env var limit by loading from repository file
- **Production Ready**: Successfully tested with PostgreSQL 17.6 on Supabase
- **Documentation**: `docs/operations/SSL-CERTIFICATE-SETUP.md` with implementation details

#### Admin Settings Page

- **New `/admin/settings` page** with system configuration overview:
  - Trial Budget card: displays `TRIAL_BUDGET_LIMIT_EUR` (read-only)
  - Protected Users card: lists whitelist from `PROTECTED_USERS` env var
  - System Info card: version, NODE_ENV, Node.js version, build date
- Resolves known issue from ADR 0059 (sidebar link to non-existent page)

#### Conversion Funnel Dashboard (ADR 0068)

- **Funnel integrated into main `/admin` dashboard** as collapsible section:
  - Summary KPIs: Unique Visitors, Converted, Conversion Rate
  - Funnel bar chart with stage-to-stage conversion rates
  - Users table with search, pagination, and stage filtering
  - User drill-down modal with timeline and usage metrics
  - Inline admin actions: Send invite, Approve, Block
- **FunnelEvent Model**: New analytics model for tracking user journey
  - Stages: VISITOR → TRIAL_START → TRIAL_ENGAGED → LIMIT_HIT → BETA_REQUEST → APPROVED → FIRST_LOGIN → ACTIVE → CHURNED
  - Test data isolation via `isTestData` flag (ADR 0081))
- **Funnel APIs**:
  - `GET /api/admin/funnel/metrics` - Aggregate funnel metrics
  - `GET /api/admin/funnel/users` - Paginated user listing with filters
  - `GET /api/admin/funnel/user/[id]` - Individual user drill-down
- **Email Automation**: Trial nurturing cron job (`/api/cron/trial-nurturing`)
  - 70% usage nudge email
  - 7-day inactivity reminder
  - Deduplication via FunnelEvent metadata
- **Grafana Integration**: Funnel metrics pushed to Grafana Cloud
  - `mirrorbuddy_funnel_stage_count` - Users per stage
  - `mirrorbuddy_funnel_conversion_rate` - Stage conversion rates
- **Documentation**: `docs/operations/CRON-JOBS.md` with all cron job documentation

### Changed

#### Database Performance Optimization (ADR 0067)

- **Health Check Threshold**: Increased from 500ms to 1000ms to accommodate Vercel serverless cold starts (300-800ms typical)
- **Connection Pool Configuration**: Explicit pg Pool settings optimized for serverless (max: 5, min: 0, idleTimeout: 30s)
- **SSL Configuration**: Smart SSL handling with certificate chain validation and detailed logging

### Technical Details

**Performance**:

- `src/app/api/health/route.ts` - Updated database latency threshold to eliminate false "degraded" warnings
- `src/lib/db.ts` - Explicit Pool configuration with serverless-optimized parameters (lines 146-155)

**SSL**:

- `src/lib/db.ts` - Environment variable certificate loading with pipe-separator format and certificate chain validation
- `SUPABASE_CA_CERT` - Production env var with 3 EU-WEST-1 certificates (4.6KB)
- Health endpoint verified: 72ms latency with full SSL verification enabled
- `docs/operations/SSL-CERTIFICATE-SETUP.md` - Setup documentation

**Monitoring**:

- `src/lib/metrics/pool-metrics.ts` - Pool statistics module with health checks (130 lines)
- `src/app/api/metrics/route.ts` - Integrated pool metrics in Prometheus endpoint (lines 232-274)
- `src/app/api/health/detailed/route.ts` - Extended database check with pool stats (lines 160-184)
- `docs/operations/DATABASE-MONITORING.md` - Monitoring guide with alerts

**Architecture**:

- `docs/adr/0067-database-performance-optimization-serverless.md` - Full architecture decision record

### Performance Impact

- **Cold start latency**: Unchanged (745ms typical)
- **Health check status**: Now correctly reports "healthy" on cold start
- **Connection efficiency**: Reduced idle connections, optimized for stateless serverless functions
- **Observability**: Real-time pool statistics via Prometheus and health endpoints
- **Security**: ✅ Full SSL verification enabled with AWS RDS certificate bundle

---
