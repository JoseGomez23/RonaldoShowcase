import React from 'react';

interface Props {
  children: React.ReactNode;
}
interface State {
  error: Error | null;
}

/** Class components are the only way to implement componentDidCatch. */
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Surface to console so the preview devtools catch it; a real app
    // would ship this to Sentry / OpenTelemetry.
    console.error('[ErrorBoundary]', error, info);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="min-h-screen flex items-center justify-center px-6 bg-[rgb(var(--color-surface))] text-[rgb(var(--color-surface-fg))]">
        <div className="max-w-md text-center">
          <div className="text-sm uppercase tracking-[0.2em] text-[rgb(var(--color-muted-fg))] mb-3">Something went wrong</div>
          <h1 className="font-display text-3xl mb-4">We hit a small snag.</h1>
          <p className="text-[rgb(var(--color-muted-fg))] mb-6">
            The page couldn't render. Our team has been notified. You can try reloading or head back home.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              type="button"
              onClick={this.reset}
              className="px-5 py-2 rounded-full bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Try again
            </button>
            <a
              href="#/"
              className="px-5 py-2 rounded-full border border-[rgb(var(--color-muted))] text-sm font-medium hover:border-[rgb(var(--color-surface-fg))] transition-colors"
            >
              Back to home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
