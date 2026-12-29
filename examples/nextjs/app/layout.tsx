import type {ReactNode} from 'react';
import Link from 'next/link';
import '@tablio/react/style.css';
import './globals.css';

export const metadata = {title: 'React Tablio with Next.js'};

export default function RootLayout({children}: {children: ReactNode}) {
  return <html lang="en"><body className="mx-auto max-w-5xl p-6">
    <nav className="mb-6 flex gap-4 text-sm underline"><Link href="/">DataGrid</Link><Link href="/tailwind">Tailwind</Link><Link href="/shadcn">shadcn/ui</Link></nav>
    {children}
  </body></html>;
}
