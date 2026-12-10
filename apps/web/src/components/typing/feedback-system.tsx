'use client';

import { useState, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { KeyMappingResult } from '@/lib/typing/key-mapping-engine';
import { useTranslations } from 'next-intl';

export interface FeedbackConfig {
  enableAudio: boolean;
  enableVisual: boolean;
  enableHints: boolean;
}

interface FeedbackSystemProps {
  result: KeyMappingResult | null;
  config?: FeedbackConfig;
  onHint?: () => void;
}

export function FeedbackSystem({
  result,
  config = {
    enableAudio: true,
    enableVisual: true,
    enableHints: true,
  },
  onHint,
}: FeedbackSystemProps) {
  const t = useTranslations('education');
  const [showHint, setShowHint] = useState(false);

  const handleShowHint = useCallback(() => {
    setShowHint(true);
    onHint?.();
    setTimeout(() => setShowHint(false), 2000);
  }, [onHint]);

  // Non-speech keystroke sound effects: played programmatically, so no <audio>
  // element is rendered. They carry no spoken content (WCAG 1.2.x captions do not
  // apply) and the same correct/incorrect state is shown visually above.
  useEffect(() => {
    if (!config.enableAudio || !result) return;
    let src: string | null = null;
    if (result.correct) {
      if (result.actual) src = '/sounds/keystroke-correct.mp3';
    } else if (!result.isBackspace) {
      src = '/sounds/keystroke-error.mp3';
    }
    if (!src) return;
    new Audio(src).play().catch(() => undefined);
  }, [result, config.enableAudio]);

  if (!result) {
    return null;
  }

  return (
    <div className="space-y-2">
      {config.enableVisual && (
        <div
          className={cn(
            'p-4 rounded-lg transition-all duration-200',
            result.correct && result.actual
              ? 'bg-green-500/10 border border-green-500/30'
              : result.isBackspace
                ? 'bg-muted/50 border border-muted'
                : 'bg-red-500/10 border border-red-500/30',
          )}
        >
          <div className="flex items-center gap-4">
            {result.isBackspace ? (
              <span className="text-muted-foreground">{t('backspace')}</span>
            ) : result.correct ? (
              <span className="text-green-600 dark:text-green-400 font-semibold">
                {t('correct')} {result.actual}
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-red-600 dark:text-red-400">
                  {t('expected')} {result.expected}
                </span>
                {config.enableHints && (
                  <button
                    onClick={handleShowHint}
                    className="text-sm text-primary hover:underline"
                    aria-label={t('showHint')}
                  >
                    {t('hint')}
                  </button>
                )}
              </div>
            )}
          </div>

          {showHint && !result.correct && config.enableHints && (
            <div className="mt-2 text-sm text-muted-foreground">
              {t('hintPress')} <kbd className="px-2 py-1 bg-muted rounded">{result.expected}</kbd>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function useFeedback() {
  const [feedback, setFeedback] = useState<KeyMappingResult | null>(null);
  const [showHint, setShowHint] = useState(false);

  const showFeedback = useCallback((result: KeyMappingResult) => {
    setFeedback(result);

    if (!result.correct && !result.isBackspace) {
      setShowHint(true);
      setTimeout(() => setShowHint(false), 2000);
    }
  }, []);

  const clearFeedback = useCallback(() => {
    setFeedback(null);
    setShowHint(false);
  }, []);

  return {
    feedback,
    showHint,
    showFeedback,
    clearFeedback,
  };
}
