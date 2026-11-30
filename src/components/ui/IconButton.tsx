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
          'border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:bg-slate-50 hover:text-ink',
        variant === 'ghost' && 'hover:bg-white/70 hover:text-ink',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
