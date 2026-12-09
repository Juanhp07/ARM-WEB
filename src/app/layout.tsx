import type { ReactNode } from 'react';
import './globals.css';
import './animations.css';

export const metadata = { title: 'ARM' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="es"><body className="font-inter antialiased">{children}</body></html>;
}
