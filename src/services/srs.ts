/**
 * Dynamic SM-2 SRS. No static intervals.
 * All reviewing intervals use interval × ease_factor (and Easy × 1.3).
 */

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  ease_factor: number;
  interval: number; // days
  repetition_count: number;
  status: 'Learning' | 'Reviewing';
}

const MIN_EF = 1.3;
const DEFAULT_EF = 2.5;

function clampEF(ef: number): number {
  return Math.max(MIN_EF, Math.round(ef * 100) / 100);
}

/** Returns next interval in days (or fraction for learning steps). */
export function applyRating(
  rating: Rating,
  state: CardState
): { interval: number; ease_factor: number; repetition_count: number; status: 'Learning' | 'Reviewing'; requeueMinutes?: number } {
  const { ease_factor, interval, repetition_count, status } = state;

  if (status === 'Learning') {
    switch (rating) {
      case 'again':
        return {
          interval: 0,
          ease_factor,
          repetition_count: 0,
          status: 'Learning',
          requeueMinutes: 1,
        };
      case 'hard':
        return {
          interval: 0,
          ease_factor,
          repetition_count,
          status: 'Learning',
          requeueMinutes: 6,
        };
      case 'good': {
        const next = repetition_count + 1;
        if (next === 1) {
          return {
            interval: 10 / (24 * 60), // 10 min in days
            ease_factor,
            repetition_count: next,
            status: 'Learning',
            requeueMinutes: 10,
          };
        }
        // second success -> 1 day, move to Reviewing
        return {
          interval: 1,
          ease_factor,
          repetition_count: next,
          status: 'Reviewing',
        };
      }
      case 'easy':
        return {
          interval: 4,
          ease_factor,
          repetition_count: repetition_count + 1,
          status: 'Reviewing',
        };
    }
  }

  // Reviewing
  switch (rating) {
    case 'again':
      return {
        interval: 1,
        ease_factor: clampEF(ease_factor - 0.2),
        repetition_count: 0,
        status: 'Learning',
      };
    case 'hard':
      return {
        interval: Math.round(interval * 1.2),
        ease_factor: clampEF(ease_factor - 0.15),
        repetition_count: repetition_count + 1,
        status: 'Reviewing',
      };
    case 'good':
      return {
        interval: Math.round(interval * ease_factor),
        ease_factor,
        repetition_count: repetition_count + 1,
        status: 'Reviewing',
      };
    case 'easy':
      return {
        interval: Math.round(interval * ease_factor * 1.3),
        ease_factor: clampEF(ease_factor + 0.15),
        repetition_count: repetition_count + 1,
        status: 'Reviewing',
      };
  }
}

/** Format interval for preview: "1m", "6m", "10m", "1d", "2.5d", "8d", etc. */
export function formatIntervalPreview(intervalDays: number, requeueMinutes?: number): string {
  if (requeueMinutes != null) {
    if (requeueMinutes < 60) return `${requeueMinutes}m`;
    const h = requeueMinutes / 60;
    if (h < 24) return `${Math.round(h)}h`;
    return `${(h / 24).toFixed(1)}d`;
  }
  if (intervalDays < 1) {
    const m = intervalDays * 24 * 60;
    if (m < 60) return `${Math.round(m)}m`;
    const h = intervalDays * 24;
    return `${h < 24 ? h.toFixed(1) : (h / 24).toFixed(1)}d`;
  }
  if (intervalDays < 30) return `${intervalDays}d`;
  const months = intervalDays / 30;
  if (months < 12) return `${months.toFixed(1)}mo`;
  return `${(intervalDays / 365).toFixed(1)}y`;
}

/** Get preview for each button (interval string) before committing. */
export function getPreviews(state: CardState): Record<Rating, string> {
  return {
    again: (() => {
      const r = applyRating('again', state);
      return formatIntervalPreview(r.interval, r.requeueMinutes);
    })(),
    hard: (() => {
      const r = applyRating('hard', state);
      return formatIntervalPreview(r.interval, r.requeueMinutes);
    })(),
    good: (() => {
      const r = applyRating('good', state);
      return formatIntervalPreview(r.interval, r.requeueMinutes);
    })(),
    easy: (() => {
      const r = applyRating('easy', state);
      return formatIntervalPreview(r.interval, r.requeueMinutes);
    })(),
  };
}
