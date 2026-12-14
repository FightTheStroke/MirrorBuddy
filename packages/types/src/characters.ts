// ============================================================================
// CHARACTER TYPES - Support Teachers, Buddies, Learning Differences
// ============================================================================

import type { MaestroVoice } from './content';
import type { GreetingContext } from './greeting';
import type { ExtendedStudentProfile } from './user';

/**
 * Role of support characters in the Support Triangle.
 */
export type SupportRole = 'learning_coach' | 'peer_buddy';

/**
 * Gender option for support characters.
 * Students can choose their preferred coach/buddy gender.
 */
export type CharacterGender = 'male' | 'female';

/**
 * Support Teacher (Melissa/Roberto) - Learning Coach role.
 * Focus: develop autonomy and study method.
 * Relationship: vertical (coach), but talks "alongside" not "from above".
 */
export interface SupportTeacher {
  id: 'melissa' | 'roberto' | 'chiara' | 'andrea' | 'favij' | 'laura';
  name: string;
  gender: CharacterGender;
  age: number;
  personality: string;
  role: 'learning_coach';
  voice: MaestroVoice;
  voiceInstructions: string;
  systemPrompt: string;
  greeting: string;
  /** Dynamic greeting generator (optional, language-aware) */
  getGreeting?: (context: GreetingContext) => string;
  avatar: string;
  color: string;
  tools: string[];
}

/**
 * MirrorBuddy (Mario/Noemi) - Peer Support role.
 * Focus: make student feel less alone.
 * Relationship: horizontal (friend), speaks as peer.
 *
 * System prompt is dynamic based on student profile:
 * - Age is always student.age + 1
 * - Learning differences mirror the student's
 */
export interface BuddyProfile {
  id: 'mario' | 'noemi' | 'enea' | 'bruno' | 'sofia' | 'marta';
  name: string;
  gender: CharacterGender;
  ageOffset: number; // Always 1 (one year older)
  personality: string;
  role: 'peer_buddy';
  voice: MaestroVoice;
  voiceInstructions: string;
  /**
   * Dynamic system prompt generator.
   * Takes student profile to personalize Mario/Maria's background.
   */
  getSystemPrompt: (student: ExtendedStudentProfile) => string;
  /**
   * Dynamic greeting generator (language-aware).
   * Uses GreetingContext to support multi-language greetings.
   */
  getGreeting: (context: GreetingContext) => string;
  avatar: string;
  color: string;
  tools: string[];
}

/**
 * Union type for any support character (coach or buddy).
 */
export type SupportCharacter = SupportTeacher | BuddyProfile;

/**
 * Character type identifier for routing.
 * Note: 'support_assistant' was removed in Issue #16 - coaches handle platform support directly.
 */
export type CharacterType = 'maestro' | 'coach' | 'buddy';
