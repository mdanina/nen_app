// Отправка событий сервиса /knigi/ в счётчик Яндекс.Метрики основного сайта НЭН (41151484).

const METRIKA_COUNTER_ID = 41151484;

declare global {
  interface Window {
    ym?: (id: number, method: string, goal: string, params?: Record<string, unknown>) => void;
  }
}

export function reachKnigiGoal(goal: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.ym === "function") {
      window.ym(METRIKA_COUNTER_ID, "reachGoal", goal, params);
    }
  } catch {
    // Метрика может быть заблокирована расширением — UI не должен падать.
  }
}
