import { ReactNode } from 'react';
import { Header } from './Header';

interface LayoutProps {
  children: ReactNode;
  className?: string;
  /** 'dark': the see-through black-to-blue menu bar, over a dark page top (the landing page). */
  headerTone?: 'light' | 'dark';
}

export function Layout({ children, className = '', headerTone = 'light' }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header tone={headerTone} />
      <main className={`flex-1 w-full ${className}`}>
        {children}
      </main>
    </div>
  );
}
