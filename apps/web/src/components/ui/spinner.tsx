import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface SpinnerProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

export function Spinner({ className, size = 'md' }: SpinnerProps) {
  const t = useTranslations('common');
  return (
    <Loader2
      className={cn('animate-spin', sizeClasses[size], className)}
      aria-label={t('loading')}
    />
  );
}
