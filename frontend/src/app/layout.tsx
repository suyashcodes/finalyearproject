import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import LayoutShell from '@/components/layout-shell';

const inter = Inter({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Dr. D. Y. Patil Institute of Technology - Placement & Resource Portal',
  description: 'Official DYP DPU campus resource discovery, resume analysis, and mock placement interviews portal.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth bg-slate-50 text-slate-900">
      <body className={`${inter.className} min-h-full flex flex-col antialiased`}>
        <Providers>
          <LayoutShell>{children}</LayoutShell>
        </Providers>
      </body>
    </html>
  );
}

