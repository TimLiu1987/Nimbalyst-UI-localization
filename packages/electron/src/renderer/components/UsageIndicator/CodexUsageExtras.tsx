import React from 'react';
import { t } from '@nimbalyst/runtime/i18n';
import type { ProviderUsageSnapshot } from '../../../shared/providerUsage';

/** Codex-only detail: full rate-limit resets the account can redeem. */
export const CodexUsageExtras: React.FC<{ snapshot: ProviderUsageSnapshot }> = ({ snapshot }) => {
  const count = snapshot.extras?.codex?.rateLimitResetCredits?.availableCount ?? 0;
  if (count <= 0) return null;
  return (
    <div className="mb-3 last:mb-0 rounded-md bg-nim-tertiary px-3 py-2 text-[11px] leading-4 text-nim-muted">
      <span className="font-semibold text-nim">
        {t('{{count}} full resets available', { count })}
      </span>
      <div className="mt-0.5">{t('Redeem from Codex account usage when needed.')}</div>
    </div>
  );
};
