import React, { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { getLocale, LOCALES, SYSTEM_LANGUAGE, t } from '@nimbalyst/runtime/i18n';
import type { ApplyUiLanguageResult, UiLanguageStatus } from '../../../../main/services/UiLanguageService';
import { settingAnchor } from '../../Settings/settingsControls';
import { settingAtom } from '../../../store/atoms/settingAtomFamily';
import { errorNotificationService } from '../../../services/ErrorNotificationService';

const languageAtom = settingAtom('app.language');

function showLanguageError(error: unknown) {
  errorNotificationService.showError(
    t('Could not change the language'),
    error instanceof Error ? error.message : String(error),
  );
}

/** Picks the UI language. It takes effect when the windows reload. */
export function LanguagePanel() {
  const language = useAtomValue(languageAtom);
  const setLanguage = useSetAtom(languageAtom);
  const [status, setStatus] = useState<UiLanguageStatus | null>(null);
  const [blockedWindows, setBlockedWindows] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setBlockedWindows(0);
    void window.electronAPI.invoke('ui-language:get-status').then((next: UiLanguageStatus) => {
      if (!cancelled) setStatus(next);
    }).catch((error: unknown) => {
      if (!cancelled) showLanguageError(error);
    });
    return () => { cancelled = true; };
  }, [language]);

  const apply = async () => {
    try {
      const result: ApplyUiLanguageResult = await window.electronAPI.invoke('ui-language:apply');
      setBlockedWindows(result.blockedWindows);
    } catch (error) {
      showLanguageError(error);
    }
  };

  // Main switches before the windows reload, so a window that kept unsaved
  // changes can still show the old language after `active` has moved on.
  const needsReload = status !== null
    && (status.selected !== status.active || status.selected !== getLocale());

  const options = [
    { value: SYSTEM_LANGUAGE, label: t('Follow system language') },
    ...Object.entries(LOCALES).map(([value, { label }]) => ({ value, label })),
  ];

  return (
    <div className="language-panel provider-panel flex flex-col" data-testid="language-panel">
      <div className="provider-panel-header mb-6 pb-4 border-b border-[var(--nim-border)]">
        <h3 className="provider-panel-title text-xl font-semibold leading-tight mb-2 text-[var(--nim-text)]">{t('Language')}</h3>
        <p className="provider-panel-description text-sm leading-relaxed text-[var(--nim-text-muted)]">
          {t('Choose the language of the Nimbalyst interface. Text that has not been translated yet appears in English. Your documents and AI conversations are not affected.')}
        </p>
      </div>

      <div {...settingAnchor('language.interface')} className="language-options flex flex-col gap-2" role="radiogroup" aria-label={t('Language')}>
        {options.map(({ value, label }) => (
          <label key={value} className="setting-radio-label flex items-center gap-2 cursor-pointer text-sm text-[var(--nim-text)]">
            <input
              type="radio"
              name="ui-language"
              value={value}
              checked={language === value}
              onChange={() => { void setLanguage(value); }}
              className="setting-radio w-4 h-4 cursor-pointer shrink-0 accent-[var(--nim-primary)]"
              data-testid={`language-option-${value}`}
            />
            <span lang={value === SYSTEM_LANGUAGE ? undefined : value}>{label}</span>
          </label>
        ))}
      </div>

      {needsReload && (
        <div className="language-apply mt-6 flex flex-col items-start gap-2">
          <button type="button" className="nim-btn-primary text-sm" onClick={() => { void apply(); }} data-testid="language-apply">
            {t('Reload to apply')}
          </button>
          <span className="text-xs leading-relaxed text-[var(--nim-text-muted)]">
            {t('Reloads every open project window. Running agent sessions continue.')}
          </span>
        </div>
      )}
      {blockedWindows > 0 && (
        <p className="language-apply-blocked mt-3 text-xs leading-relaxed text-[var(--nim-warning)]" role="alert">
          {t('{{count}} windows have unsaved changes and did not reload. Save them, then reload again.', { count: blockedWindows })}
        </p>
      )}
    </div>
  );
}
