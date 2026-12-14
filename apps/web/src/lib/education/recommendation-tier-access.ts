/**
 * Tier capabilities the recommendation engine needs, supplied by the caller
 * so education (feature layer) does not depend on tier (cross-cutting layer).
 */

export interface RecommendationAIConfig {
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface RecommendationTierAccess {
  /** Effective tier code for the user (e.g. 'pro'); compared case-insensitively. */
  getTierCode(userId: string): Promise<string>;
  /** AI settings for the recommendation scoring call. */
  getAIConfig(userId: string): Promise<RecommendationAIConfig>;
}
