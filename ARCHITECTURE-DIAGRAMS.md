# MirrorBuddy Architecture Diagrams

> **AI agents**: Skip this file. Use `ARCHITECTURE.md` and `@docs/claude/` instead. This file contains Mermaid diagrams for human visual reference only.

> Complete visual documentation of the MirrorBuddy platform architecture.
> All diagrams are in Mermaid format for easy maintenance and version control.

**Version**: 0.45.10
**Technical Layout Review**: 2026-09-14 (workspace paths, provider boundaries, tier caps, ADR relationships)
**Release Boundary Review**: 2026-10-16 (single-model tiers, FightTheStroke Azure tenant, tool-request protocol; not production acceptance)
**Release Boundary Review**: 2026-12-10 (v0.44.1 to 0.44.11: chat attachments, reply formatting, observability, staging keepalive and dependency updates; v0.44.12 version-only release reviewed; v0.44.13 dependency-override and tooling release reviewed (security pins, lint hardening, unused devDependencies removed, no app behavior change); v0.45.0 reviewed: login now requires a CSRF double-submit token and JSON-only auth bodies (sequence diagram §4 updated), search and homework-analyze routes removed (not documented), CI and lint hardening (no diagram nodes changed))
**Release Boundary Review**: 2026-12-13 (v0.45.1 reviewed: browser error reports from agents that are not browsers are dropped, and an impossible empty service-worker registration result is recorded without alerting; no diagram nodes changed)
**Release Boundary Review**: 2026-12-14 (v0.45.2 reviewed: accessibility fixes across pages (colour contrast, accessible names that match visible labels) with the accessibility and Lighthouse gates now covering every audit on every page; flaky browser tests fixed at the cause and skipped tests required to carry a recorded reason in release evidence; 15 circular imports broken by extracting leaf modules; Stripe and database-certificate setup made lazy, pricing page and maintenance endpoint rendered per request; deployment bookkeeping tolerant of GitHub 5xx; developer-machine heavy-check lock and hook caps; Payment Flow (§26) and the CI Lighthouse nodes are unchanged at diagram level, so no diagram nodes changed)
**Release Boundary Review**: 2026-12-15 (v0.45.3 reviewed: CI installs the pinned pnpm 10 with a plain npm global install instead of pnpm/action-setup, build tooling only with no app behaviour change; no diagram nodes changed)
**Release Boundary Review**: 2026-12-15 (v0.45.4 reviewed: error reporting moves to Sentry 11 and OpenTelemetry 3 with the restrictive v10 data-collection baseline pinned in the browser, server and edge setups, so the data-residency node "Error traces (PII scrubbed)" stays true; the build-time source-map uploader changes from @sentry/cli to sentry (FSL-1.1, allowed in dependency review), same SourceMaps --> Sentry edge; no diagram nodes changed)
**Release Boundary Review**: 2026-12-15 (v0.45.5 reviewed: the server Sentry HTTP integration no longer instruments Vercel platform pings (/_vercel/*), which Sentry 11 had turned into one trace each; AI request spans carry only metadata, never message or reply text, keeping the data-residency node "Error traces (PII scrubbed)" true; trace sampling 5% in browser, server and edge, errors always sent; no diagram nodes changed)
**Release Boundary Review**: 2026-12-17 (v0.45.6 reviewed: mind maps move from the deprecated markmap 0.18 packages to @markmap/* 1.x, with keyboard navigation and screen-reader tree semantics rebuilt on the map's own tree; the mind map data model, the mindmap-plugin and Active Mindmap nodes are unchanged, and the new layout dependency d3-flextree (WTFPL) is allowed in dependency review; dependency overrides clear the new vite (one critical) and semver advisories; CI only: main runs now queue instead of cancelling each other, previously skipped tests run, visual comparisons and focus-group captures have their own jobs; no diagram nodes changed)
**Release Boundary Review**: 2026-12-17 (v0.45.7 reviewed: the 20 admin billing browser tests (tiers, revenue, tax, feature flags) now run with the owned admin test session instead of being skipped, test files only; the pages they open read the database and call Stripe only from the tax sync action, which the tests never press; no app behaviour change; no diagram nodes changed)
**Release Boundary Review**: 2026-12-31 (v0.45.8 reviewed: error reports now carry only an allowlist of HTTP headers, so the visitor's IP no longer reaches Sentry, and browser session replay is removed, which makes the data-residency node "Error traces (PII scrubbed)" true again; expected 401s (anonymous mind map request, unauthorised detailed health probe) are logged as info without the caller IP; the public privacy notice now states the existing Sentry (US) node with its DPA and SCC and the pseudonymous user ID it receives; dependency overrides clear the December advisories (domutils, tar, es-toolkit, mysql2, sanitize-html, minimatch, grpc-js, hono, plus ws, js-yaml, glob and parse5 found by the audit); skipped-test reasons name the missing tools; no diagram nodes changed)
**Release Boundary Review**: 2027-01-01 (v0.45.9 reviewed: crisis detection also catches passive self-harm wording in the five locales; when the AI provider's own prompt filter blocks a message for self-harm, the student gets the crisis support reply with the same safety event, escalation and parent notification as the input filter, while a provider block of the model's output gets a short refusal without crisis side effects (safety diagram 19.1 gains the LLM → SafetyEvent edge); crisis replies and the parent crisis email follow the student's language with helplines checked against official sources, and the parent dashboard lists 112 instead of an untraceable number; the content-filter and provider self-harm log lines no longer carry the client IP; build tooling uses the npm releases of math-codegen 0.4.4 and node-gyp 13.2.0 with the node-gyp patch removed; CI gains the read-only Azure deployment checks; the 2027-01-01 model review keeps gpt-6.1-sol and gpt-realtime-2.1 (ADR 0182 addendum); no other diagram nodes changed)
**Release Boundary Review**: 2027-01-01 (v0.45.10 reviewed: the jailbreak, STEM, output-sanitizer and bias warnings in the chat routes no longer log the client IP, like the content-filter and provider self-harm lines in 0.45.9; the rate-limit warning and one debug line still carry it; no diagram nodes changed)
**Update Policy**: Release owners review diagrams and explicitly update both version markers to `VERSION`. Checks never modify this file.

This is a structural reference, not proof of a successful production release or
legal compliance. Historical compliance diagrams below require the independent
legal review described in `docs/compliance/OFFICIAL-SOURCE-CITATIONS-AUDIT.md`.
The native check validates sections, fences, ADR references, and release metadata;
it cannot certify that every pictured capability is deployed.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Tech Stack Layers](#2-tech-stack-layers)
3. [Database Schema](#3-database-schema)
4. [Authentication Flow](#4-authentication-flow)
5. [Conversation Engine (Shared Core)](#5-conversation-engine-shared-core)
6. [Channel: Chat (Text)](#6-channel-chat-text)
7. [Channel: Voice (Audio)](#7-channel-voice-audio)
8. [Character System](#8-character-system)
9. [Tool Execution](#9-tool-execution)
10. [RAG System](#10-rag-system)
11. [Tier & Subscription](#11-tier--subscription)
12. [Trial Mode](#12-trial-mode)
13. [Invite System](#13-invite-system)
14. [CI/CD Pipeline](#14-cicd-pipeline)
15. [Git Hooks](#15-git-hooks)
16. [Cron Jobs](#16-cron-jobs)
17. [API Routes](#17-api-routes)
18. [Accessibility System](#18-accessibility-system)
19. [Compliance & Safety](#19-compliance--safety)
20. [Observability](#20-observability)
21. [External Integrations](#21-external-integrations)
22. [Component Structure](#22-component-structure)
23. [State Management](#23-state-management)
24. [Deployment Flow](#24-deployment-flow)
25. [Gamification System](#25-gamification-system)
26. [Payment Flow (Stripe)](#26-payment-flow-stripe)
27. [Scheduler & Notifications](#27-scheduler--notifications)
28. [ADR Index](#28-adr-index)
29. [Voice GA + Unified Conversation (W7)](#29-voice-ga--unified-conversation-w7)

---

## 1. System Overview

```mermaid
graph TB
    subgraph Client_Layer["Client Layer"]
        Browser["Browser/PWA"]
        Mobile[Mobile Browser]
    end

    subgraph Input_Channels["Input Channels"]
        ChatUI["Chat UI (Text + SSE)"]
        VoiceUI["Voice UI (WebRTC/WebSocket)"]
    end

    subgraph Conversation_Engine["Conversation Engine (Shared Core)"]
        Characters["Maestri catalogue + Coaches + Buddies"]
        Safety["Safety Guardrails (5-layer protection)"]
        Tools["Tool Orchestrator (14 tools)"]
        RAG["RAG Engine (Context injection)"]
        Memory["Conversation Memory (Unified storage)"]
    end

    subgraph AI_Providers["AI Providers"]
        AzureChat["Azure OpenAI Chat API"]
        AzureRealtime["Azure Realtime Voice API"]
        Claude["Claude (planned; not connected)"]
        Ollama["Ollama Local Dev"]
    end

    subgraph Supporting_Services["Supporting Services"]
        Auth[Auth Service]
        Tier[Tier Service]
        Trial[Trial Service]
    end

    subgraph Data_Layer["Data Layer"]
        Prisma[Prisma ORM]
        PG[(PostgreSQL + pgvector)]
        Redis[(Upstash Redis)]
        InMemCache[In-Memory Cache]
    end

    Browser --> ChatUI
    Browser --> VoiceUI
    Mobile --> ChatUI
    Mobile --> VoiceUI

    ChatUI --> Characters
    VoiceUI --> Characters

    Characters --> Safety
    Safety --> RAG
    RAG --> Tools
    Tools --> Memory

    Characters --> AzureChat
    Characters --> AzureRealtime
    Characters -. planned .-> Claude
    Characters --> Ollama

    Auth --> Characters
    Tier --> Characters
    Trial --> Characters

    Memory --> Prisma
    Prisma --> PG
    RAG --> PG

    Auth --> Redis
    Trial --> Redis
    Safety --> Redis
    Tier --> InMemCache
```

### 1.1 Redis Usage (System-Wide)

```mermaid
graph TB
    subgraph Upstash_Redis["Upstash Redis"]
        Redis[(Redis)]
    end

    subgraph Rate_Limiting["Rate Limiting (All Users)"]
        RL1[API Rate Limits]
        RL2["Auth Rate Limits (5/15min login)"]
        RL3[Contact Form Limits]
    end

    subgraph Trial_System["Trial System"]
        TB["Trial Budget Cap (EUR 100/month global)"]
        TS[Trial Session Tracking]
    end

    subgraph Admin_Dashboard["Admin Dashboard"]
        AC["Admin Counts Pub/Sub"]
        SSE[SSE Connection Store]
    end

    subgraph Realtime_Features["Realtime Features"]
        TE[Tool Events]
        RT[Realtime Session State]
    end

    subgraph Observability["Observability"]
        SL[Service Limits Metrics]
    end

    RL1 --> Redis
    RL2 --> Redis
    RL3 --> Redis
    TB --> Redis
    TS --> Redis
    AC --> Redis
    SSE --> Redis
    TE --> Redis
    RT --> Redis
    SL --> Redis
```

### 1.2 Key Insight: Unified Conversation Engine

**Chat and Voice are input/output channels, NOT separate systems.**

Both channels share:

- **Same Characters**: Identical personality, knowledge base, teaching style
- **Same Safety**: 5-layer guardrails apply to both text and voice
- **Same Tools**: Quiz, mindmap, flashcards work identically
- **Same Conversations**: Unified storage, seamless context switching
- **Same RAG**: User materials enhance both chat and voice responses
- **Same Tier Limits**: Feature access rules apply uniformly

### 1.3 Workspace and Runtime Boundaries (ADR 0164)

```mermaid
graph LR
    Root["Workspace root: pnpm lockfile, scripts, task orchestration"]
    Web["apps/web: Next.js application"]
    Src["apps/web/src: UI, API, orchestration"]
    Assets["apps/web/public and apps/web/messages"]
    DB["apps/web/prisma/schema and migrations"]
    Shared["packages: shared implementations and compatibility exports"]
    Robot["robot: Reachy Mini Python application"]
    DeviceAPI["apps/web/src/app/api/devices"]
    Azure["Azure OpenAI"]
    Root --> Web
    Web --> Src
    Web --> Assets
    Web --> DB
    Src --> Shared
    Robot --> DeviceAPI
    DeviceAPI --> Azure
```

`@/` resolves to `apps/web/src/`. Shared packages include `types`, `db`,
`ai-providers`, `safety`, `tools`, `education`, `tier`, `i18n`, `ui`,
`accessibility`, `maestri`, `greeting`, `logger`, and `utils`.
Root npm script aliases remain available; they do not imply a Turbo invocation.
The sole Next.js proxy is `apps/web/src/proxy.ts`, not a root middleware file.
Azure and Ollama have runtime providers; a Claude type or historical ADR is
not evidence of a connected Anthropic fallback.

Vercel's project root is `apps/web`; its active configuration is therefore
`apps/web/vercel.json`. Source uploads explicitly select that file with
`--local-config`. Production proof fingerprints its raw bytes, not a
Vercel-generated repository-root `vercel.json` stub. The uploader rejects a
competing tracked root configuration; runtime proof verification does not
normalize or snapshot either file.

---

## 2. Tech Stack Layers

```mermaid
graph LR
    subgraph Frontend["Frontend"]
        Next[Next.js 16]
        React[React 19]
        Tailwind[Tailwind CSS 4]
        Zustand[Zustand State]
    end

    subgraph Backend["Backend"]
        AppRouter[App Router API]
        Prisma[Prisma ORM]
        tRPC[REST APIs]
    end

    subgraph AI_ML["AI/ML"]
        AzureChat[Azure OpenAI Chat]
        AzureVoice[Azure Realtime API]
        AzureEmbed[Azure Embeddings]
        pgvector[pgvector]
    end

    subgraph Infrastructure["Infrastructure"]
        Vercel["Vercel Node.js<br/>Region: fra1 (EU)"]
        Supabase[Supabase PostgreSQL]
        Upstash[Upstash Redis]
    end

    subgraph Observability["Observability"]
        Grafana[Grafana Cloud]
        Sentry[Sentry]
        Lighthouse[Lighthouse CI]
    end

    Next --> AppRouter
    AppRouter --> Prisma
    Prisma --> Supabase
    AppRouter --> AzureChat
    AzureEmbed --> pgvector
    pgvector --> Supabase
    Vercel --> AppRouter
    AppRouter --> Grafana
    AppRouter --> Sentry
```

---

## 3. Database Schema

### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Conversation : has
    User ||--o{ Message : sends
    User ||--o{ Material : creates
    User ||--o{ Progress : tracks
    User ||--o{ FlashcardProgress : studies
    User ||--o{ QuizResult : completes
    User ||--o{ StudySession : attends
    User ||--o{ UserSubscription : subscribes
    User ||--o| Profile : has
    User ||--o| Settings : configures
    User ||--o| AccessibilitySettings : customizes

    Conversation ||--o{ Message : contains
    Conversation }|--|| User : belongs_to

    Message ||--o{ ToolOutput : generates

    Material ||--o{ MaterialTag : tagged_with
    Material ||--o{ MaterialConcept : links_to
    Material }o--o{ Collection : organized_in

    Collection ||--o{ Collection : contains

    TierDefinition ||--o{ UserSubscription : defines
    TierDefinition ||--o{ TierAuditLog : logs

    LearningPath ||--o{ LearningPathTopic : contains
    LearningPathTopic ||--o{ TopicStep : has
    LearningPathTopic ||--o{ TopicAttempt : tracks

    TrialSession ||--o| InviteRequest : converts_to

    ContentEmbedding }|--|| Material : embeds

    UserGamification ||--o{ PointsTransaction : records
    UserGamification ||--o{ UserAchievement : unlocks
```

### 3.2 Schema File Organization

```mermaid
graph TB
    subgraph Prisma_Schema["apps/web/prisma/schema/"]
        schema["schema.prisma (Generator + Datasource)"]
        user["user.prisma (User, Profile, Settings)"]
        conv["conversations.prisma (Conversation, Message)"]
        tier["tier.prisma (TierDefinition, Subscription)"]
        trial["trial.prisma (TrialSession)"]
        rag["rag.prisma (ContentEmbedding, Concept)"]
        content["content.prisma (Material, Collection, Tag)"]
        edu["education.prisma (Flashcard, Quiz, Study)"]
        gami["gamification.prisma (Progress, Achievement)"]
        analytics["analytics.prisma (Telemetry, SafetyEvent)"]
        lpath["learning-path.prisma (LearningPath, Topic)"]
        compliance["compliance.prisma (AuditEntry, ToS)"]
        schedule["scheduling.prisma (Schedule, Reminder)"]
        invite["invite.prisma (InviteRequest)"]
        privacy["privacy.prisma (PrivacyPreferences)"]
        b2b["b2b.prisma (School, Institution)"]
    end

    schema --> user
    schema --> conv
    schema --> tier
    schema --> trial
    schema --> rag
    schema --> content
    schema --> edu
    schema --> gami
    schema --> analytics
    schema --> lpath
    schema --> compliance
    schema --> schedule
    schema --> invite
    schema --> privacy
    schema --> b2b
```

---

## 4. Authentication Flow

ADR 0055 introduces internal authentication; later cookie and SSO hardening
decisions refine it rather than creating a parallel identity store.

```mermaid
sequenceDiagram
    participant U as User
    participant B as Browser
    participant M as Middleware
    participant API as API Route
    participant Auth as validateAuth()
    participant DB as Database

    U->>B: Submit login form
    B->>API: GET /api/session (receive csrf-token cookie)
    Note over B,API: login requires a double-submit CSRF token
    B->>API: POST /api/auth/login (JSON body + CSRF header)
    API-->>B: 403 on missing or invalid CSRF; 415 on non-JSON body
    API->>DB: Verify credentials (bcrypt)
    DB-->>API: User found
    API->>API: Generate session ID
    API->>API: Sign cookie (HMAC)
    API-->>B: Set-Cookie (httpOnly, Secure)

    Note over B,API: Subsequent requests

    B->>M: Request with cookie
    M->>Auth: validateAuth()
    Auth->>Auth: Verify signature
    Auth->>DB: Load user
    Auth-->>M: authenticated, userId, isAdmin
    M-->>API: Proceed with request
```

### 4.1 Cookie Architecture

```mermaid
graph LR
    subgraph HTTP_Only_Cookies["HTTP-Only Cookies"]
        AuthCookie["mirrorbuddy-user-id (Signed, httpOnly)"]
        VisitorCookie["mirrorbuddy-visitor-id (Trial tracking)"]
        CSRFCookie["csrf-token (Double-submit pattern)"]
    end

    subgraph Client_Cookies["Client Cookies"]
        ClientAuth["mirrorbuddy-user-id-client (Display only)"]
        Consent["mirrorbuddy-consent (Cookie consent)"]
        A11y["mirrorbuddy-a11y (Accessibility prefs)"]
    end

    subgraph Session_Cookies["Session Cookies"]
        SimTier["mirrorbuddy-simulated-tier (Admin testing)"]
    end

    AuthCookie --> Server
    VisitorCookie --> Server
    CSRFCookie --> Server
    ClientAuth --> Client
    Consent --> Client
    A11y --> Client
```

---

## 5. Conversation Engine (Shared Core)

Chat and Voice are **input/output channels** to the same Conversation Engine.
Everything below is shared between both modalities.

### 5.1 Unified Processing Pipeline

```mermaid
graph TB
    subgraph Input_Channels["Input Channels"]
        Chat["Chat Channel (Text via SSE)"]
        Voice["Voice Channel (Audio via WebRTC)"]
    end

    subgraph Conversation_Engine["Conversation Engine"]
        subgraph Input_Processing["1. Input Processing"]
            Parse["Parse Input (Text or Speech-to-Text)"]
            Validate[Input Validation]
        end

        subgraph Safety_Layer["2. Safety Layer (Shared)"]
            ContentFilter[Content Filter]
            JailbreakDetect[Jailbreak Detection]
            PIIDetect[PII Detection]
        end

        subgraph Context_Building["3. Context Building (Shared)"]
            Character["Character Selection (Same Professor/Coach/Buddy)"]
            Knowledge["Embedded Knowledge (Same knowledge base)"]
            RAGContext["RAG Retrieval (Same user materials)"]
            Memory["Conversation Memory (Same history)"]
        end

        subgraph AI_Processing["4. AI Processing"]
            Prompt[System Prompt Assembly]
            LLM[LLM Completion]
        end

        subgraph Output_Processing["5. Output Processing (Shared)"]
            OutputFilter[Output Safety Filter]
            ToolDetect[Tool Call Detection]
        end

        subgraph Storage["6. Storage (Shared)"]
            SaveMsg[Save Message]
            UpdateTokens[Update Token Count]
        end
    end

    subgraph Output_Channels["Output Channels"]
        ChatOut["Chat Response (SSE Stream)"]
        VoiceOut["Voice Response (TTS Audio)"]
    end

    Chat --> Parse
    Voice --> Parse

    Parse --> Validate
    Validate --> ContentFilter
    ContentFilter --> JailbreakDetect
    JailbreakDetect --> PIIDetect

    PIIDetect --> Character
    Character --> Knowledge
    Knowledge --> RAGContext
    RAGContext --> Memory

    Memory --> Prompt
    Prompt --> LLM

    LLM --> OutputFilter
    OutputFilter --> ToolDetect
    ToolDetect --> SaveMsg
    SaveMsg --> UpdateTokens

    UpdateTokens --> ChatOut
    UpdateTokens --> VoiceOut
```

### 5.2 What is Shared vs Channel-Specific

```mermaid
graph LR
    subgraph SHARED["SHARED (Conversation Engine)"]
        S1[Character Personality]
        S2[Embedded Knowledge]
        S3[Safety Guardrails]
        S4[RAG Context]
        S5[Tool Execution]
        S6[Conversation Storage]
        S7[Tier Limits]
        S8[Gamification]
    end

    subgraph CHAT_SPECIFIC["CHAT-SPECIFIC"]
        C1[SSE Streaming]
        C2[Markdown Rendering]
        C3[Tool Canvas UI]
    end

    subgraph VOICE_SPECIFIC["VOICE-SPECIFIC"]
        V1["WebRTC/WebSocket"]
        V2[VAD Detection]
        V3[TTS Output]
        V4[Audio Waveform UI]
    end
```

### 5.3 System Prompt Construction (Used by Both)

```mermaid
graph TB
    subgraph Prompt_Layers["Prompt Layers"]
        Base[Base System Prompt]
        Character["Character Persona (Professor/Coach/Buddy)"]
        Knowledge["Embedded Knowledge Base (Verified facts)"]
        RAG["RAG Context (User materials)"]
        Safety["Safety Guidelines (SAFETY_GUIDELINES constant)"]
        Memory["Conversation Memory (Recent messages)"]
    end

    subgraph Final_Prompt["Final Prompt"]
        Final["Complete System Prompt (Identical for Chat and Voice)"]
    end

    Base --> Final
    Character --> Final
    Knowledge --> Final
    RAG --> Final
    Safety --> Final
    Memory --> Final
```

---

## 6. Channel: Chat (Text)

The Chat channel uses SSE (Server-Sent Events) for real-time streaming.
Tool-free streaming retains Chat Completions; GPT-6.1 Sol requests with
function tools use the stateless Responses API (`store: false`). Both paths
share the provider's filtering, usage accounting, and bounded retry contract.

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Chat UI
    participant API as /api/chat
    participant Engine as Conversation Engine
    participant AI as Azure OpenAI

    U->>UI: Type message
    UI->>API: POST message

    API->>Engine: Process via shared pipeline
    Note over Engine: Safety then RAG then Character then Memory

    Engine->>AI: Stream completion

    loop SSE Stream
        AI-->>Engine: Token chunk
        Engine->>Engine: Output filter (shared)
        Engine-->>API: Sanitized chunk
        API-->>UI: SSE event
        UI->>UI: Render token
    end

    Engine->>Engine: Save to shared storage
```

---

## 7. Channel: Voice (Audio)

The Voice channel uses WebRTC for low-latency audio streaming.
**Same Conversation Engine, different transport.**

### 7.1 WebRTC Architecture (ADR 0038)

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Voice UI
    participant API as /api/realtime
    participant Engine as Conversation Engine
    participant Azure as Azure Realtime API

    U->>UI: Click voice button
    UI->>API: GET /token
    API->>Azure: Request ephemeral token
    Azure-->>API: Token + ICE servers
    API-->>UI: token and transport webrtc

    UI->>Azure: WebRTC connection
    Note over UI,Azure: SDP offer/answer
    Azure-->>UI: Connected

    loop Voice Session
        U->>UI: Speak
        UI->>UI: VAD detection
        UI->>Azure: Audio stream
        Azure->>Azure: Speech-to-text
        Azure->>Azure: LLM processing
        Azure->>Azure: Generate speech
        Azure-->>UI: Audio response
        UI->>U: Play audio
    end

    U->>UI: End session
    UI->>Azure: Close connection
```

### 7.2 Adaptive VAD (ADR 0069)

```mermaid
graph TB
    subgraph VAD_Modes["VAD Modes"]
        Auto["Auto Mode (Default behavior)"]
        Sensitive["Sensitive Mode (Lower threshold)"]
        Patient["Patient Mode (Longer pauses)"]
        Manual["Manual Mode (Push-to-talk)"]
    end

    subgraph Accessibility_Profiles["Accessibility Profiles"]
        CP["Cerebral Palsy -> Patient Mode"]
        Motor["Motor Impairment -> Patient Mode"]
        Speech["Speech Difficulty -> Sensitive Mode"]
        Standard["Standard -> Auto Mode"]
    end

    CP --> Patient
    Motor --> Patient
    Speech --> Sensitive
    Standard --> Auto
```

---

## 8. Character System

### 8.1 Support Triangle

```mermaid
graph TB
    Student[Student]

    subgraph Vertical_Relationships["Vertical Relationships"]
        Professors["Maestri catalogue (Subject Experts)"]
        Coaches["6 Coaches (Learning Method)"]
    end

    subgraph Horizontal_Relationship["Horizontal Relationship"]
        Buddies["6 Buddies (Peer Support)"]
    end

    Student --> Professors
    Student --> Coaches
    Student <--> Buddies
```

### 8.2 Professors Overview

```mermaid
graph LR
    subgraph Sciences["Sciences"]
        Euclide["Euclide (Mathematics)"]
        Galileo["Galileo (Astronomy)"]
        Feynman["Feynman (Physics)"]
        Curie["Curie (Chemistry)"]
        Darwin["Darwin (Biology)"]
        Ippocrate["Ippocrate (Health)"]
    end

    subgraph Humanities["Humanities"]
        Leonardo["Leonardo (Art)"]
        Shakespeare["Shakespeare (English)"]
        Manzoni["Manzoni (Italian)"]
        Mozart["Mozart (Music)"]
        Socrate["Socrate (Philosophy)"]
        Erodoto["Erodoto (History)"]
    end

    subgraph Social_Sciences["Social Sciences"]
        Cicerone["Cicerone (Civic Ed)"]
        Humboldt["Humboldt (Geography)"]
        Smith["Smith (Economics)"]
        Cassese["Cassese (Int. Law)"]
    end

    subgraph Modern_Special["Modern and Special"]
        Lovelace["Lovelace (Computer Science)"]
        Chris["Chris (Physical Ed)"]
        Simone["Simone (Sport)"]
        AlexPina["Alex Pina (Spanish)"]
        Omero["Omero (Storytelling)"]
        Mascetti["Mascetti (Friend)"]
    end
```

### 8.3 Character Intensity Dial (ADR 0031)

```mermaid
stateDiagram-v2
    [*] --> FullCharacter

    FullCharacter: Full Character Mode
    note right of FullCharacter: Greetings, anecdotes, motivation

    FullCharacter --> Reduced: Confusion detected
    FullCharacter --> Reduced: Complex concept
    FullCharacter --> Reduced: Autism profile

    Reduced: Reduced Clarity Mode
    note right of Reduced: Clear explanations priority

    Reduced --> FullCharacter: Understanding confirmed
    Reduced --> Override: 3+ failures
    Reduced --> Override: Safety concern

    Override: Override Mode
    note right of Override: Direct help, break character

    Override --> FullCharacter: Crisis resolved
```

### 8.4 Formal vs Informal Address (ADR 0064)

```mermaid
graph TB
    subgraph Formal_Lei["Formal (Lei) - Pre-20th Century"]
        F1[Manzoni]
        F2[Shakespeare]
        F3[Galileo]
        F4[Darwin]
        F5[Curie]
        F6[Leonardo]
        F7[Euclide]
        F8[Mozart]
        F9[Socrate]
        F10[Cicerone]
        F11[Erodoto]
        F12[Smith]
        F13[Humboldt]
        F14[Ippocrate]
        F15[Lovelace]
        F16[Cassese]
        F17[Omero]
    end

    subgraph Informal_tu["Informal (tu) - Modern"]
        I1[Feynman]
        I2[Chris]
        I3[Simone]
        I4[Alex Pina]
        I5[All Coaches]
        I6[All Buddies]
    end
```

---

## 9. Tool Execution

ADR 0009 defines the execution boundary; ADR 0139 normalizes character tool names
before that boundary, so aliases do not become separate tools.

### 9.1 Tool Plugin Architecture (ADR 0037)

```mermaid
graph TB
    subgraph Tool_Orchestrator["Tool Orchestrator"]
        Orch[ToolExecutorOrchestration]
        Registry[Plugin Registry]
    end

    subgraph Tool_Plugins["Tool Plugins"]
        Mindmap[mindmap-plugin]
        Quiz[quiz-plugin]
        Flash[flashcards-plugin]
        Summary[summary-plugin]
        Homework[homework-plugin]
        Search[search-plugin]
        Diagram[diagram-plugin]
        Timeline[timeline-plugin]
        Webcam[webcam-plugin]
        PDF[pdf-plugin]
        Formula[formula-plugin]
        Chart[chart-plugin]
    end

    subgraph Storage["Storage"]
        IDB[(IndexedDB)]
        Prisma[(PostgreSQL)]
    end

    Orch --> Registry
    Registry --> Mindmap
    Registry --> Quiz
    Registry --> Flash
    Registry --> Summary
    Registry --> Homework
    Registry --> Search
    Registry --> Diagram
    Registry --> Timeline
    Registry --> Webcam
    Registry --> PDF
    Registry --> Formula
    Registry --> Chart

    Mindmap --> IDB
    Quiz --> Prisma
    Flash --> Prisma
    Summary --> IDB
    PDF --> IDB
```

### 9.2 Tool Execution Flow

```mermaid
sequenceDiagram
    participant M as Professor AI
    participant O as Orchestrator
    participant P as Plugin
    participant S as SSE Stream
    participant DB as Storage
    participant UI as Tool Canvas

    M->>O: Tool call detected
    O->>O: Validate tool access
    O->>P: Execute plugin

    P->>S: tool_started event
    S-->>UI: Show loading

    loop Progress
        P->>S: tool_progress event
        S-->>UI: Update progress
    end

    P->>DB: Save material
    P->>S: tool_completed event
    S-->>UI: Render tool output

    UI->>UI: 80% canvas, 20% PiP
```

### 9.3 Voice Tool Commands (Unified)

**Tools work identically via Chat and Voice** - the Conversation Engine shares tool execution.

```mermaid
graph TB
    subgraph Input_Channels["Input Channels"]
        Chat["Chat: 'Create a mind map about geography'"]
        Voice["Voice: 'Fammi una mappa sulla geografia'"]
    end

    subgraph Voice_Tool_Commands["Voice Tool Commands (apps/web/src/lib/voice/voice-tool-commands/)"]
        Instructions["TOOL_USAGE_INSTRUCTIONS (Italian instructions for AI)"]
        Helpers["helpers.ts (isMindmapModificationCommand, isToolCreationCommand)"]
        Types["types.ts (VoiceToolDefinition, CreateMindmapArgs, etc.)"]
    end

    subgraph Shared_Tool_Orchestrator["Shared Tool Orchestrator"]
        Detect["Tool Call Detection"]
        Validate["Validate Tool Access (Tier)"]
        Execute["Execute Plugin"]
    end

    subgraph Output_Channels["Output Channels"]
        ChatOutput["Chat: Tool Canvas with Mermaid/React"]
        VoiceOutput["Voice: Tool Canvas + verbal confirmation"]
    end

    Chat --> Detect
    Voice --> Instructions
    Instructions --> Detect
    Helpers --> Detect
    Types --> Detect
    Detect --> Validate
    Validate --> Execute
    Execute --> ChatOutput
    Execute --> VoiceOutput
```

### 9.4 Available Voice Tools

| Tool Command           | Trigger Phrases                      | Output                   |
| ---------------------- | ------------------------------------ | ------------------------ |
| `create_mindmap`       | "Fammi una mappa", "Crea uno schema" | Mind map in canvas       |
| `create_quiz`          | "Interrogami", "Fammi delle domande" | Quiz (written or verbal) |
| `create_flashcards`    | "Fammi delle flashcard"              | Flashcard deck           |
| `create_summary`       | "Riassumimi", "Fai una sintesi"      | AI-generated summary     |
| `open_student_summary` | "Devo scrivere un riassunto"         | Empty editor for student |
| `create_diagram`       | "Fammi un flowchart"                 | Mermaid diagram          |
| `create_timeline`      | "Fai una linea del tempo"            | Timeline visualization   |
| `capture_homework`     | "Ti faccio vedere"                   | Webcam capture           |
| `search_archive`       | "Rivediamo quel quiz"                | Search past materials    |

### 9.5 Voice Mindmap Modification Commands

```mermaid
graph LR
    subgraph Voice_Commands["Real-time Voice Commands"]
        Add["mindmap_add_node: 'Aggiungi [concetto]'"]
        Connect["mindmap_connect_nodes: 'Collega A con B'"]
        Expand["mindmap_expand_node: 'Approfondisci [nodo]'"]
        Delete["mindmap_delete_node: 'Cancella [nodo]'"]
        Focus["mindmap_focus_node: 'Vai a [nodo]'"]
        Color["mindmap_set_color: 'Colora [nodo] di rosso'"]
    end

    subgraph Canvas["Tool Canvas (Live Update)"]
        Mindmap[Active Mindmap]
    end

    Add --> Mindmap
    Connect --> Mindmap
    Expand --> Mindmap
    Delete --> Mindmap
    Focus --> Mindmap
    Color --> Mindmap
```

---

## 10. RAG System

### 10.1 RAG Architecture (ADR 0033)

```mermaid
graph TB
    subgraph Indexing_Pipeline["Indexing Pipeline"]
        Doc[New Material]
        Chunk["Semantic Chunking (500 tokens + 50 overlap)"]
        Embed["Azure Embeddings (text-embedding-3-small)"]
        Store["pgvector Storage (1536 dimensions)"]
    end

    subgraph Retrieval_Pipeline["Retrieval Pipeline"]
        Query[User Message]
        QEmbed[Query Embedding]
        Search["Cosine Similarity (threshold > 0.6)"]
        Top3[Top 3 Results]
        Inject[Context Injection]
    end

    Doc --> Chunk
    Chunk --> Embed
    Embed --> Store

    Query --> QEmbed
    QEmbed --> Search
    Search --> Store
    Store --> Top3
    Top3 --> Inject
```

### 10.2 Content Embedding Model

```mermaid
erDiagram
    ContentEmbedding {
        string id PK
        string sourceType "material, conversation, note"
        string sourceId FK
        int chunkIndex
        vector embedding "1536 dims"
        string embeddingText "backup"
        json metadata "subject, tags, tokens"
        datetime createdAt
    }

    Material ||--o{ ContentEmbedding : has
    Conversation ||--o{ ContentEmbedding : has
```

---

## 11. Tier and Subscription

### 11.1 Tier Hierarchy (ADR 0071)

Limits come from tier configuration; the Trial/Base values shown are the local
fallback defaults, not evidence of current database settings. ADR 0168 removed
the per-Maestro cap across tiers. Model selection is environment/configuration
driven, not a fixed model name attached permanently to each tier.

```mermaid
graph TB
    subgraph Trial_Tier["Trial Tier"]
        T1[Anonymous User]
        T2["10 chats/day"]
        T3["5 min voice/day"]
        T4[No per-Maestro cap]
        T5["10 tool uses/day"]
        T6[Configured chat model]
    end

    subgraph Base_Tier["Base Tier"]
        B1[Registered Free]
        B2["50 chats/day"]
        B3["30 min voice/day"]
        B4[No per-Maestro cap]
        B5["30 tool uses/day"]
        B6[Configured education model]
    end

    subgraph Pro_Tier["Pro Tier"]
        P1[Paid Subscriber]
        P2[Unlimited chats]
        P3[Unlimited voice]
        P4[No per-Maestro cap]
        P5[All tools + priority]
        P6[Configured per-feature models]
    end

    T1 -->|Registration| B1
    B1 -->|Subscription| P1
```

### 11.2 TierService Flow

```mermaid
sequenceDiagram
    participant API as API Route
    participant TS as TierService
    participant Cache as Memory Cache
    participant DB as Database

    API->>TS: getEffectiveTier(userId)
    TS->>Cache: Check cache

    alt Cache hit
        Cache-->>TS: Cached tier
    else Cache miss
        TS->>DB: Load subscription
        DB-->>TS: UserSubscription
        TS->>TS: Validate dates
        TS->>Cache: Store result
    end

    TS-->>API: TierName

    API->>TS: checkFeatureAccess(userId, voice)
    TS->>TS: Get tier config
    TS->>TS: Check feature limits
    TS-->>API: boolean
```

### 11.3 Shared Model Across Tiers (ADR 0182, refining ADR 0073)

Tier flags control feature availability and usage, not text-model quality.
Every enabled text/tool feature resolves to the same GPT-6.1 Sol deployment;
voice retains its independent realtime selection.

```mermaid
graph LR
    subgraph Feature_Types["Feature Types"]
        Chat[chat]
        Realtime[realtime]
        PDF[pdf]
        Mindmap[mindmap]
        Quiz[quiz]
        Flash[flashcards]
        Summary[summary]
        Formula[formula]
    end

    TierFlags["Trial / Base / Pro feature flags"]
    TextModel["gpt-6.1-sol (mb-gpt-61-sol)"]
    VoiceModel["gpt-realtime-2.1 (independent voice selection)"]

    TierFlags --> Feature_Types
    Chat --> TextModel
    PDF --> TextModel
    Mindmap --> TextModel
    Quiz --> TextModel
    Flash --> TextModel
    Summary --> TextModel
    Formula --> TextModel
    Realtime --> VoiceModel
```

---

## 12. Trial Mode

### 12.1 Trial Session Flow (ADR 0056)

```mermaid
stateDiagram-v2
    [*] --> Anonymous: Visit site

    Anonymous: Anonymous User
    note right of Anonymous: Generate visitor ID

    Anonymous --> TrialSession: First interaction

    TrialSession: Active Trial
    note right of TrialSession: Track IP hash, limits, Professors

    TrialSession --> LimitReached: Exceed limits
    TrialSession --> Blocked: Abuse detected
    TrialSession --> InviteRequest: Request invite

    LimitReached: Limits Exhausted
    note right of LimitReached: Show upgrade prompt

    Blocked: 24-hour Block
    note right of Blocked: Anti-abuse score >= 15

    InviteRequest: Pending Approval

    InviteRequest --> Registered: Approved
    InviteRequest --> Rejected: Denied

    Registered: Full User
    note right of Registered: Migrate preferences
```

### 12.2 Anti-Abuse Scoring

```mermaid
graph TB
    subgraph Abuse_Signals["Abuse Signals"]
        IP["IP Changes (+5 points)"]
        Rapid["Rapid Requests (+3 points)"]
        Doc["Document Abuse (+2 points)"]
        Reset["Cookie Reset (+3 points)"]
    end

    subgraph Score_Evaluation["Score Evaluation"]
        Score[Abuse Score]
        Threshold{Score >= 15?}
    end

    subgraph Actions["Actions"]
        Allow[Allow Request]
        Block[24-hour Block]
    end

    IP --> Score
    Rapid --> Score
    Doc --> Score
    Reset --> Score

    Score --> Threshold
    Threshold -->|Yes| Block
    Threshold -->|No| Allow
```

---

## 13. Invite System

### 13.1 Invite Flow (ADR 0057)

```mermaid
sequenceDiagram
    participant U as Trial User
    participant UI as Invite Form
    participant API as /api/invites
    participant Admin as Admin
    participant Email as Resend
    participant Auth as Auth System

    U->>UI: Click Request Invite
    UI->>API: POST /request
    API->>API: Create InviteRequest (PENDING)
    API->>Email: Notify admin
    API-->>UI: Success

    Admin->>API: GET /admin/invites
    API-->>Admin: Pending requests

    Admin->>API: POST /approve
    API->>API: Update status (APPROVED)
    API->>API: Generate temp password
    API->>Email: Send approval + credentials

    U->>Auth: First login
    Auth->>Auth: Force password change
    Auth->>API: Migrate trial data
    API-->>U: Welcome to Base tier
```

### 13.2 Invite Request States

```mermaid
stateDiagram-v2
    [*] --> PENDING: Submit request

    PENDING: Pending Review

    PENDING --> APPROVED: Admin approves
    PENDING --> REJECTED: Admin rejects

    APPROVED: Approved
    note right of APPROVED: Email with credentials sent

    REJECTED: Rejected
    note right of REJECTED: Optional reason provided

    APPROVED --> MIGRATED: First login

    MIGRATED: Data Migrated
    note right of MIGRATED: Trial preferences to User profile
```

---

## 14. CI/CD Pipeline

### 14.1 GitHub Actions Workflow

```mermaid
graph TB
    subgraph Trigger["Trigger"]
        Push["Push to main/dev"]
        PR[Pull Request]
    end

    subgraph Lane1_Build["Lane 1: Build"]
        Build[Build and Lint]
        Typecheck[TypeScript Check]
        NextBuild[Next.js Build]
        Artifacts[Upload Artifacts]
    end

    subgraph Lane2_Security["Lane 2: Security"]
        TruffleHog[TruffleHog Scan]
        SecretScan[Legacy Secret Check]
        Audit[npm audit]
        SBOM[Generate SBOM]
    end

    subgraph Lane3_Tests["Lane 3: Tests"]
        Unit[Unit Tests]
        Coverage[Coverage Report]
        LLMSafety[LLM Safety Tests]
    end

    subgraph Lane4_Quality["Lane 4: Quality"]
        Docs[Documentation Check]
        Migrations[Migration Check]
        TODOs[Critical TODOs]
        CircularDeps[Circular Imports]
        ConsoleLog[console.log Check]
    end

    subgraph Lane5_E2E["Lane 5: E2E (PR only)"]
        Smoke[Smoke Tests]
        E2E[Full E2E]
        Mobile[Mobile E2E]
    end

    subgraph Lane6_Performance["Lane 6: Performance"]
        Bundle[Bundle Size]
        Lighthouse[Lighthouse CI]
    end

    subgraph Lane7_Docker["Lane 7: Docker"]
        Docker[Docker Build]
    end

    Push --> Build
    PR --> Build

    Build --> Artifacts
    TruffleHog --> SecretScan
    SecretScan --> Audit
    Audit --> SBOM

    Build --> Smoke
    Smoke --> E2E
    E2E --> Mobile

    Build --> Bundle
    Bundle --> Lighthouse
```

### 14.2 CI Job Dependencies

```mermaid
graph LR
    Build[build]
    SecretScan[secret-scanning]
    Security[security]
    Unit[unit-tests]
    LLM[llm-safety-tests]
    Docs[docs]
    Migrations[migrations]
    Quality[quality]
    Smoke[smoke-tests]
    E2E[e2e-tests]
    Mobile[mobile-e2e]
    Perf[performance]
    Docker[docker]

    SecretScan --> Security
    Build --> Smoke
    Build --> E2E
    Build --> Perf
    E2E --> Mobile
```

---

## 15. Git Hooks

### 15.1 Pre-Commit Hook

```mermaid
graph TB
    subgraph Pre_Commit_Checks["Pre-Commit Checks"]
        Secrets["secrets-scan.sh (TruffleHog + regex)"]
        LintStaged["lint-staged (ESLint + Prettier)"]
        CSP{CSP files changed?}
        CSPTest[CSP Validation Tests]
        Mobile{TSX files changed?}
        MobileCheck[Mobile Pattern Check]
    end

    subgraph Outcome["Outcome"]
        Pass[Commit Allowed]
        Fail[Commit Blocked]
    end

    Secrets -->|Pass| LintStaged
    Secrets -->|Fail| Fail

    LintStaged -->|Pass| CSP
    LintStaged -->|Fail| Fail

    CSP -->|Yes| CSPTest
    CSP -->|No| Mobile

    CSPTest -->|Pass| Mobile
    CSPTest -->|Fail| Fail

    Mobile -->|Yes| MobileCheck
    Mobile -->|No| Pass

    MobileCheck -->|Pass| Pass
    MobileCheck -->|Fail| Fail
```

### 15.2 Pre-Push Hook

```mermaid
graph TB
    subgraph Pre_Push_Vercel["pre-push-vercel.sh"]
        MigrationCheck["Migration Naming (YYYYMMDDHHMMSS_name)"]
        PrismaGen[prisma generate]
        Lint[npm run lint]
        Typecheck[npm run typecheck]
        AuditHigh[pnpm audit --audit-level high]
        Build[npm run build]
        VercelEnv[Vercel Env Check]
        CSRFCheck[CSRF Protection Check]
        CriticalTODOs[Critical TODOs Check]
        ConsoleLog[console.log Check]
        SecretsCheck[Secrets Exposure Check]
    end

    subgraph Outcome["Outcome"]
        Allow[Push Allowed]
        Block[Push Blocked]
    end

    MigrationCheck -->|Pass| PrismaGen
    PrismaGen -->|Pass| Lint
    Lint -->|Pass| Typecheck
    Typecheck -->|Pass| AuditHigh
    AuditHigh -->|Pass| Build
    Build -->|Pass| VercelEnv
    VercelEnv -->|Pass| CSRFCheck
    CSRFCheck -->|Pass| CriticalTODOs
    CriticalTODOs -->|Pass| ConsoleLog
    ConsoleLog -->|Pass| SecretsCheck
    SecretsCheck -->|Pass| Allow

    MigrationCheck -->|Fail| Block
    PrismaGen -->|Fail| Block
    Lint -->|Fail| Block
    Typecheck -->|Fail| Block
    Build -->|Fail| Block
```

---

## 16. Cron Jobs

### 16.1 Scheduled Tasks (apps/web/vercel.json)

```mermaid
graph TB
    subgraph Every_5_Minutes["Every 5 Minutes"]
        Metrics["/api/cron/metrics-push (SLI metrics to Grafana)"]
    end

    subgraph Daily_3AM["Daily 3 AM"]
        DataRetention["/api/cron/data-retention (GDPR cleanup)"]
        BusinessMetrics["/api/cron/business-metrics-daily (KPI aggregation)"]
    end

    subgraph Daily_9AM["Daily 9 AM"]
        TrialNurturing["/api/cron/trial-nurturing (Email automation)"]
    end

    subgraph Authorization["Authorization"]
        CronSecret[CRON_SECRET header]
    end

    CronSecret --> Metrics
    CronSecret --> DataRetention
    CronSecret --> BusinessMetrics
    CronSecret --> TrialNurturing
```

### 16.2 Data Retention Flow

```mermaid
sequenceDiagram
    participant Cron as Cron Trigger
    participant API as /api/cron/data-retention
    participant DB as Database
    participant Log as Audit Log

    Cron->>API: GET (CRON_SECRET)
    API->>DB: Find expired sessions
    Note over DB: TTL 365d conversations, 730d progress

    API->>DB: Anonymize PII
    API->>DB: Delete marked records
    API->>Log: Record deletion count

    API-->>Cron: deleted N, anonymized M
```

---

## 17. API Routes

### 17.1 API Route Organization

```mermaid
graph TB
    subgraph API["/api"]
        subgraph Auth["Auth"]
            AuthLogin["/auth/login"]
            AuthLogout["/auth/logout"]
            AuthGoogle["/auth/google"]
            AuthSession["/auth/session"]
        end

        subgraph Chat["Chat"]
            ChatRoute["/chat"]
            ChatStream["/chat/stream"]
        end

        subgraph Voice["Voice"]
            RealtimeToken["/realtime/token"]
            RealtimeEphemeral["/realtime/ephemeral-token"]
            RealtimeStart["/realtime/start"]
            RealtimeStatus["/realtime/status"]
        end

        subgraph User["User"]
            UserProfile["/user/profile"]
            UserSettings["/user/settings"]
            UserSubscription["/user/subscription"]
            UserUsage["/user/usage"]
        end

        subgraph Admin["Admin"]
            AdminTiers["/admin/tiers"]
            AdminUsers["/admin/users"]
            AdminInvites["/admin/invites"]
            AdminCounts["/admin/counts"]
            AdminFunnel["/admin/funnel"]
        end

        subgraph Content["Content"]
            Conversations["/conversations"]
            Materials["/materials"]
            Collections["/collections"]
            Tags["/tags"]
        end

        subgraph Education["Education"]
            Flashcards["/flashcards"]
            Quizzes["/quizzes"]
            LearningPath["/learning-path"]
            StudyKit["/study-kit"]
        end

        subgraph Gamification["Gamification"]
            Points["/gamification/points"]
            Achievements["/gamification/achievements"]
            Streak["/gamification/streak"]
        end

        subgraph System["System"]
            Health["/health"]
            HealthDetailed["/health/detailed"]
            Metrics["/metrics"]
            CronRoutes["/cron/*"]
        end
    end
```

### 17.2 Request Flow

```mermaid
sequenceDiagram
    participant Client
    participant Middleware
    participant Route as API Route
    participant Auth as validateAuth()
    participant CSRF as requireCSRF()
    participant Handler as Business Logic
    participant DB as Database

    Client->>Middleware: Request
    Middleware->>Middleware: Rate limiting
    Middleware->>Route: Forward

    alt Authenticated Endpoint
        Route->>CSRF: Check CSRF (mutations)
        CSRF-->>Route: Valid
        Route->>Auth: validateAuth()
        Auth-->>Route: userId, isAdmin
    end

    Route->>Handler: Process request
    Handler->>DB: Data operations
    DB-->>Handler: Result
    Handler-->>Route: Response
    Route-->>Client: JSON response
```

---

## 18. Accessibility System

### 18.1 Seven DSA Profiles (ADR 0060)

```mermaid
graph TB
    subgraph Accessibility_Profiles["Accessibility Profiles"]
        Dyslexia["Dyslexia (OpenDyslexic, spacing, TTS)"]
        ADHD["ADHD (Pomodoro, focus mode)"]
        Visual["Visual Impairment (High contrast, large text)"]
        Motor["Motor Impairment (Keyboard nav, large targets)"]
        Autism["Autism (Reduced motion, structure)"]
        Auditory["Auditory Impairment (Visual cues, captions)"]
        CP["Cerebral Palsy (Combined adaptations)"]
    end

    subgraph Settings_Storage["Settings Storage"]
        Cookie["mirrorbuddy-a11y (90-day cookie)"]
        Store[Zustand Store]
    end

    subgraph Components["Components"]
        FloatingBtn["a11y-floating-button (44x44px trigger)"]
        QuickPanel["a11y-quick-panel (Settings panel)"]
    end

    Dyslexia --> Store
    ADHD --> Store
    Visual --> Store
    Motor --> Store
    Autism --> Store
    Auditory --> Store
    CP --> Store

    Store --> Cookie
    FloatingBtn --> QuickPanel
    QuickPanel --> Store
```

### 18.2 WCAG 2.1 AA Requirements

```mermaid
graph LR
    subgraph Perceivable["Perceivable"]
        Contrast["4.5:1 contrast"]
        TextAlt[Text alternatives]
        Captions[Captions]
    end

    subgraph Operable["Operable"]
        Keyboard[Keyboard accessible]
        Focus[Visible focus]
        Touch[44px touch targets]
    end

    subgraph Understandable["Understandable"]
        Readable[Readable text]
        Predictable[Predictable]
        Input[Input assistance]
    end

    subgraph Robust["Robust"]
        Compatible[Compatible]
        Valid[Valid HTML]
    end
```

---

## 19. Compliance and Safety

### 19.1 Five-Layer Safety Architecture (ADR 0004)

```mermaid
graph TB
    subgraph Layer1_System_Prompt["Layer 1: System Prompt"]
        Safety[SAFETY_GUIDELINES injection]
    end

    subgraph Layer2_Input_Filter["Layer 2: Input Filter"]
        ContentFilter[Content Filter]
        PII[PII Detection]
    end

    subgraph Layer3_Jailbreak["Layer 3: Jailbreak Detection"]
        Patterns[Pattern Matching]
        Heuristics[Heuristics]
    end

    subgraph Layer4_Output["Layer 4: Output Sanitizer"]
        OutputFilter[Response Filter]
        DOMPurify[DOMPurify]
    end

    subgraph Layer5_Monitoring["Layer 5: Monitoring"]
        SafetyEvent[SafetyEvent logging]
        AdminDash[Admin Dashboard]
    end

    Input[User Input] --> ContentFilter
    ContentFilter --> PII
    PII --> Patterns
    Patterns --> Heuristics
    Heuristics --> LLM[LLM Processing]
    LLM --> OutputFilter
    OutputFilter --> DOMPurify
    DOMPurify --> Output[Safe Output]

    ContentFilter --> SafetyEvent
    Patterns --> SafetyEvent
    LLM -->|provider self-harm block: crisis reply| SafetyEvent
    OutputFilter --> SafetyEvent
    SafetyEvent --> AdminDash
```

### 19.2 Compliance Framework

```mermaid
graph TB
    subgraph Regulatory_Requirements["Regulatory Requirements"]
        EUAI["EU AI Act 2024/1689"]
        Italy["L.132/2025 Italy"]
        GDPR[GDPR]
        COPPA[COPPA]
        WCAG[WCAG 2.1 AA]
    end

    subgraph Documentation["Documentation"]
        DPIA[DPIA.md]
        AIPolicy[AI-POLICY.md]
        ModelCard[MODEL-CARD.md]
        RiskMgmt[AI-RISK-MANAGEMENT.md]
        BiasAudit[BIAS-AUDIT-REPORT.md]
    end

    subgraph Public_Pages["Public Pages"]
        AITransparency["/ai-transparency"]
        Privacy["/privacy"]
        Terms["/terms"]
    end

    subgraph Admin_Tools["Admin Tools"]
        SafetyDash["/admin/safety"]
        AuditLog["/api/compliance/audit-log"]
        DataExport["/api/privacy/export-data"]
    end

    EUAI --> DPIA
    EUAI --> AIPolicy
    GDPR --> Privacy
    GDPR --> DataExport
    COPPA --> Terms
    WCAG --> AITransparency
```

### 19.3 COPPA Compliance Flow

Children's Online Privacy Protection Act compliance for users under 13.

```mermaid
stateDiagram-v2
    [*] --> AgeCheck: User starts registration

    AgeCheck: Age Verification
    note right of AgeCheck: Birth date input

    AgeCheck --> Adult: Age >= 13
    AgeCheck --> MinorFlow: Age < 13

    Adult: Standard Registration
    Adult --> [*]: Complete

    MinorFlow: Minor Flow (COPPA)

    MinorFlow --> ParentEmail: Request parent email

    ParentEmail: Parent Contact
    note right of ParentEmail: Store only parent email initially

    ParentEmail --> VerificationSent: Send verification email

    VerificationSent: Awaiting Parent Response
    note right of VerificationSent: 7-day expiry

    VerificationSent --> ParentConsent: Parent clicks link
    VerificationSent --> Expired: No response 7 days

    Expired: Request Expired
    Expired --> DataDeleted: Auto-delete child data

    ParentConsent: Parent Consent Form
    note right of ParentConsent: Explain data collection + rights

    ParentConsent --> Approved: Parent approves
    ParentConsent --> Denied: Parent denies

    Denied: Consent Denied
    Denied --> DataDeleted: Delete all child data

    DataDeleted: Data Purged
    DataDeleted --> [*]

    Approved: Verified Minor Account
    note right of Approved: Limited data collection + parent dashboard access

    Approved --> [*]
```

### 19.4 GDPR Data Lifecycle

Complete data flow from collection to deletion per GDPR Articles 5, 6, 17.

```mermaid
graph TB
    subgraph Collection["1. Data Collection"]
        Input["User Input (Chat, Voice, Profile)"]
        Consent["Consent Capture (Cookie + ToS)"]
        Legal["Legal Basis: Consent or Contract"]
    end

    subgraph Processing["2. Data Processing"]
        Minimize["Data Minimization (Collect only necessary)"]
        Purpose["Purpose Limitation (Education only)"]
        Accuracy["Accuracy (User can correct)"]
    end

    subgraph Storage["3. Data Storage"]
        Encrypt["Encryption at Rest (AES-256)"]
        Transit["Encryption in Transit (TLS 1.3)"]
        Location["EU Data Residency (Supabase EU)"]
    end

    subgraph Retention["4. Retention Policy"]
        Active["Active Data (User account exists)"]
        Inactive["Inactive 365 days: Archive"]
        Expired["Archived 730 days: Delete"]
    end

    subgraph Deletion["5. Data Deletion"]
        UserRequest["User Requests Deletion (Art. 17)"]
        AutoRetention["Auto Retention Expiry"]
        AccountClose["Account Closure"]

        SoftDelete["Soft Delete (30-day grace)"]
        HardDelete["Hard Delete (Irreversible)"]
        AuditLog["Audit Log (Anonymized record)"]
    end

    Input --> Consent
    Consent --> Legal
    Legal --> Minimize
    Minimize --> Purpose
    Purpose --> Accuracy

    Accuracy --> Encrypt
    Encrypt --> Transit
    Transit --> Location

    Location --> Active
    Active --> Inactive
    Inactive --> Expired

    UserRequest --> SoftDelete
    AutoRetention --> SoftDelete
    AccountClose --> SoftDelete
    Expired --> HardDelete

    SoftDelete --> HardDelete
    HardDelete --> AuditLog
```

### 19.5 User Rights (GDPR Articles 15-22)

```mermaid
graph TB
    subgraph User_Rights["GDPR User Rights"]
        Art15["Art. 15: Right of Access"]
        Art16["Art. 16: Right to Rectification"]
        Art17["Art. 17: Right to Erasure"]
        Art18["Art. 18: Right to Restriction"]
        Art20["Art. 20: Right to Portability"]
        Art21["Art. 21: Right to Object"]
        Art22["Art. 22: Automated Decision Rights"]
    end

    subgraph Implementation["Implementation"]
        subgraph Access["Access (Art. 15)"]
            ExportAPI["GET /api/privacy/export-data"]
            ExportFormat["JSON + PDF export"]
        end

        subgraph Rectification["Rectification (Art. 16)"]
            ProfileEdit["PUT /api/user/profile"]
            SettingsEdit["PUT /api/user/settings"]
        end

        subgraph Erasure["Erasure (Art. 17)"]
            DeleteAPI["DELETE /api/user/account"]
            GracePeriod["30-day grace period"]
            Confirmation["Email confirmation required"]
        end

        subgraph Restriction["Restriction (Art. 18)"]
            PauseAPI["POST /api/user/pause-processing"]
            DataFreeze["Freeze data, stop AI processing"]
        end

        subgraph Portability["Portability (Art. 20)"]
            PortableAPI["GET /api/privacy/portable-export"]
            MachineFormat["JSON machine-readable"]
        end

        subgraph Object["Object (Art. 21)"]
            OptOutAPI["POST /api/user/opt-out"]
            MarketingStop["Stop marketing emails"]
            AnalyticsStop["Stop analytics collection"]
        end

        subgraph Automated["Automated Decisions (Art. 22)"]
            ExplainAPI["GET /api/ai/explanation"]
            HumanReview["Request human review"]
            AITransparency["/ai-transparency page"]
        end
    end

    Art15 --> ExportAPI
    Art16 --> ProfileEdit
    Art17 --> DeleteAPI
    Art18 --> PauseAPI
    Art20 --> PortableAPI
    Art21 --> OptOutAPI
    Art22 --> ExplainAPI
```

### 19.6 Consent Management

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Consent UI
    participant API as /api/consent
    participant DB as Database
    participant Cookie as Cookie Store

    Note over U,Cookie: First Visit

    U->>UI: Visit site
    UI->>UI: Show Cookie Banner
    U->>UI: Accept/Customize

    alt Accept All
        UI->>Cookie: Set mirrorbuddy-consent (all)
        UI->>API: POST consent (all categories)
    else Customize
        UI->>UI: Show preference panel
        U->>UI: Select categories
        UI->>Cookie: Set mirrorbuddy-consent (selected)
        UI->>API: POST consent (selected)
    else Reject Non-Essential
        UI->>Cookie: Set mirrorbuddy-consent (essential only)
        UI->>API: POST consent (essential)
    end

    API->>DB: Store ConsentRecord
    Note over DB: userId, categories, timestamp, version

    Note over U,Cookie: Subsequent Visits

    U->>UI: Return visit
    UI->>Cookie: Check mirrorbuddy-consent
    Cookie-->>UI: Consent preferences
    UI->>UI: Apply preferences (no banner)

    Note over U,Cookie: Consent Update

    U->>UI: Open privacy settings
    UI->>API: GET /api/consent
    API->>DB: Load ConsentRecord
    DB-->>API: Current preferences
    API-->>UI: Show current state
    U->>UI: Modify preferences
    UI->>API: PUT /api/consent
    API->>DB: Update + version bump
    API->>Cookie: Update cookie
```

### 19.7 Consent Categories

```mermaid
graph TB
    subgraph Essential["Essential (Always On)"]
        Auth["Authentication cookies"]
        CSRF["CSRF protection"]
        Session["Session management"]
        A11y["Accessibility preferences"]
    end

    subgraph Functional["Functional (Opt-in)"]
        Prefs["User preferences sync"]
        Language["Language settings"]
        Theme["Theme preferences"]
    end

    subgraph Analytics["Analytics (Opt-in)"]
        Usage["Usage analytics"]
        Performance["Performance metrics"]
        ErrorTrack["Error tracking (Sentry)"]
    end

    subgraph Marketing["Marketing (Opt-in)"]
        Email["Email campaigns"]
        Nurturing["Trial nurturing"]
        Updates["Product updates"]
    end

    subgraph AI_Processing["AI Processing (Opt-in)"]
        Training["Conversation for AI improvement"]
        Personalization["Learning personalization"]
        Recommendations["Content recommendations"]
    end
```

### 19.8 Parent Dashboard (ADR 0008)

GDPR-compliant parental oversight for minor users.

```mermaid
graph TB
    subgraph Parent_Access["Parent Access"]
        ParentAuth["Parent Authentication"]
        LinkedMinors["Linked Minor Accounts"]
    end

    subgraph Dashboard_Features["Dashboard Features"]
        subgraph Activity_View["Activity View (Read-Only)"]
            Sessions["Study Sessions (times, duration)"]
            Subjects["Subjects studied"]
            Progress["Learning progress"]
            TimeSpent["Time spent per day/week"]
        end

        subgraph Privacy_Controls["Privacy Controls"]
            DataExport["Export child's data"]
            DataDelete["Request data deletion"]
            ConsentManage["Manage consents"]
            AIOptOut["Opt-out of AI personalization"]
        end

        subgraph Safety_Features["Safety Features"]
            TimeLimit["Set daily time limits"]
            Notifications["Activity notifications"]
            EmergencyStop["Emergency session stop"]
        end
    end

    subgraph NOT_Visible["NOT Visible to Parents"]
        ChatContent["Chat conversation content"]
        VoiceTranscripts["Voice transcripts"]
        PersonalNotes["Personal notes"]
        EmotionalState["Emotional indicators"]
    end

    ParentAuth --> LinkedMinors
    LinkedMinors --> Activity_View
    LinkedMinors --> Privacy_Controls
    LinkedMinors --> Safety_Features
```

### 19.9 Parent-Minor Link Flow

```mermaid
sequenceDiagram
    participant P as Parent
    participant M as Minor
    participant API as API
    participant Email as Email Service
    participant DB as Database

    Note over P,DB: Initial Link (COPPA Flow)

    P->>API: POST /api/parent/verify-consent
    API->>DB: Create ParentMinorLink (pending)
    API->>Email: Send verification to parent

    P->>Email: Click verification link
    Email->>API: GET /api/parent/verify/{token}
    API->>DB: Activate link
    API-->>P: Redirect to dashboard

    Note over P,DB: Ongoing Access

    P->>API: GET /api/parent/dashboard
    API->>API: Validate parent session
    API->>DB: Load linked minors
    DB-->>API: Minor activity (filtered)
    API-->>P: Dashboard data

    Note over P,DB: Revoke Access

    M->>API: POST /api/user/revoke-parent (age >= 13)
    API->>DB: Deactivate ParentMinorLink
    API->>Email: Notify parent
    API-->>M: Confirmation
```

### 19.10 EU AI Act Compliance

High-risk AI system requirements per EU AI Act 2024/1689.

```mermaid
graph TB
    subgraph Risk_Classification["Risk Classification"]
        HighRisk["High-Risk: Education AI System"]
        Note1["Art. 6 Annex III: AI in education"]
    end

    subgraph Required_Documentation["Required Documentation"]
        TechDoc["Technical Documentation (Art. 11)"]
        RiskMgmt["Risk Management System (Art. 9)"]
        DataGov["Data Governance (Art. 10)"]
        Logging["Automatic Logging (Art. 12)"]
        Transparency["Transparency (Art. 13)"]
        HumanOversight["Human Oversight (Art. 14)"]
        Accuracy["Accuracy and Robustness (Art. 15)"]
    end

    subgraph Implementation["MirrorBuddy Implementation"]
        subgraph Tech_Docs["Technical Docs"]
            ModelCard["MODEL-CARD.md"]
            DPIA["DPIA.md"]
            BiasAudit["BIAS-AUDIT-REPORT.md"]
        end

        subgraph Risk_System["Risk System"]
            RiskRegister["AI-RISK-MANAGEMENT.md"]
            SafetyLayers["5-Layer Safety Architecture"]
            IncidentLog["SafetyEvent logging"]
        end

        subgraph Data_Gov["Data Governance"]
            DataPolicy["Privacy Policy"]
            RetentionPolicy["Retention Cron Job"]
            MinimizationRules["Data Minimization"]
        end

        subgraph Logging_System["Logging System"]
            AuditTrail["AuditEntry table"]
            ConversationLog["Message storage"]
            SafetyEvents["SafetyEvent table"]
        end

        subgraph Transparency_UI["Transparency UI"]
            AIPage["/ai-transparency page"]
            Disclosure["AI disclosure in chat"]
            Explanations["Decision explanations"]
        end

        subgraph Human_Oversight_System["Human Oversight"]
            AdminDash["/admin/safety dashboard"]
            ManualReview["Manual incident review"]
            KillSwitch["Emergency AI disable"]
        end
    end

    HighRisk --> TechDoc
    HighRisk --> RiskMgmt
    HighRisk --> DataGov
    HighRisk --> Logging
    HighRisk --> Transparency
    HighRisk --> HumanOversight
    HighRisk --> Accuracy

    TechDoc --> Tech_Docs
    RiskMgmt --> Risk_System
    DataGov --> Data_Gov
    Logging --> Logging_System
    Transparency --> Transparency_UI
    HumanOversight --> Human_Oversight_System
```

### 19.11 Human Oversight Mechanisms (Art. 14)

```mermaid
graph TB
    subgraph Oversight_Levels["Oversight Levels"]
        L1["Level 1: Automated Monitoring"]
        L2["Level 2: Alert Review"]
        L3["Level 3: Manual Intervention"]
        L4["Level 4: Emergency Stop"]
    end

    subgraph L1_Automated["Level 1: Automated"]
        SafetyFilters["5-Layer Safety Filters"]
        MetricsCollect["Metrics Collection"]
        AnomalyDetect["Anomaly Detection"]
    end

    subgraph L2_Alerts["Level 2: Alerts"]
        SafetyAlerts["Safety Event Alerts"]
        ThresholdAlerts["Threshold Breaches"]
        BiasAlerts["Bias Detection Alerts"]
    end

    subgraph L3_Manual["Level 3: Manual Review"]
        IncidentReview["Incident Review Queue"]
        ConversationAudit["Conversation Audit"]
        DecisionOverride["AI Decision Override"]
    end

    subgraph L4_Emergency["Level 4: Emergency"]
        KillSwitch["AI Kill Switch"]
        FeatureDisable["Feature Disable"]
        UserBlock["User Session Block"]
        RollbackDeploy["Rollback Deployment"]
    end

    subgraph Triggers["Escalation Triggers"]
        T1["Severity S0: Immediate L4"]
        T2["Severity S1: L3 + Alert"]
        T3["Severity S2: L2 Review"]
        T4["Severity S3: L1 Log"]
    end

    L1 --> L2
    L2 --> L3
    L3 --> L4

    SafetyFilters --> MetricsCollect
    MetricsCollect --> AnomalyDetect
    AnomalyDetect --> SafetyAlerts

    T1 --> KillSwitch
    T2 --> IncidentReview
    T3 --> SafetyAlerts
    T4 --> MetricsCollect
```

### 19.12 AI Explainability

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Chat UI
    participant API as /api/ai/explanation
    participant LLM as AI Model
    participant DB as AuditEntry

    U->>UI: Click "Why this response?"
    UI->>API: GET /explanation/{messageId}

    API->>DB: Load message context
    DB-->>API: Original prompt, safety flags, tool calls

    API->>API: Build explanation context

    API->>LLM: Generate explanation
    Note over LLM: "Explain why you gave this response"

    LLM-->>API: Explanation text

    API->>DB: Log explanation request (audit)

    API-->>UI: Explanation response
    UI->>U: Show explanation modal

    Note over UI: Includes: reasoning, sources, limitations
```

### 19.13 Compliance Audit Trail

```mermaid
erDiagram
    AuditEntry {
        string id PK
        datetime timestamp
        string action "consent_given, data_exported, etc."
        string actorType "user, parent, admin, system"
        string actorId FK
        string targetType "user, conversation, etc."
        string targetId FK
        json details "action-specific data"
        string ipHash "anonymized IP"
        string userAgent
    }

    ConsentRecord {
        string id PK
        string userId FK
        json categories "essential, functional, analytics, marketing, ai"
        string version "consent version"
        datetime givenAt
        datetime updatedAt
        string source "banner, settings, registration"
    }

    DataRequest {
        string id PK
        string userId FK
        string type "export, delete, rectify, restrict"
        string status "pending, processing, completed, rejected"
        datetime requestedAt
        datetime completedAt
        string completedBy "system or admin ID"
        json response "export URL or rejection reason"
    }

    SafetyEvent {
        string id PK
        string conversationId FK
        string userId FK
        string eventType "content_blocked, jailbreak_detected, pii_detected"
        string severity "S0, S1, S2, S3"
        json details "input, output, action taken"
        datetime timestamp
        boolean reviewed
        string reviewedBy FK
    }

    User ||--o{ AuditEntry : generates
    User ||--o{ ConsentRecord : has
    User ||--o{ DataRequest : submits
    User ||--o{ SafetyEvent : triggers
```

### 19.14 Data Breach Notification (GDPR Art. 33-34)

72-hour notification requirement to supervisory authority.

```mermaid
sequenceDiagram
    participant Detect as Detection System
    participant CISO as Security Team
    participant DPO as Data Protection Officer
    participant DPA as Supervisory Authority
    participant Users as Affected Users
    participant Log as Audit Log

    Note over Detect,Log: T+0: Breach Detected

    Detect->>CISO: Security alert triggered
    CISO->>CISO: Assess breach severity
    CISO->>Log: Log incident (timestamp T+0)

    alt High Risk Breach
        CISO->>DPO: Escalate immediately
        DPO->>DPO: Assess risk to data subjects

        Note over DPO,DPA: T+72h MAX: DPA Notification

        DPO->>DPA: Notify supervisory authority
        Note over DPA: Include: nature, categories,<br/>approx subjects, consequences,<br/>measures taken

        DPO->>Log: Log DPA notification

        alt High Risk to Individuals
            Note over DPO,Users: Without undue delay

            DPO->>Users: Notify affected users
            Note over Users: Clear language: what happened,<br/>likely consequences,<br/>measures to protect themselves

            DPO->>Log: Log user notifications
        end
    else Low Risk Breach
        CISO->>DPO: Document internally
        DPO->>Log: Log decision not to notify
        Note over Log: Justification required
    end

    CISO->>CISO: Implement containment
    CISO->>CISO: Root cause analysis
    CISO->>Log: Log remediation actions
```

### 19.15 Third-Party Data Flow

Data sharing with external processors per GDPR Article 28.

```mermaid
graph TB
    subgraph MirrorBuddy["MirrorBuddy (Controller)"]
        App[Application]
    end

    subgraph EU_Processors["EU Processors (Adequate)"]
        subgraph Supabase["Supabase (Germany)"]
            SB_Data["User profiles, conversations,<br/>learning progress, materials"]
            SB_Risk["Risk: NEGLIGIBLE"]
        end

        subgraph Azure["Azure OpenAI (Sweden)"]
            AZ_Data["Conversation text (sanitized),<br/>NO PII sent"]
            AZ_Risk["Risk: NEGLIGIBLE"]
        end
    end

    subgraph US_Processors["US Processors (SCCs)"]
        subgraph Vercel["Vercel (US + EU Edge)"]
            V_Data["Request logs (IP anonymized),<br/>deployment artifacts"]
            V_Risk["Risk: LOW"]
        end

        subgraph Resend["Resend (US)"]
            R_Data["Email addresses only,<br/>transactional emails"]
            R_Risk["Risk: LOW"]
        end

        subgraph Upstash["Upstash Redis (US)"]
            U_Data["Hashed session IDs,<br/>rate limit counters, 1h TTL"]
            U_Risk["Risk: VERY LOW"]
        end

        subgraph Sentry["Sentry (US)"]
            SE_Data["Error traces (PII scrubbed),<br/>performance metrics"]
            SE_Risk["Risk: LOW"]
        end

        subgraph Grafana["Grafana Cloud (US)"]
            G_Data["Aggregated metrics only,<br/>NO user data"]
            G_Risk["Risk: NEGLIGIBLE"]
        end
    end

    App -->|"Profiles, Conversations"| SB_Data
    App -->|Chat prompts sanitized| AZ_Data
    App -->|"HTTP requests"| V_Data
    App -->|"Notification emails"| R_Data
    App -->|"Session hashes"| U_Data
    App -->|"Error reports"| SE_Data
    App -->|"System metrics"| G_Data
```

### 19.16 DSAR Response SLA (GDPR Art. 12)

Data Subject Access Request response timeline.

```mermaid
gantt
    title DSAR Response Timeline (30 Days Max)
    dateFormat  YYYY-MM-DD
    axisFormat %d

    section Receipt
    Request received           :milestone, m1, 2026-01-01, 0d
    Acknowledge receipt (24h)  :a1, 2026-01-01, 1d

    section Verification
    Verify identity            :a2, after a1, 2d
    Validate request scope     :a3, after a2, 1d

    section Processing
    Gather data from systems   :a4, after a3, 5d
    Review for third-party data:a5, after a4, 3d
    Prepare export package     :a6, after a5, 3d

    section Delivery
    Quality review             :a7, after a6, 2d
    Deliver to requester       :a8, after a7, 1d
    Log completion             :milestone, m2, after a8, 0d

    section Buffer
    Extension buffer (complex) :crit, a9, after a8, 12d
```

```mermaid
stateDiagram-v2
    [*] --> Received: User submits request

    Received: Request Received
    note right of Received: Auto-acknowledge within 24h

    Received --> Verifying: Start verification

    Verifying: Identity Verification
    note right of Verifying: Email confirmation or ID check

    Verifying --> Rejected: Verification failed
    Verifying --> Processing: Identity confirmed

    Rejected: Request Rejected
    note right of Rejected: Log rejection reason

    Processing: Data Gathering
    note right of Processing: Query all systems

    Processing --> Review: Data compiled

    Review: Privacy Review
    note right of Review: Remove third-party PII

    Review --> Preparing: Review complete

    Preparing: Export Preparation
    note right of Preparing: JSON + PDF format

    Preparing --> Delivered: Export ready

    Delivered: Request Fulfilled
    note right of Delivered: Within 30 days

    Delivered --> [*]
    Rejected --> [*]

    Processing --> Extended: Complex request
    Extended: Extension (max +60 days)
    note right of Extended: Notify user of delay
    Extended --> Review
```

### 19.17 Age Gating Implementation

Content restriction based on user age (COPPA, Italian L.132/2025).

```mermaid
graph TB
    subgraph Age_Verification["Age Verification"]
        Profile["User Profile (age range)"]
        Calculate["Calculate age from birth year"]
    end

    subgraph Age_Brackets["Age Brackets"]
        Under13["Under 13 (COPPA)"]
        Age13_15["13-15 (Italian minor)"]
        Age16_17["16-17 (GDPR minor)"]
        Adult["18+ (Adult)"]
    end

    subgraph Content_Restrictions["Content Restrictions"]
        subgraph Blocked_Under13["Blocked for Under 13"]
            B1["Explicit historical content"]
            B2["Medical/health detailed"]
            B3["Violence in history"]
            B4["Relationship topics"]
        end

        subgraph Blocked_Under16["Blocked for Under 16"]
            B5["Political opinions"]
            B6["Religious debates"]
            B7["Controversial ethics"]
        end

        subgraph Allowed_All["Allowed for All Ages"]
            A1["Core curriculum"]
            A2["Age-appropriate examples"]
            A3["Educational games"]
            A4["Study tools"]
        end
    end

    subgraph Implementation["Implementation"]
        AgeGate["apps/web/src/lib/safety/age-gating.ts"]
        TopicFilter["Topic filter in system prompt"]
        ResponseCheck["Response age-appropriateness check"]
    end

    Profile --> Calculate
    Calculate --> Under13
    Calculate --> Age13_15
    Calculate --> Age16_17
    Calculate --> Adult

    Under13 --> Blocked_Under13
    Under13 --> Blocked_Under16
    Age13_15 --> Blocked_Under16

    AgeGate --> TopicFilter
    TopicFilter --> ResponseCheck
```

### 19.18 Security Incident Response

Full incident response flow (beyond AI safety events).

```mermaid
stateDiagram-v2
    [*] --> Detection: Incident detected

    state Detection {
        Automated: Automated Detection
        Manual: Manual Report
        External: External Report
    }

    Detection --> Triage: Alert triggered

    Triage: Incident Triage
    note right of Triage: Classify severity (S0-S3)

    Triage --> S0: Critical
    Triage --> S1: High
    Triage --> S2: Medium
    Triage --> S3: Low

    state S0 {
        S0_1: Page on-call immediately
        S0_2: War room activated
        S0_3: All hands on deck
    }

    state S1 {
        S1_1: Alert security team
        S1_2: Begin investigation
        S1_3: Prepare containment
    }

    state S2 {
        S2_1: Queue for review
        S2_2: Investigate next business day
    }

    state S3 {
        S3_1: Log for tracking
        S3_2: Batch review weekly
    }

    S0 --> Containment
    S1 --> Containment
    S2 --> Investigation
    S3 --> Monitoring

    Containment: Containment
    note right of Containment: Isolate, disable, block

    Containment --> Investigation

    Investigation: Investigation
    note right of Investigation: Root cause analysis

    Investigation --> Remediation

    Remediation: Remediation
    note right of Remediation: Fix vulnerability

    Remediation --> Recovery

    Recovery: Recovery
    note right of Recovery: Restore services

    Recovery --> PostMortem

    PostMortem: Post-Mortem
    note right of PostMortem: Document lessons learned

    PostMortem --> [*]

    Monitoring: Monitoring
    Monitoring --> [*]
```

### 19.19 Incident Severity Matrix

```mermaid
graph TB
    subgraph Severity_Levels["Severity Levels"]
        S0["S0: Critical (Data breach, system down)"]
        S1["S1: High (Security vulnerability, data exposure risk)"]
        S2["S2: Medium (Service degradation, minor security issue)"]
        S3["S3: Low (Cosmetic, non-urgent)"]
    end

    subgraph Response_Times["Response Times"]
        R0["S0: 15 min response, 4h resolution target"]
        R1["S1: 1h response, 24h resolution target"]
        R2["S2: 4h response, 72h resolution target"]
        R3["S3: Next business day, 1 week resolution"]
    end

    subgraph Notification["Notification Required"]
        N0["S0: CEO, DPO, Legal, All Engineering"]
        N1["S1: CTO, Security Team, Affected Team"]
        N2["S2: Team Lead, Security Team"]
        N3["S3: Ticket in backlog"]
    end

    S0 --> R0
    S1 --> R1
    S2 --> R2
    S3 --> R3

    S0 --> N0
    S1 --> N1
    S2 --> N2
    S3 --> N3
```

### 19.20 Annual Compliance Calendar

GDPR Article 35(11) requires regular DPIA review.

```mermaid
gantt
    title Annual Compliance Calendar
    dateFormat  YYYY-MM-DD
    axisFormat %b

    section Q1: Review
    DPIA Annual Review          :q1_1, 2026-01-15, 14d
    AI Risk Assessment Update   :q1_2, 2026-01-20, 10d
    Bias Audit                  :q1_3, 2026-02-01, 21d
    Security Penetration Test   :q1_4, 2026-02-15, 14d

    section Q2: Training
    Staff Privacy Training      :q2_1, 2026-04-01, 7d
    Incident Response Drill     :q2_2, 2026-04-15, 3d
    Consent Mechanism Review    :q2_3, 2026-05-01, 14d

    section Q3: Audit
    Third-Party Processor Audit :q3_1, 2026-07-01, 21d
    Data Retention Cleanup      :q3_2, 2026-07-15, 7d
    Access Control Review       :q3_3, 2026-08-01, 14d

    section Q4: Certification
    WCAG Accessibility Audit    :q4_1, 2026-10-01, 21d
    EU AI Act Compliance Check  :q4_2, 2026-11-01, 14d
    Annual Report Preparation   :q4_3, 2026-12-01, 14d
```

### 19.21 Compliance Checklist Summary

```mermaid
graph TB
    subgraph GDPR["GDPR Compliance"]
        G1["✓ Legal basis documented"]
        G2["✓ Privacy policy published"]
        G3["✓ Consent management"]
        G4["✓ Data subject rights (Art. 15-22)"]
        G5["✓ DPIA completed"]
        G6["✓ Breach notification process"]
        G7["✓ Data retention policy"]
        G8["✓ Third-party DPAs signed"]
    end

    subgraph COPPA["COPPA Compliance"]
        C1["✓ Age verification"]
        C2["✓ Parental consent flow"]
        C3["✓ Parent dashboard"]
        C4["✓ Data minimization for minors"]
        C5["✓ No behavioral advertising"]
    end

    subgraph AI_Act["EU AI Act Compliance"]
        A1["✓ Risk classification (High-risk)"]
        A2["✓ Technical documentation"]
        A3["✓ Risk management system"]
        A4["✓ Data governance"]
        A5["✓ Transparency obligations"]
        A6["✓ Human oversight mechanisms"]
        A7["✓ Accuracy and robustness"]
    end

    subgraph WCAG["WCAG 2.1 AA"]
        W1["✓ Perceivable"]
        W2["✓ Operable"]
        W3["✓ Understandable"]
        W4["✓ Robust"]
    end

    subgraph Italian_Law["Italian L.132/2025"]
        I1["✓ AI transparency page"]
        I2["✓ Age-appropriate content"]
        I3["✓ Educational context compliance"]
    end
```

---

## 20. Observability

### 20.1 Monitoring Stack

```mermaid
graph TB
    subgraph Metrics_Collection["Metrics Collection"]
        App[Next.js App]
        Health["/api/health"]
        HealthDetailed["/api/health/detailed"]
        Metrics["/api/metrics"]
    end

    subgraph Push_to_Grafana["Push to Grafana"]
        CronPush["/api/cron/metrics-push (Every 5 min)"]
        PromPush[Prometheus Push Gateway]
    end

    subgraph Grafana_Cloud["Grafana Cloud"]
        Dashboard[Dashboard]
        Alerts[Alert Rules]
    end

    subgraph Error_Tracking["Error Tracking"]
        Sentry[Sentry]
        SourceMaps[Source Maps]
    end

    subgraph Service_Limits["Service Limits"]
        Vercel[Vercel Limits]
        Supabase[Supabase Limits]
        Azure["Azure OpenAI TPM/RPM"]
        Redis[Upstash Redis]
        Resend[Resend Email]
    end

    App --> Health
    App --> Metrics
    Health --> CronPush
    Metrics --> CronPush
    CronPush --> PromPush
    PromPush --> Dashboard
    Dashboard --> Alerts

    App --> Sentry
    SourceMaps --> Sentry

    Vercel --> Dashboard
    Supabase --> Dashboard
    Azure --> Dashboard
```

### 20.2 SLI/SLO Metrics (ADR 0058)

```mermaid
graph LR
    subgraph Session_Health["Session Health"]
        SuccessRate[Success Rate]
        DropOff[Drop-off Rate]
        StuckLoop[Stuck Loop Rate]
    end

    subgraph Safety_Metrics["Safety Metrics"]
        RefusalPrec[Refusal Precision]
        JailblockRate[Jailbreak Block Rate]
        Incidents[Incidents S0-S3]
    end

    subgraph Performance["Performance"]
        P95[HTTP Latency P95]
        ErrorRate[Error Rate by Route]
    end

    subgraph Cost["Cost"]
        SessionCost[Per-Session Cost]
        CostSpikes[Cost Spike Detection]
    end
```

---

## 21. External Integrations

### 21.1 Service Map

Azure services run in the FightTheStroke tenant per ADR 0183, not the retired
corporate resource. The cutover retains API keys; Vercel OIDC federation is a
future step, not an implemented authentication guarantee.

```mermaid
graph TB
    subgraph MirrorBuddy["MirrorBuddy"]
        App[Next.js Application]
    end

    subgraph AI_Services["AI Services"]
        AzureChat["Azure OpenAI (Chat Completions / stateless Responses)"]
        AzureRealtime["Azure Realtime API (Voice Sessions)"]
        AzureEmbed["Azure Embeddings (RAG Indexing)"]
        AzureTTS["Azure TTS (Text-to-Speech)"]
        ClaudeAPI["Claude (planned; not connected)"]
        Ollama["Ollama (Local Dev)"]
    end

    subgraph Data_Services["Data Services"]
        Supabase["Supabase (PostgreSQL + pgvector)"]
        Upstash["Upstash Redis (Rate Limiting + Cache)"]
    end

    subgraph Communication["Communication"]
        Resend["Resend (Email Notifications)"]
    end

    subgraph Infrastructure["Infrastructure"]
        Vercel["Vercel (Next.js Node.js runtime)"]
    end

    subgraph Observability["Observability"]
        Grafana["Grafana Cloud (Metrics Dashboard)"]
        Sentry["Sentry (Error Tracking)"]
    end

    App --> AzureChat
    App --> AzureRealtime
    App --> AzureEmbed
    App --> AzureTTS
    App -. planned .-> ClaudeAPI
    App --> Ollama

    App --> Supabase
    App --> Upstash

    App --> Resend

    App --> Vercel

    App --> Grafana
    App --> Sentry
```

### 21.2 CSP Allowed Domains

```mermaid
graph LR
    subgraph Connect_Src["connect-src"]
        Self[self]
        AzureOpenAI["*.openai.azure.com"]
        AzureRealtime["*.openai.azure.com (Realtime GA)"]
        Upstash["*.upstash.io"]
        Supabase["*.supabase.co"]
        Sentry["*.sentry.io"]
        Grafana["*.grafana.net"]
    end

    subgraph Script_Src["script-src"]
        SelfScript[self]
        Nonce[nonce-based]
    end
```

---

## 22. Component Structure

### 22.1 Component Organization

```mermaid
graph TB
    subgraph Src_Components["apps/web/src/components/"]
        subgraph Core["Core"]
            UI["ui/ (Buttons, Cards, Forms)"]
            Layout["layout/ (Navigation, Footer)"]
            Providers["providers/ (Context Providers)"]
        end

        subgraph Features["Features"]
            Chat["chat/ (Message List, Input)"]
            Conv["conversation/ (Character View, Sidebar)"]
            Voice["voice/ (Waveform, Controls)"]
            Tools["tools/ (Mindmap, Quiz, etc.)"]
        end

        subgraph Education["Education"]
            Edu["education/ (Quiz, Flashcards)"]
            LPath["learning-path/ (Progress, Topics)"]
            Gami["gamification/ (Achievements, Streak)"]
        end

        subgraph User["User"]
            Settings["settings/ (Profile, Preferences)"]
            Profile["profile/ (COPPA, Avatar)"]
            Tier["tier/ (Badge, Upgrade)"]
        end

        subgraph Admin["Admin"]
            AdminComp["admin/ (Dashboard, Users)"]
            Trial["trial/ (Trial UI, Limits)"]
        end

        subgraph A11y["A11y"]
            A11yComp["accessibility/ (Floating Button, Panel)"]
            Typing["typing/ (Loading States)"]
        end
    end
```

---

## 23. State Management

### 23.1 Zustand Stores

```mermaid
graph TB
    subgraph Conversation_State["Conversation State"]
        ConvStore["useConversationStore (Active conversation + messages)"]
        ChatStore["useChatStore (Chat session state)"]
        CharStore["useCharacterStore (Selected professor)"]
    end

    subgraph User_State["User State"]
        SettingsStore["useSettingsStore (User preferences)"]
        A11yStore["useAccessibilityStore (A11y settings)"]
        TierStore["useTierStore (Current tier)"]
    end

    subgraph Trial_State["Trial State"]
        TrialStore["useTrialStore (Trial session + limits)"]
    end

    subgraph Gamification_State["Gamification State"]
        GamiStore["useGamificationStore (Points, streaks)"]
    end

    subgraph Persistence["Persistence"]
        REST[REST APIs]
        Cookies[Cookies]
        Memory[Memory Only]
    end

    ConvStore --> REST
    ChatStore --> Memory
    CharStore --> REST
    SettingsStore --> REST
    A11yStore --> Cookies
    TierStore --> REST
    TrialStore --> REST
    GamiStore --> REST
```

### 23.2 No localStorage Policy (ADR 0015)

```mermaid
graph LR
    subgraph Allowed["Allowed"]
        Zustand[Zustand Stores]
        REST[REST APIs]
        Cookies[Essential Cookies]
        IndexedDB["IndexedDB (Binary files only)"]
    end

    subgraph Forbidden["Forbidden"]
        LocalStorage["localStorage (for user data)"]
    end

    Zustand --> REST
    Zustand --> Cookies
```

---

## 24. Deployment Flow

### 24.1 Vercel Deployment

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Git as GitHub
    participant Hook as Pre-push Hook
    participant CI as GitHub Actions
    participant Vercel as Vercel (fra1 EU)

    Dev->>Hook: git push
    Hook->>Hook: pre-push-vercel.sh
    Note over Hook: Lint, Typecheck, Build, etc.
    Hook-->>Dev: Pass/Fail

    Dev->>Git: Push to main
    Git->>CI: Trigger workflow

    par CI Checks
        CI->>CI: Build and Lint
        CI->>CI: Security Scan
        CI->>CI: Unit Tests
        CI->>CI: E2E Tests
    end

    CI->>CI: Deployment Gate (blocking)
    CI-->>Git: All green + gate passed
    CI->>Vercel: Deploy via CLI (auto-deploy disabled)
    Vercel->>Vercel: prisma generate
    Vercel->>Vercel: npm run build
    Vercel->>Vercel: seed admin
    Vercel-->>Git: Deploy complete
```

### 24.2 SSL Configuration (ADR 0063, 0067)

```mermaid
graph TB
    subgraph Certificate_Handling["Certificate Handling"]
        Cert[Supabase CA Cert]
        Pipe[Pipe-delimited format]
        EnvVar[SUPABASE_CA_CERT env]
    end

    subgraph Connection["Connection"]
        Prisma[Prisma Client]
        Pool[Connection Pool]
        SSL[SSL Config]
    end

    subgraph Never_Use["Never Use"]
        TLSReject["NODE_TLS_REJECT_UNAUTHORIZED=0"]
    end

    Cert --> Pipe
    Pipe --> EnvVar
    EnvVar --> SSL
    SSL --> Pool
    Pool --> Prisma

    TLSReject -.->|Forbidden| SSL
```

---

## 25. Gamification System

### 25.1 Points & Progression Flow

```mermaid
graph TB
    subgraph Triggers["Activity Triggers"]
        Chat["Chat Message"]
        Quiz["Quiz Completed"]
        Mind["Mindmap Created"]
        Flash["Flashcard Review"]
        Study["Study Time"]
    end

    subgraph Core["Gamification Engine"]
        Award["awardPoints<br/>userId, points, reason"]
        Streak["Streak Multiplier<br/>7+ days: 1.5x<br/>3-6 days: 1.25x<br/>1-2 days: 1.1x"]
        Level["Level Calc<br/>1000 pts per level<br/>Max 100 per season"]
        Tier["Tier Assignment<br/>Principiante to Leggenda"]
        Achieve["checkAchievements<br/>50+ unlockable"]
    end

    subgraph Persistence["Data Layer"]
        UG["UserGamification<br/>totalPoints, seasonPoints,<br/>mirrorBucks, level, tier"]
        DS["DailyStreak<br/>currentStreak, longestStreak,<br/>todayMinutes, goalMet"]
        PT["PointsTransaction<br/>Audit trail with multiplier"]
        UA["UserAchievement<br/>unlockedAt, progress"]
    end

    subgraph Seasons["Season System"]
        Aut["Autunno Sep-Nov"]
        Inv["Inverno Dec-Feb"]
        Pri["Primavera Mar-May"]
        Est["Estate Jun-Aug"]
    end

    Chat --> Award
    Quiz --> Award
    Mind --> Award
    Flash --> Award
    Study --> Award

    Award --> Streak
    Streak --> Level
    Level --> Tier
    Level --> Achieve

    Award --> UG
    Award --> PT
    Streak --> DS
    Achieve --> UA

    Seasons -.->|Reset seasonPoints| UG
```

### 25.2 Streak & Achievement System

```mermaid
stateDiagram-v2
    [*] --> NoStreak: First visit
    NoStreak --> Day1: Study activity
    Day1 --> Day2: Next day activity
    Day2 --> Day3: Next day activity
    Day3 --> Streak7: Continue daily
    Streak7 --> Streak30: Continue daily
    Streak30 --> Streak100: Continue daily

    Day1 --> NoStreak: Missed day
    Day2 --> NoStreak: Missed day
    Day3 --> NoStreak: Missed day
    Streak7 --> NoStreak: Missed day
    Streak30 --> NoStreak: Missed day

    state "Achievements Unlocked" as Ach {
        Day1: Multiplier 1.1x
        Day3: Studente Costante 100pts
        Streak7: Studente Dedicato 250pts
        Streak30: Inarrestabile 1000pts
        Streak100: Leggenda 5000pts
    }
```

---

## 26. Payment Flow (Stripe)

### 26.1 Subscription Lifecycle

```mermaid
graph TD
    subgraph User_Journey["User Journey"]
        Anon["Anonymous Visitor"]
        Trial["Trial Tier<br/>10 chats, no per-Maestro cap"]
        Base["Base Tier<br/>50 chats, no per-Maestro cap"]
        Pro["Pro Tier<br/>Configured limits, no per-Maestro cap"]
    end

    subgraph Checkout["Stripe Checkout"]
        CreateSession["POST /api/checkout<br/>createCheckoutSession"]
        StripeUI["Stripe Hosted Page<br/>Payment Collection"]
        WebhookComplete["Webhook:<br/>checkout.session.completed"]
    end

    subgraph Lifecycle["Subscription Management"]
        Portal["POST /api/billing/portal<br/>Stripe Customer Portal"]
        SubUpdate["Webhook:<br/>subscription.updated"]
        SubDelete["Webhook:<br/>subscription.deleted"]
    end

    subgraph Dunning["Payment Failure"]
        PayFail["Webhook:<br/>invoice.payment_failed"]
        Grace["PAUSED Status<br/>7-day grace period"]
        Downgrade["Cron: processGracePeriod<br/>Downgrade to Base"]
    end

    subgraph Data["Persistence"]
        UserSub["UserSubscription<br/>tierId, stripeCustomerId,<br/>status, expiresAt"]
        TierDef["TierDefinition<br/>code, stripePriceId,<br/>monthlyPriceEur"]
    end

    Anon -->|Register| Base
    Base -->|Click Upgrade| CreateSession
    CreateSession --> StripeUI
    StripeUI -->|Payment OK| WebhookComplete
    WebhookComplete -->|handleCheckoutCompleted| Pro

    Pro --> Portal
    Pro -->|Cancel| SubDelete
    SubDelete -->|handleSubscriptionDeleted| Base

    Pro -->|Payment fails| PayFail
    PayFail -->|handlePaymentFailed| Grace
    Grace -->|7 days expire| Downgrade
    Downgrade --> Base

    WebhookComplete --> UserSub
    SubUpdate --> UserSub
    UserSub --> TierDef
```

---

## 27. Scheduler & Notifications

### 27.1 Study Scheduling System

```mermaid
graph TB
    subgraph API["API Endpoints"]
        GetSched["GET /api/scheduler<br/>Schedule + sessions + prefs"]
        PostSched["POST /api/scheduler<br/>Create session or reminder"]
        CheckDue["POST /api/scheduler/check-due<br/>Trigger notifications"]
    end

    subgraph Models["Data Model"]
        SS["StudySchedule<br/>userId, preferences,<br/>quietHours"]
        Sess["ScheduledSession<br/>dayOfWeek, time,<br/>duration, maestroId,<br/>reminderOffset"]
        Remind["CustomReminder<br/>datetime, message,<br/>repeat pattern"]
    end

    subgraph CheckLogic["Check-Due Logic"]
        ChkFlash["Flashcard Due<br/>nextReview lte now<br/>threshold: 3+ cards"]
        ChkSession["Session Due<br/>dayOfWeek = today<br/>within reminderOffset"]
        ChkReminder["Reminder Due<br/>datetime within 5min"]
        ChkStreak["Streak at Risk<br/>No study today<br/>warningTime match"]
    end

    subgraph Notify["Notification System"]
        NotifDB["Notification<br/>type, priority,<br/>scheduledFor, sentAt"]
        Melissa["Melissa Voice Templates<br/>Friendly reminder messages"]
        Push["PushSubscription<br/>sendPushToUser"]
    end

    GetSched --> SS
    GetSched --> Sess
    PostSched --> Sess
    PostSched --> Remind

    CheckDue --> ChkFlash
    CheckDue --> ChkSession
    CheckDue --> ChkReminder
    CheckDue --> ChkStreak

    ChkFlash --> NotifDB
    ChkSession --> NotifDB
    ChkReminder --> NotifDB
    ChkStreak --> NotifDB

    NotifDB --> Melissa
    NotifDB --> Push

    SS -->|preferences| Sess
    Sess -->|reminderOffset| ChkSession
    Remind -->|datetime| ChkReminder
```

---

## 28. ADR Index

### 28.1 Architecture Decision Records

```mermaid
graph TB
    subgraph Data_Storage["Data and Storage"]
        ADR0001[0001 Materials Storage]
        ADR0015[0015 Database-First]
        ADR0028[0028 PostgreSQL + pgvector]
        ADR0033[0033 RAG Semantic Search]
    end

    subgraph AI_Characters["AI and Characters"]
        ADR0003[0003 Support Triangle]
        ADR0031[0031 Embedded Knowledge]
        ADR0064["0064 Formal/Informal"]
        ADR0073[0073 Per-Feature Models]
    end

    subgraph Voice_Realtime["Voice and Realtime"]
        ADR0005[0005 SSE Architecture]
        ADR0034[0034 Chat Streaming]
        ADR0038[0038 WebRTC Migration]
        ADR0069[0069 Adaptive VAD]
    end

    subgraph Security_Safety["Security and Safety"]
        ADR0004[0004 Safety Guardrails]
        ADR0060[0060 Security Hardening]
        ADR0072[0072 Secrets Scan]
        ADR0075[0075 Cookie Standards]
        ADR0077[0077 Security Hardening Plan17]
        ADR0078[0078 Vercel Runtime Constraints]
        ADR0080[0080 Security Audit Hardening]
    end

    subgraph Business_Logic["Business Logic"]
        ADR0056[0056 Trial Mode]
        ADR0057[0057 Invite System]
        ADR0071[0071 Tier Subscription]
    end

    subgraph Infrastructure_ADRs["Infrastructure"]
        ADR0047[0047 Grafana Cloud]
        ADR0063[0063 Supabase SSL]
        ADR0067[0067 DB Performance]
        ADR0070[0070 Sentry]
        ADR0076[0076 Centralized Logging]
    end

    subgraph Compliance_ADRs["Compliance"]
        ADR0008[0008 Parent Dashboard GDPR]
        ADR0059[0059 E2E Test Setup]
        ADR0062[0062 AI Compliance]
        ADR0079[0079 Web Vitals and Legal Docs]
        ADR0081[0081 Test Data Isolation]
    end
```

---

### 28.2 Decision Relationships Added Since the February Snapshot

These references explain changes to the pictured boundaries, not implementation
certification. Proposed, deferred, and historical decisions are identified
explicitly. A/B testing and community contributions use ADR 0180 and ADR 0181;
the earlier crisis and waitlist decisions retain ADR 0157 and ADR 0158.

| Decision                                                                          | Affected diagram | Relationship and limits                                                                                                                                                                              |
| --------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ADR 0137](docs/adr/0137-schema-drift-detection.md)                               | 3, 14            | Schema-to-migration drift detection is database-free; it does not prove a live database was migrated.                                                                                                |
| [ADR 0138](docs/adr/0138-vercel-env-sync.md)                                      | 15, 24           | Configuration metadata checks and injected-value checks are separate boundaries; a check is not a secret synchronization operation.                                                                  |
| [ADR 0139](docs/adr/0139-tool-naming-normalization.md)                            | 9                | Character tool aliases normalize into canonical tool types before execution.                                                                                                                         |
| [ADR 0140](docs/adr/0140-compliance-audit-remediation.md)                         | 19               | Historical disclosure/audit remediation; its old Claude and Maestro-limit statements are not current provider or tier evidence.                                                                      |
| [ADR 0141](docs/adr/0141-admin-dashboard-overhaul-v3.md)                          | 17, 20           | Admin services distinguish unconfigured metrics from real observations and audit mutations with the actual actor.                                                                                    |
| [ADR 0142](docs/adr/0142-azure-service-principal-monitoring.md)                   | 20               | August decision explicitly rejects provisioning a monitoring service principal; local operator-authenticated cost reporting remains distinct.                                                        |
| [ADR 0143](docs/adr/0143-sso-oidc-security-hardening.md)                          | 4                | Signed OIDC token verification, nonce checks, and database-owned roles refine the SSO boundary.                                                                                                      |
| [ADR 0144](docs/adr/0144-disaster-recovery-backup-strategy.md)                    | 3, 24            | Recovery relies on provider backups and a restore runbook; recovery targets are not evidence of a completed restore drill.                                                                           |
| [ADR 0145](docs/adr/0145-migration-best-practices.md)                             | 3, 15            | Migration naming, small schema changes, and separate data migrations constrain database rollout.                                                                                                     |
| [ADR 0146](docs/adr/0146-architecture-map-drift-check.md)                         | 2, 22            | The six-layer import model and drift checks complement this visual reference.                                                                                                                        |
| [ADR 0147](docs/adr/0147-email-communications-system.md)                          | 3, 21, 27        | Templates, campaigns, recipient preferences, and Resend webhooks form the email lifecycle.                                                                                                           |
| [ADR 0148](docs/adr/0148-stripe-admin-panel.md)                                   | 17, 26           | Admin payment operations are audited; a payments kill switch is separate from subscription state.                                                                                                    |
| [ADR 0149](docs/adr/0149-static-vs-dynamic-system-prompts.md)                     | 5, 8             | Maestri/coaches use static character identity; buddy prompts incorporate student context. ADR 0162 refines knowledge injection.                                                                      |
| [ADR 0150](docs/adr/0150-production-smoke-testing.md)                             | 14, 24           | Production smoke checks must avoid learning-data mutations; source identity and local test success alone are insufficient.                                                                           |
| [ADR 0151](docs/adr/0151-anonymous-user-guard.md)                                 | 4, 12, 23        | Anonymous production requests do not auto-create users; trial visitor sessions remain separate.                                                                                                      |
| [ADR 0152](docs/adr/0152-voice-ga-migration.md)                                   | 7, 29            | GA session payloads and response parsing replace preview shapes on the selected protocol path.                                                                                                       |
| [ADR 0153](docs/adr/0153-redis-centralized-env-resolution.md)                     | 1.1              | Central resolution handles Upstash and Vercel KV aliases rather than each consumer resolving credentials independently.                                                                              |
| [ADR 0155](docs/adr/0155-model-comparison-benchmarks.md)                          | 5, 18, 20        | Model/profile benchmark orchestration measures outcomes; synthetic profiles do not substitute for accessibility acceptance.                                                                          |
| [ADR 0156](docs/adr/0156-safety-benchmark-gap-remediation.md)                     | 19.1             | Crisis and bias-pattern remediation spans five locales and feeds deterministic safety regression checks.                                                                                             |
| [ADR 0180: experiments](docs/adr/0180-ab-testing-framework.md)                    | 3, 20            | Deterministic bucketing maps user/visitor identities to stored experiment configurations.                                                                                                            |
| [ADR 0157: crisis](docs/adr/0157-crisis-response-protocol.md)                     | 19.1, 19.11      | Detection must lead to blocking/response, logging, and notification, not just classification. Distinct decision from experiments.                                                                    |
| [ADR 0158: waitlist](docs/adr/0158-coming-soon-waitlist.md)                       | 13, 17           | Historical coming-soon design: [the unused overlay flag was removed](docs/ops/FLAGS.md); the waitlist lifecycle is separate.                                                                         |
| [ADR 0181: community](docs/adr/0181-community-contribution-engine.md)             | 19, 25           | Contributions pass moderation and human review before rewards; this is not the waitlist lifecycle.                                                                                                   |
| [ADR 0159](docs/adr/0159-gpt-realtime-audio-15-migration.md)                      | 7, 21            | Realtime/audio 1.5 was a flag-controlled migration, not a permanent default encoded by this document.                                                                                                |
| [ADR 0160](docs/adr/0160-workflow-gap-remediation.md)                             | 14, 19, 25       | End-to-end checks connect experiments, benchmarks, community, and crisis handling instead of treating isolated modules as delivered features.                                                        |
| [ADR 0161](docs/adr/0161-login-csrf-bypass-threat-model.md)                       | 4                | Records the login-specific CSRF exception and threat model; it does not relax authenticated mutation protection.                                                                                     |
| [ADR 0162](docs/adr/0162-prompt-optimization-architecture.md)                     | 5, 10            | A compact identity knowledge base, dynamic didactic retrieval, and conditional accessibility context replace indiscriminate prompt expansion.                                                        |
| [ADR 0163](docs/adr/0163-nightmaintenance-release-incident-hygiene.md)            | 14, 24           | Release progression includes post-production checks and incident hygiene, not just a successful build.                                                                                               |
| [ADR 0164](docs/adr/0164-monorepo-migration-pnpm-turborepo.md)                    | 1.3, 2, 22       | Application files moved to `apps/web`; shared libraries and root orchestration have separate responsibilities. Migration plans are not proof every planned optimization shipped.                     |
| [ADR 0165](docs/adr/0165-azure-voice-2026-05-rollout.md)                          | 7                | May voice models have independent rollout controls; provisioning alone does not establish active session selection.                                                                                  |
| [ADR 0166](docs/adr/0166-parental-gate-dec01.md)                                  | 19.9             | **Proposed / human decision pending:** adult-area confirmation strength must not be diagrammed as verified parental consent.                                                                         |
| [ADR 0167](docs/adr/0167-buddy-avatar-phase2.md)                                  | 8                | **Proposed / human decision pending:** narrator identity unification is not an implemented buddy identity decision.                                                                                  |
| [ADR 0168](docs/adr/0168-maestrilimit-deprecation-dec06.md)                       | 11, 12, 26       | The per-Maestro cap was removed, not enforced. The August catalogue UI does not reinstate it.                                                                                                        |
| [ADR 0169](docs/adr/0169-azure-voice-2026-07-realtime-21-cedar.md)                | 7                | Realtime 2.1 takes precedence when configured/enabled; fallback and voice compatibility remain part of session selection.                                                                            |
| [ADR 0170](docs/adr/0170-reachy-mini-robot-embodiment.md)                         | 1.3, 21          | A separately deployed Python robot pairs through device APIs and reuses character/profile services.                                                                                                  |
| [ADR 0171](docs/adr/0171-guided-meditation-imposed-silence.md)                    | 7, 21            | Robot meditation owns timing and suppresses competing speech triggers; silence is not merely requested in a prompt.                                                                                  |
| [ADR 0172](docs/adr/0172-voice-cost-attribution.md)                               | 7, 20            | Per-user cost derives from Azure response usage and server-owned session identity, not wall-clock minutes.                                                                                           |
| [ADR 0173](docs/adr/0173-mirrorbuddy-stays-on-azure-api-keys.md)                  | 21, 24           | API-key authentication remains the cutover design; ADR 0183 supersedes the old corporate-tenant restriction, but keyless federation is still not assumed.                                            |
| [ADR 0174](docs/adr/0174-robot-self-managing-credentials-and-updates.md)          | 1.3, 21          | Paired devices retrieve runtime credentials and check updates; this is distinct from the browser ephemeral-token flow.                                                                               |
| [ADR 0175](docs/adr/0175-staging-database-isolation-and-admin-credential-sync.md) | 3, 24            | Staging data isolation and post-release admin credential synchronization are separate operational responsibilities; the production build path must use production-bound evidence.                    |
| [ADR 0176](docs/adr/0176-notification-recipients-come-from-the-database.md)       | 19.11, 27        | Internal alerts resolve enabled, non-test administrators from the database with an explicit configured fallback.                                                                                     |
| [ADR 0177](docs/adr/0177-browser-error-monitoring-is-decided-by-the-bundle.md)    | 20               | Browser monitoring follows bundle configuration and a localhost exclusion, not a server-only deployment variable.                                                                                    |
| [ADR 0178](docs/adr/0178-ai-act-risk-classification.md)                           | 19.10            | **Legal confirmation pending:** high-risk treatment is an interim precautionary posture, not a final legal classification.                                                                           |
| [ADR 0179](docs/adr/0179-ai-content-marking-defer.md)                             | 19.10, 19.12     | **Deferred:** visible AI disclosure is distinct from machine-readable marking, whose approach remains a legal/product decision.                                                                      |
| [ADR 0182](docs/adr/0182-gpt61-sol-single-model.md)                               | 6, 9, 11.3       | All enabled text/tool features share GPT-6.1 Sol across tiers; voice remains independent. Tool-bearing requests use stateless Responses while tool-free streaming retains Chat Completions.          |
| [ADR 0183](docs/adr/0183-ai-moves-to-fightthestroke-tenant.md)                    | 21.1, 24         | Azure AI moved to the FightTheStroke tenant. API keys remain the cutover authentication; future OIDC federation must be proved separately, and the old corporate tenant is not a runtime dependency. |

## 29. Voice GA + Unified Conversation (W7)

ADR 0152 introduced the GA payload behind a protocol flag; ADR 0159, ADR 0165,
and ADR 0169 describe subsequent model rollouts. The diagram shows the GA path,
not a claim that every rollout flag is active in production.

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Voice UI (WebRTC)
    participant API as /api/realtime/*
    participant FF as Feature Flags
    participant AZ as Azure Realtime GA
    participant SAFE as Transcript Safety
    participant CONV as Unified Conversation Store

    U->>UI: Start voice session
    UI->>FF: check voice_ga_protocol + voice_calling_overlay
    FF-->>UI: enabled
    UI->>API: request ephemeral token
    API->>AZ: GA token exchange (selected protocol)
    AZ-->>UI: session credentials
    UI->>AZ: WebRTC audio stream
    AZ-->>SAFE: transcript events
    SAFE-->>CONV: sanitized conversation items
    CONV-->>UI: unified chat+voice state
```

```mermaid
graph LR
    subgraph InputChannels["Input Channels"]
      TXT["Text Chat"]
      VOC["Voice Realtime"]
    end

    subgraph UnifiedCore["Unified Conversation Core"]
      SHELL["ConversationShell"]
      STORE["Conversation Store (single source)"]
      HANDOFF["Handoff Manager"]
      CONSENT["Unified Consent Model"]
    end

    TXT --> SHELL
    VOC --> SHELL
    SHELL --> STORE
    SHELL --> HANDOFF
    STORE --> CONSENT
```

### 29.1 Historical ADR Index: Foundational Decisions

```mermaid
graph TB
    subgraph New_ADRs["Recently Added"]
        ADR0002["0002 MarkMap for Mindmaps"]
        ADR0006["0006 Telemetry System"]
        ADR0007["0007 Notification Persistence"]
        ADR0010["0010 Separate Conversations"]
        ADR0011["0011 Voice Commands Mindmap"]
        ADR0012["0012 Unified Maestri Voice"]
        ADR0013["0013 Platform Support via Coach"]
        ADR0014["0014 PWA Push Notifications"]
        ADR0016["0016 Component Modularization"]
        ADR0017["0017 Voice Commands Summary"]
        ADR0018["0018 Audio Coordination"]
        ADR0019["0019 Session Summaries Unified"]
        ADR0020["0020 Mindmap Data Structure"]
        ADR0021["0021 Conversational Memory"]
        ADR0022["0022 Knowledge Hub"]
        ADR0023[0023 Apache 2.0 License]
        ADR0024["0024 Demo HTML Builder"]
        ADR0026["0026 Maestro-Agent Comm"]
        ADR0027["0027 Bilingual Voice"]
        ADR0029["0029 Claude Code Optimization"]
        ADR0030[0030 E2E Test Optimization]
        ADR0032["0032 E2E Conversation Tests"]
        ADR0035["0035 Voice Session Context"]
        ADR0036["0036 Per-Character Conversation"]
        ADR0039["0039 Deferred Production Items"]
        ADR0040[0040 Google Drive Integration]
        ADR0041["0041 Adaptive Difficulty"]
        ADR0042["0042 Vocal Prosody Detection"]
        ADR0043["0043 Brave Search API"]
        ADR0044["0044 Performance Optimizations"]
        ADR0045["0045 Domain Boundaries"]
        ADR0046["0046 Production Hardening"]
        ADR0049["0049 Enterprise Reliability"]
        ADR0050[0050 Voice Cost Guards]
        ADR0051[0051 CLAUDE.md Optimization]
        ADR0052["0052 Vercel Deployment Config"]
        ADR0053[0053 Supabase Migration]
        ADR0054[0054 Upstash Redis for Distrib]
        ADR0061[0061 Admin Section Redesign]
        ADR0065["0065 Service Limits Monitoring"]
        ADR0066["0066 Multi-Language i18n"]
        ADR0068["0068 Conversion Funnel"]
        ADR0074["0074 Contact Form Security"]
        ADR0082["0082 i18n Namespace Structure"]
        ADR0083["0083 i18n Context Architecture"]
        ADR0090[0090 Total Memory System]
        ADR0091["0091 SSE Push Architecture"]
        ADR0092["0092 Hreflang SEO Tags"]
        ADR0093["0093 Redirect Metadata"]
        ADR0094["0094 Language Preference Sync"]
        ADR0095["0095 Localized Open Graph"]
        ADR0096["0096 i18n Implementation"]
        ADR0097["0097 Tier-Specific Memory"]
        ADR0098["0098 Trial Security"]
    end
```

### 29.2 Historical ADR Index: Compliance and Translation

```mermaid
graph TB
    subgraph New_ADRs["Recently Added"]
        ADR0099["0099 Vercel Deployment Checks"]
        ADR0100["0100 Multi-Country Compliance"]
        ADR0101["0101 i18n Translation Keys"]
    end
```

### 29.3 Historical ADR Index: Application Hardening

```mermaid
graph TB
    subgraph New_ADRs["Recently Added"]
        ADR0102["0102 Incremental E2E"]
        ADR0103["0103 E2E Test Stability"]
        ADR0104["0104 i18n Namespace Wrapper Key"]
        ADR0105["0105 Prisma Race Condition"]
        ADR0106[0106 Admin Panel Redesign]
        ADR0107["0107 Composable API Handler"]
        ADR0113["0113 API Handler Patterns"]
        ADR0114[0114 Query Raw Elimination]
        ADR0115["0115 Amodei Safety"]
        ADR0116["0116 AI-Ready Documentation"]
        ADR0117["0117 Technical Debt Cleanup"]
        ADR0118["0118 Webcam Fullscreen"]
        ADR0119[0119 Stripe Payment Integratio]
    end
```

### 29.4 Historical ADR Index: Platform Expansion

```mermaid
graph TB
    subgraph Latest_ADRs["Latest ADRs"]
        ADR0120[0120 UI Layout Standardization]
        ADR0121[0121 Admin Console Data Integrity]
        ADR0122[0122 Realtime Video Vision]
        ADR0123[0123 Consortium Grant Readiness]
        ADR0124[0124 k6 Load Testing Framework]
        ADR0125[0125 Research Benchmarking Lab]
        ADR0126[0126 Unified Camera Architecture]
        ADR0127[0127 Security Encryption Hardening]
        ADR0128[0128 Capacitor Mobile Architecture]
        ADR0129[0129 Enterprise SSO Architecture]
        ADR0130[0130 Multi-Provider AI Router]
        ADR0131[0131 SOC 2 Type II Readiness]
        ADR0132[0132 Self-Service Password Reset]
        ADR0133[0133 PWA Offline Strategy]
        ADR0134[0134 Gamification UI]
        ADR0135[0135 iOS Release Pipeline]
        ADR0136[0136 Compliance Absolute Charter]
    end
```

## Quick Reference

| Category   | Key Files                                                                | ADRs                   |
| ---------- | ------------------------------------------------------------------------ | ---------------------- |
| Database   | `apps/web/prisma/schema/*.prisma`, `packages/db/`                        | 0015, 0028, 0033       |
| Auth       | `apps/web/src/lib/auth/`                                                 | 0055, 0075, 0077, 0080 |
| Chat       | `apps/web/src/lib/ai/`, `apps/web/src/app/api/chat/`                     | 0034                   |
| Voice      | `apps/web/src/app/api/realtime/`, `apps/web/src/lib/voice/`              | 0038, 0069, 0078       |
| Professors | `apps/web/src/data/maestri/`, `packages/maestri/`                        | 0031, 0064             |
| Tools      | `apps/web/src/lib/tools/`, `apps/web/src/lib/voice/voice-tool-commands/` | 0009, 0037             |
| Tiers      | `apps/web/src/lib/tier/`, `packages/tier/`                               | 0071, 0073, 0168       |
| Trial      | `apps/web/src/lib/trial/`                                                | 0056, 0057             |
| Safety     | `apps/web/src/lib/safety/`, `packages/safety/`                           | 0004, 0062             |
| A11y       | `apps/web/src/lib/accessibility/`, `packages/accessibility/`             | 0060                   |
| CI/CD      | `.github/workflows/ci.yml`                                               | -                      |
| Hooks      | `.husky/pre-commit`, `scripts/pre-push-vercel.sh`                        | 0072                   |
| Vercel     | `apps/web/src/lib/ssl-config.ts`, `apps/web/vercel.json`                 | 0063, 0067, 0078       |
| Compliance | `docs/compliance/`                                                       | 0079, 0081             |

---

_Version: 0.45.10_
_Technical layout reviewed: 14 September 2026_
_Generated from codebase analysis and ADR documentation_
_Release owner updates both version markers after review; validation is read-only._
