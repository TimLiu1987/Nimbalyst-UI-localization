/**
 * Tells the main process's own text (menus) that the UI language changed.
 * Windows reload instead. A registration rather than direct imports, so
 * UiLanguageService does not pull in ApplicationMenu and TrayManager.
 */
const listeners = new Set<() => void>();

/** Runs after the new locale is active. Returns the unsubscribe function. */
export function onUiLanguageApplied(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function notifyUiLanguageApplied(): void {
  for (const listener of listeners) listener();
}
