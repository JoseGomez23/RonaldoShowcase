import { useEffect } from 'react';
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Combine Tailwind classes safely — resolves conflicts (e.g. `px-2` vs
 * `px-4`) so conditional styling doesn't produce contradictory rules.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Set document.title to `title` on mount, restore the previous title
 * on unmount. Call this inside every page component so the browser tab,
 * history, and social share previews all carry the right label. Without
 * it, the entire SPA reads one title — whatever index.html sets.
 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
