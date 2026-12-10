import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SpinnerProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Spoken text for a wait that nothing visible describes; omit it when a visible label sits next to the spinner. */
  label?: string;
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

export function Spinner({ className, size = 'md', label }: SpinnerProps) {
  return (
    <Loader2
      className={cn('animate-spin', sizeClasses[size], className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    />
  );
}
