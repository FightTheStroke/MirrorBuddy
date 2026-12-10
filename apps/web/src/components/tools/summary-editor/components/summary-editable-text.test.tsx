import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TitleEditor } from './TitleEditor';

const base = {
  title: 'Il mio titolo',
  isEditing: false,
  editValue: '',
  inputRef: { current: null },
  onEditValueChange: vi.fn(),
  onKeyDown: vi.fn(),
  onSaveEdit: vi.fn(),
  onCancelEdit: vi.fn(),
};

describe('TitleEditor', () => {
  it('keeps the heading and starts editing from a native button', () => {
    const onStartEdit = vi.fn();
    render(<TitleEditor {...base} readOnly={false} onStartEdit={onStartEdit} />);
    const heading = screen.getByRole('heading', { level: 2 });
    fireEvent.click(heading.querySelector('button')!);
    expect(onStartEdit).toHaveBeenCalledWith({ type: 'title' }, 'Il mio titolo');
  });

  it('renders plain heading text without a button when read-only', () => {
    render(<TitleEditor {...base} readOnly onStartEdit={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Il mio titolo');
    expect(screen.queryByRole('button', { name: 'Il mio titolo' })).toBeNull();
  });
});
