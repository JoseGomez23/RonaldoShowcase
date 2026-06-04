import React from 'react';
import { Canvas as FiberCanvas } from '@react-three/fiber';
import { installThreeConsoleFilter, installThreeTimerClock } from '@/lib/threeRuntime';

installThreeConsoleFilter();

type ThreeCanvasProps = React.ComponentProps<typeof FiberCanvas> & {
  fallback?: React.ReactNode;
};

type ThreeCanvasErrorBoundaryState = {
  error: Error | null;
};

let cachedWebGlSupport: boolean | null = null;

function isWebGlContextError(error: Error | null) {
  return Boolean(error?.message && /webgl context/i.test(error.message));
}

function canCreateWebGlContext() {
  if (cachedWebGlSupport !== null) return cachedWebGlSupport;
  if (typeof document === 'undefined') return true;

  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2')
      || canvas.getContext('webgl')
      || canvas.getContext('experimental-webgl');

    if (context && 'getExtension' in context) {
      context.getExtension('WEBGL_lose_context')?.loseContext();
    }

    cachedWebGlSupport = Boolean(context);
  } catch {
    cachedWebGlSupport = false;
  }

  return cachedWebGlSupport;
}

class ThreeCanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  ThreeCanvasErrorBoundaryState
> {
  state: ThreeCanvasErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ThreeCanvasErrorBoundaryState {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (isWebGlContextError(this.state.error)) return this.props.fallback ?? null;
    throw this.state.error;
  }
}

export default function ThreeCanvas({ fallback, onCreated, ...props }: ThreeCanvasProps) {
  const webGlIsAvailable = React.useMemo(() => canCreateWebGlContext(), []);

  if (!webGlIsAvailable) return fallback ?? null;

  return (
    <ThreeCanvasErrorBoundary fallback={fallback}>
      <FiberCanvas
        {...props}
        onCreated={(state) => {
          installThreeTimerClock(state);
          onCreated?.(state);
        }}
      />
    </ThreeCanvasErrorBoundary>
  );
}
