import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

// A small stand-in for `npx shadcn add button`, with the same props as far as this example needs them.
const variants = {default: 'bg-primary text-primary-foreground hover:opacity-90', outline: 'border bg-background hover:bg-muted', ghost: 'hover:bg-muted'};
const sizes = {default: 'h-9 px-4', sm: 'h-8 px-3'};

export function Button({className, variant = 'default', size = 'default', ...props}: ComponentProps<'button'> & {variant?: keyof typeof variants; size?: keyof typeof sizes}) {
  return <button className={cn('inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', variants[variant], sizes[size], className)} {...props} />;
}
