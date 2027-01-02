# MirrorBuddy Production Deployment Guide

Step-by-step guide for deploying MirrorBuddy to production on Vercel with Azure OpenAI, Supabase, Upstash, and Resend.

> Last updated: 14 Febbraio 2026, 12:00 CET

See [ADR-0052](docs/adr/0052-vercel-deployment-configuration.md) for architecture decisions.

---

## Prerequisites

Create accounts and have credentials ready:

- **Vercel** - hosting (free tier OK for preview)
- **Supabase** - PostgreSQL database with pgvector
- **Upstash** - Redis for rate limiting
- **Resend** - transactional email (free tier: 100/day)
- **Azure OpenAI** - chat, embeddings, realtime voice (paid)
- **Azure Cost Management** (optional) - cost tracking
- **Grafana Cloud** (optional) - metrics observability
- **Sentry** (optional) - error tracking and performance monitoring

---

## Step 1: Supabase Database

1. **Create Project**
   - Visit [supabase.com](https://supabase.com) → New Project
   - Region: EU or closest to your users
   - Database password: save securely

2. **Get Connection Strings**
   - Project Settings → Database → Connection Strings
   - Copy both:
     - `DATABASE_URL` (pooler, port 6543, with `pgbouncer=true`)
     - `DIRECT_URL` (direct, port 5432, for migrations)
   - These will be set in Vercel

3. **SSL Configuration (Required for Production)** - See [ADR 0063](docs/adr/0063-supabase-ssl-certificate-requirements.md)
   - Settings → Database → SSL Configuration
   - Download CA certificate (PEM format)
   - Save for Vercel environment as `SUPABASE_CA_CERT`
   - **IMPORTANT**: Production will fail-fast if this is missing

4. **Enable pgvector**

   ```sql
   -- Run in Supabase SQL Editor
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

5. **Get Auth Keys**
   - Settings → API → Copy `anon` key and `service_role` key
   - Save for later

---

## Step 2: Upstash Redis

1. **Create Database**
   - Visit [upstash.com](https://upstash.com) → Redis → Create Database
   - Region: same as Supabase if possible
   - Eviction policy: `noeviction`

2. **Get REST Credentials**
   - Copy REST URL and REST Token
   - Save as `KV_REST_API_URL` and `KV_REST_API_TOKEN`

---

## Step 3: Resend Email

1. **Create Account**
   - Visit [resend.com](https://resend.com) → Sign up
   - Free: 100 emails/day (sufficient for MVP)

2. **Generate API Key**
   - Dashboard → API Keys → Create new
   - Save as `RESEND_API_KEY`

3. **Verify Domain** (optional, for custom sender)
   - Settings → Domains → Add Domain
   - Follow DNS verification steps

---

## Step 4: Azure OpenAI

1. **Create Resource**
   - [Azure Portal](https://portal.azure.com) → Create Resource → Azure OpenAI
   - Region: same as Supabase if available
   - Tier: Standard (S0)

2. **Deploy Models**

   ```bash
    # Chat models
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-5-nano --model-name gpt-5-nano --model-version 2025-08-07 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10

    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-5-edu-mini --model-name gpt-5-mini --model-version 2025-08-07 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10

    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-5.2-chat --model-name gpt-5.2-chat --model-version 2025-12-11 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10

    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-5.2-edu --model-name gpt-5.2-chat --model-version 2025-12-11 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10

    # Voice (realtime WebRTC)
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-realtime --model-name gpt-realtime --model-version 2025-08-28 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 1

    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-realtime-mini --model-name gpt-realtime-mini --model-version 2025-12-15 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 1

    # Voice v1.5 (recommended — behind voice_realtime_15 feature flag)
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-realtime-15 --model-name gpt-realtime-1.5 --model-version 2026-02-23 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 1

    # TTS v1.5 (behind tts_audio_15 feature flag)
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name gpt-audio-15 --model-name gpt-audio-1.5 --model-version 2026-02-23 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 1

    # Embedding (RAG)
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name text-embedding-3-small --model-name text-embedding-3-small --model-version 1 \
      --model-format OpenAI --sku-name GlobalStandard --sku-capacity 120

    # TTS legacy (accessibility fallback)
    az cognitiveservices account deployment create \
      --name {resource-name} --resource-group {rg-name} \
      --deployment-name tts-hd-deployment --model-name tts-hd --model-version 001 \
      --model-format OpenAI --sku-name Standard --sku-capacity 1
   ```

3. **Get Credentials**
   - Resource → Keys and Endpoint
   - Copy `Key 1` and `Endpoint`
   - Save as `AZURE_OPENAI_API_KEY` and `AZURE_OPENAI_ENDPOINT`

4. **Deployment Names**
   - Set environment variables:
     - `AZURE_OPENAI_CHAT_DEPLOYMENT=mb-gpt-61-sol` (primary chat model: gpt-6.1-sol, EU data zone, GA)
     - `AZURE_OPENAI_GPT5_NANO_DEPLOYMENT=gpt-5-nano`
     - `AZURE_OPENAI_GPT5_MINI_DEPLOYMENT=gpt-5-edu-mini`
     - `AZURE_OPENAI_GPT56_SOL_DEPLOYMENT=gpt-5.6-sol`
     - `AZURE_OPENAI_GPT61_SOL_DEPLOYMENT=mb-gpt-61-sol` _(gpt-6.1-sol, every tier and feature)_
     - `AZURE_OPENAI_REALTIME_DEPLOYMENT=gpt-realtime`
     - `AZURE_OPENAI_REALTIME_DEPLOYMENT_MINI=gpt-realtime-mini`
     - `AZURE_OPENAI_REALTIME_DEPLOYMENT_V15=gpt-realtime-15` _(voice v1.5, behind feature flag)_
     - `AZURE_OPENAI_AUDIO_DEPLOYMENT=gpt-audio-15` _(TTS v1.5, behind feature flag)_
     - `AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-small`
     - `AZURE_OPENAI_TTS_DEPLOYMENT=tts-hd-deployment` _(optional fallback; Azure retires tts-hd on 2027-01-20)_

---

## Step 5: Vercel Deployment

1. **Connect Repository**
   - [vercel.com](https://vercel.com) → New Project
   - Import GitHub repository
   - Project name: `mirrorbuddy`
   - Framework: Next.js
   - Node version: 24.x (auto-detected)

2. **Add Environment Variables**

   Use Vercel CLI or Dashboard → Settings → Environment Variables:

   ```bash
   # Database
   vercel env add DATABASE_URL production --sensitive <<< "postgres://..."
   vercel env add DIRECT_URL production --sensitive <<< "postgres://..."
   vercel env add SUPABASE_CA_CERT production --sensitive <<< "-----BEGIN CERTIFICATE-----..."

   # Supabase
   vercel env add NEXT_PUBLIC_SUPABASE_URL production <<< "https://..."
   vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production --sensitive <<< "eyJ..."
   vercel env add SUPABASE_SERVICE_ROLE_KEY production --sensitive <<< "eyJ..."

   # Azure OpenAI
   vercel env add AZURE_OPENAI_ENDPOINT production --sensitive <<< "https://..."
   vercel env add AZURE_OPENAI_API_KEY production --sensitive <<< "your-api-key"
    vercel env add AZURE_OPENAI_CHAT_DEPLOYMENT production <<< "gpt-5-mini"
    vercel env add AZURE_OPENAI_GPT4O_DEPLOYMENT production <<< "gpt-5-mini"
    vercel env add AZURE_OPENAI_REALTIME_DEPLOYMENT production <<< "gpt-realtime"
    vercel env add AZURE_OPENAI_REALTIME_DEPLOYMENT_MINI production <<< "gpt-realtime-mini"
    vercel env add AZURE_OPENAI_REALTIME_DEPLOYMENT_V15 production <<< "gpt-realtime-15"
    vercel env add AZURE_OPENAI_AUDIO_DEPLOYMENT production <<< "gpt-audio-15"
    vercel env add AZURE_OPENAI_EMBEDDING_DEPLOYMENT production <<< "text-embedding-3-small"

   # Upstash
   vercel env add KV_REST_API_URL production --sensitive <<< "https://..."
   vercel env add KV_REST_API_TOKEN production --sensitive <<< "..."

   # Resend
   vercel env add RESEND_API_KEY production --sensitive <<< "re_..."

   # Sentry (optional - error tracking)
   vercel env add SENTRY_DSN production --sensitive <<< "https://...@sentry.io/..."
   vercel env add SENTRY_AUTH_TOKEN production --sensitive <<< "sntrys_..."
   vercel env add SENTRY_ORG production <<< "your-org"
   vercel env add SENTRY_PROJECT production <<< "mirrorbuddy"

   # Security
   vercel env add SESSION_SECRET production --sensitive <<< "$(openssl rand -hex 32)"
   vercel env add CRON_SECRET production --sensitive <<< "$(openssl rand -hex 32)"
   vercel env add TOKEN_ENCRYPTION_KEY production --sensitive <<< "$(openssl rand -hex 32)"
   ```

   > **Breaking Change (v0.8.0)**: `TOKEN_ENCRYPTION_KEY` is required for OAuth token encryption (AES-256-GCM). See [ADR 0080](docs/adr/0080-security-audit-hardening.md).

3. **Deploy**
   ```bash
   vercel --prod
   ```

---

## Step 6: Post-Deploy Verification

1. **Health Check**

   ```bash
   curl https://mirrorbuddy.vercel.app/api/health
   # Expected: {"status":"ok","timestamp":"..."}
   ```

2. **Database Migrations**

   ```bash
   # Vercel console or via Supabase
   npx prisma migrate deploy
   ```

3. **Test Chat**
   - Visit https://mirrorbuddy.vercel.app
   - Settings → AI Provider → Diagnostics
   - Test Connection (should pass)

4. **Test Voice** (if configured)
   - Click microphone icon
   - Speak, verify response

5. **Check Logs**

   ```bash
   vercel logs --tail
   ```

6. **Verify Sentry** (if configured)
   - Visit [sentry.io](https://sentry.io) → Projects → mirrorbuddy
   - Generate test error: trigger a client-side error
   - Check Issues tab for new events

---

## Troubleshooting

**SSL Certificate Error**: Ensure `SUPABASE_CA_CERT` is set (multiline format in Vercel)

**Voice Not Working**: Verify `AZURE_OPENAI_REALTIME_DEPLOYMENT` exists and is in your region

**Email Not Sending**: Check `RESEND_API_KEY`, verify domain if using custom sender

**Rate Limiting Issues**: Verify `KV_REST_API_URL` and token are correct

**Database Connection Timeout**: Check Supabase firewall, ensure pgbouncer connection pooling enabled

**Sentry Not Receiving Events**: Verify `SENTRY_DSN` is correct, check browser console for Sentry init errors

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for detailed diagnostic steps.

---

## Staging Pipeline

MirrorBuddy uses a staging-first deployment model. Code pushed to `main` deploys to **staging** (Vercel preview), not directly to production.

### Flow

1. **Push to main** → CI runs all 18 gate checks → deploys to staging (auto-generated Vercel preview URL)
2. **GitHub issue created** automatically with label `staging-pending-promotion` containing the staging URL
3. **Test on staging** — full app with same database, AI, and services as production
4. **Promote to production** → Actions → "Promote to Production" → Run workflow → `vercel promote` (zero rebuild)
5. **Issue auto-closed** after successful promotion

### Prerequisites

- All env vars must be configured for **both** Production and Preview environments in [Vercel Dashboard](https://vercel.com/fightthestroke/mirrorbuddy/settings/environment-variables)
- Vercel Authentication must be **disabled** for Preview deployments in [Deployment Protection settings](https://vercel.com/fightthestroke/mirrorbuddy/settings/deployment-protection)

### Adding New Env Vars

When adding a new environment variable, always add it to **both** Production and Preview in Vercel Dashboard. Otherwise staging will break.

---

**See also:** [SETUP.md](SETUP.md) | [ADR-0052](docs/adr/0052-vercel-deployment-configuration.md)
