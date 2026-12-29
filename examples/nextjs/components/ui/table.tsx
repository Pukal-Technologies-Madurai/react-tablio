import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

// A small stand-in for `npx shadcn add table`.
export const Table = ({className, ...props}: ComponentProps<'table'>) => <div className="w-full overflow-x-auto"><table className={cn('w-full text-sm', className)} {...props} /></div>;
export const TableHeader = ({className, ...props}: ComponentProps<'thead'>) => <thead className={cn('[&_tr]:border-b', className)} {...props} />;
export const TableBody = ({className, ...props}: ComponentProps<'tbody'>) => <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
export const TableRow = ({className, ...props}: ComponentProps<'tr'>) => <tr className={cn('border-b hover:bg-muted/50 data-[state=selected]:bg-muted', className)} {...props} />;
export const TableHead = ({className, ...props}: ComponentProps<'th'>) => <th className={cn('h-10 px-3 text-left font-medium', className)} {...props} />;
export const TableCell = ({className, ...props}: ComponentProps<'td'>) => <td className={cn('px-3 py-2', className)} {...props} />;
