export interface Limits {
  sessionMs: number;
  restMs: number;
}

/** All times are epoch milliseconds. */
export interface TargetState {
  usedMs: number;
  lastActiveAt: number | null;
  restUntil: number | null;
  /** End of the latest pause, which may be in the past. Missing in states saved before pauses existed. */
  pausedUntil?: number | null;
}

export type EngineEvent =
  | { kind: "usage"; eventId: string; startAt: number; durationMs: number }
  // Clients no longer send unlocks; older clients and stored events still have them.
  | { kind: "unlock"; eventId: string; at: number }
  | { kind: "pause"; eventId: string; at: number; until: number }
  | { kind: "resume"; eventId: string; at: number };

export interface Status {
  blocked: boolean;
  restUntil: number | null;
  remainingMs: number;
  /** Set while a pause is on. */
  pausedUntil: number | null;
}

export const initialState: TargetState = { usedMs: 0, lastActiveAt: null, restUntil: null };

export function applyUsage(
  state: TargetState,
  limits: Limits,
  startAt: number,
  durationMs: number,
): TargetState {
  const pausedUntil = state.pausedUntil ?? null;
  if (pausedUntil !== null && startAt < pausedUntil) {
    const endAt = startAt + durationMs;
    return endAt <= pausedUntil ? state : applyUsage(state, limits, pausedUntil, endAt - pausedUntil);
  }

  const lastActiveAt = Math.max(state.lastActiveAt ?? -Infinity, startAt + durationMs);

  // Usage inside a rest only happens when offline usage from several devices is
  // merged. The user wasn't actually resting, so the rest restarts after it.
  if (state.restUntil !== null && startAt < state.restUntil) {
    return { ...state, usedMs: 0, lastActiveAt, restUntil: lastActiveAt + limits.restMs };
  }

  const awayLongEnough =
    state.lastActiveAt !== null && startAt - state.lastActiveAt >= limits.restMs;
  const usedMs = (awayLongEnough ? 0 : state.usedMs) + durationMs;

  if (usedMs >= limits.sessionMs) {
    return { ...state, usedMs: 0, lastActiveAt, restUntil: lastActiveAt + limits.restMs };
  }
  return { ...state, usedMs, lastActiveAt, restUntil: null };
}

export function applyUnlock(state: TargetState): TargetState {
  return { ...state, usedMs: 0, restUntil: null };
}

/** Ends any rest. Usage until `until` doesn't count, and a fresh session starts after it. */
export function applyPause(state: TargetState, until: number): TargetState {
  return { ...state, usedMs: 0, restUntil: null, pausedUntil: until };
}

export function applyResume(state: TargetState, at: number): TargetState {
  const pausedUntil = state.pausedUntil ?? null;
  return pausedUntil !== null && at < pausedUntil ? { ...state, pausedUntil: at } : state;
}

export function applyEvent(state: TargetState, limits: Limits, e: EngineEvent): TargetState {
  switch (e.kind) {
    case "usage":
      return applyUsage(state, limits, e.startAt, e.durationMs);
    case "unlock":
      return applyUnlock(state);
    case "pause":
      return applyPause(state, e.until);
    case "resume":
      return applyResume(state, e.at);
  }
}

export function status(state: TargetState, limits: Limits, now: number): Status {
  const pausedUntil = state.pausedUntil ?? null;
  if (pausedUntil !== null && now < pausedUntil) {
    return { blocked: false, restUntil: null, remainingMs: limits.sessionMs, pausedUntil };
  }
  if (state.restUntil !== null && now < state.restUntil) {
    return { blocked: true, restUntil: state.restUntil, remainingMs: 0, pausedUntil: null };
  }
  const awayLongEnough = state.lastActiveAt !== null && now - state.lastActiveAt >= limits.restMs;
  const usedMs = awayLongEnough ? 0 : state.usedMs;
  return { blocked: false, restUntil: null, remainingMs: limits.sessionMs - usedMs, pausedUntil: null };
}

export function eventTime(event: EngineEvent): number {
  return event.kind === "usage" ? event.startAt : event.at;
}

/** Order-independent and idempotent: events are deduplicated by eventId and applied in time order. */
export function replay(
  limits: Limits,
  events: readonly EngineEvent[],
  from: TargetState = initialState,
): TargetState {
  const unique = [...new Map(events.map((e) => [e.eventId, e])).values()];
  unique.sort(
    (a, b) => eventTime(a) - eventTime(b) || (a.eventId < b.eventId ? -1 : a.eventId > b.eventId ? 1 : 0),
  );
  return unique.reduce((state, e) => applyEvent(state, limits, e), from);
}
export * from "./challenge.ts";
export * from "./config.ts";
