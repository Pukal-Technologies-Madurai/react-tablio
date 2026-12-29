import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

// A small stand-in for `npx shadcn add input`.
export function Input({className, ...props}: ComponentProps<'input'>) {
  return <input className={cn('border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring', className)} {...props} />;
}
