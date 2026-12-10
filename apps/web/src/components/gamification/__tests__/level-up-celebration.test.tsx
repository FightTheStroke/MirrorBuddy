import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { LevelUpCelebration } from '../level-up-celebration';

afterEach(() => vi.useRealTimers());

function setup() {
  vi.useFakeTimers();
  const onDismiss = vi.fn();
  render(<LevelUpCelebration level={5} onDismiss={onDismiss} />);
  return onDismiss;
}

describe('LevelUpCelebration keyboard access', () => {
  it('focuses the dismiss button when it opens', () => {
    setup();
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('dismisses with Escape', () => {
    const onDismiss = setup();
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismisses with the button', () => {
    const onDismiss = setup();
    fireEvent.click(screen.getByRole('button'));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('exposes the content panel as a labelled modal dialog', () => {
    setup();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'level-up-title');
  });
});
