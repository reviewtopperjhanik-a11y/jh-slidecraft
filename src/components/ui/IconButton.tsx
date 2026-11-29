import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'glass' | 'ghost';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, label, variant = 'glass', type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-95',
        variant === 'glass' &&
          'border border-white/90 bg-white/70 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_6px_18px_-12px_rgba(15,23,42,0.45)] backdrop-blur-xl hover:bg-white hover:text-ink',
        variant === 'ghost' && 'hover:bg-white/70 hover:text-ink',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
