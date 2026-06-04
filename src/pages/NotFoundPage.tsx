import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-[calc(100vh-var(--navbar-height,4rem))] flex items-center justify-center px-6">
      <div className="max-w-lg text-center">
        <p className="text-xs uppercase tracking-[0.18em] text-[rgb(var(--color-muted-fg))] mb-3">Error 404</p>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight mb-3">Page not found</h1>
        <p className="text-[rgb(var(--color-muted-fg))] mb-8">
          The page you tried to open does not exist on CR7 Legacy. It may have moved, been renamed, or was never published.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center px-5 py-2.5 rounded-md bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))] font-medium text-sm hover:opacity-95 transition-opacity"
          >
            Back to home
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center px-5 py-2.5 rounded-md border border-[rgb(var(--color-muted))] text-sm hover:border-[rgb(var(--color-surface-fg))]/40 transition-colors"
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}
