export class DeadlineExceeded extends Error {
  constructor() {
    super('deadline');
  }
}

export type ExecutionBudget = {
  readonly signal?: AbortSignal;
  isActive(): boolean;
  assertActive(): void;
  onClose(cleanup: () => void | Promise<void>): () => boolean;
};

type Outcome<T> =
  | { deadline: 'completed'; elapsedMs: number; value: T }
  | { deadline: 'expired'; elapsedMs: number };

export function runCleanup(cleanup: () => void | Promise<void>) {
  void Promise.resolve().then(cleanup).catch(() => {});
}

export async function runWithinBudget<T>(
  deadlineMs: number,
  work: (budget: ExecutionBudget) => Promise<T>,
): Promise<Outcome<T>> {
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs < 1 || deadlineMs > 2_147_483_647) {
    throw new RangeError('invalid-deadline');
  }

  const started = Date.now();
  const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
  const cleanups = new Set<() => void | Promise<void>>();
  let closed = false;
  const isActive = () => !closed && Date.now() - started < deadlineMs;
  const budget: ExecutionBudget = {
    signal: controller?.signal,
    isActive,
    assertActive() {
      if (!isActive()) throw new DeadlineExceeded();
    },
    onClose(cleanup) {
      if (closed) {
        runCleanup(cleanup);
        return () => false;
      }
      cleanups.add(cleanup);
      return () => cleanups.delete(cleanup);
    },
  };

  const expired = Symbol('expired');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<typeof expired>((resolve) => {
      timer = setTimeout(() => {
        closed = true;
        resolve(expired);
      }, deadlineMs);
    });
    const value = await Promise.race([timeout, work(budget)]);
    const elapsedMs = Date.now() - started;
    if (value !== expired && !closed && elapsedMs < deadlineMs) {
      return { deadline: 'completed', elapsedMs, value };
    }
  } catch (error) {
    if (isActive()) throw error;
  } finally {
    closed = true;
    clearTimeout(timer);
    for (const cleanup of cleanups) runCleanup(cleanup);
    cleanups.clear();
    controller?.abort();
  }

  return { deadline: 'expired', elapsedMs: Date.now() - started };
}
