import type { SummaryMessage } from './summarize-types';

/**
 * Generate a title for a conversation from its first messages
 */
export async function generateConversationTitle(messages: SummaryMessage[]): Promise<string> {
  if (messages.length === 0) {
    return 'Nuova conversazione';
  }

  // If there's a user message, use it directly (truncated)
  const firstUserMsg = messages.find((m) => m.role === 'user');
  if (firstUserMsg) {
    const title = firstUserMsg.content.slice(0, 50);
    return title.length < firstUserMsg.content.length ? `${title}...` : title;
  }

  return 'Nuova conversazione';
}
