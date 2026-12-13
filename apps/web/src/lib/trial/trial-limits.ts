/**
 * Trial limits (DEPRECATED - for backward compatibility only)
 *
 * NOTE: These are static fallback values. The actual limits are fetched from TierService.
 * Use getTierLimitsForTrial() instead for runtime limit checking.
 *
 * Previously included MAESTRI_COUNT limit (3 maestri).
 * Removed because it didn't work well - users should be able to talk to any maestro.
 * Time-based limits (voice, chat, tools) are more effective.
 */
export const TRIAL_LIMITS = {
  CHAT: 10, // 10 text chat messages
  VOICE_SECONDS: 300, // 5 minutes = 300 seconds total
  TOOLS: 10, // 10 tool uses (mindmap, summary, etc.)
  DOCS: 1, // 1 document upload
} as const;
