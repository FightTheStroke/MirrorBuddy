/** AI settings for summarization; supplied by the caller (tier-based config, ADR 0073). */
export interface SummaryAIConfig {
  model: string;
  temperature: number;
  maxTokens: number;
}
export type SummaryAIConfigResolver = () => Promise<SummaryAIConfig>;

export interface SummaryMessage {
  role: string;
  content: string;
}

export interface KeyFacts {
  decisions: string[];
  preferences: string[];
  learned: string[];
}

export interface Learning {
  category: 'preference' | 'strength' | 'weakness' | 'interest' | 'style';
  insight: string;
  confidence: number;
}
