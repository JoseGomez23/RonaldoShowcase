import * as THREE from 'three';

const THREE_CONSOLE_FILTER_KEY = '__cr7ThreeConsoleFilterInstalled';
const TIMER_CLOCK_KEY = '__cr7UsesThreeTimerClock';

type ThreeConsoleType = 'log' | 'warn' | 'error';
type TimerClock = THREE.Clock & {
  [TIMER_CLOCK_KEY]: true;
  dispose: () => void;
};

function forwardThreeConsoleMessage(type: ThreeConsoleType, message: string, params: unknown[]) {
  if (type === 'warn') {
    console.warn(message, ...params);
    return;
  }

  if (type === 'error') {
    console.error(message, ...params);
    return;
  }

  console.log(message, ...params);
}

export function installThreeConsoleFilter() {
  const globalState = globalThis as typeof globalThis & {
    [THREE_CONSOLE_FILTER_KEY]?: boolean;
  };

  if (globalState[THREE_CONSOLE_FILTER_KEY]) return;

  const previousConsoleFunction = THREE.getConsoleFunction?.() as
    | ((type: ThreeConsoleType, message: string, ...params: unknown[]) => void)
    | null
    | undefined;

  THREE.setConsoleFunction((type: ThreeConsoleType, message: string, ...params: unknown[]) => {
    if (type === 'warn' && message === 'THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.') {
      return;
    }

    if (
      type === 'log'
      && (message === 'THREE.WebGLRenderer: Context Lost.' || message === 'THREE.WebGLRenderer: Context Restored.')
    ) {
      return;
    }

    if (previousConsoleFunction) {
      previousConsoleFunction(type, message, ...params);
      return;
    }

    forwardThreeConsoleMessage(type, message, params);
  });

  globalState[THREE_CONSOLE_FILTER_KEY] = true;
}

function createTimerClock(): TimerClock {
  const timer = new THREE.Timer();

  if (typeof document !== 'undefined') {
    timer.connect(document);
  }

  const clock = {
    [TIMER_CLOCK_KEY]: true,
    autoStart: true,
    startTime: 0,
    oldTime: 0,
    elapsedTime: 0,
    running: false,

    start() {
      this.startTime = performance.now();
      this.oldTime = 0;
      this.elapsedTime = 0;
      this.running = true;
      timer.reset();
      timer.update();
    },

    stop() {
      this.getElapsedTime();
      this.running = false;
      this.autoStart = false;
    },

    getElapsedTime() {
      this.getDelta();
      return this.elapsedTime;
    },

    getDelta() {
      if (this.autoStart && !this.running) {
        this.start();
        return 0;
      }

      if (!this.running) return 0;

      timer.update();

      const delta = timer.getDelta();
      this.oldTime = this.elapsedTime;
      this.elapsedTime += delta;

      return delta;
    },

    dispose() {
      timer.dispose();
    },
  } as TimerClock;

  return clock;
}

export function installThreeTimerClock(state: { clock?: unknown; set?: (state: { clock: THREE.Clock }) => void }) {
  const currentClock = state.clock as Partial<TimerClock> | undefined;

  if (currentClock?.[TIMER_CLOCK_KEY] || !state.set) return;

  state.set({ clock: createTimerClock() });
}
