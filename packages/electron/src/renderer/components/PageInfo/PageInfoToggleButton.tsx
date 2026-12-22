import React from 'react';
import { HeaderIconButton } from '@nimbalyst/collab-client/docs-ui/EditorHeaderBar';
import { MaterialSymbol } from '@nimbalyst/runtime/ui/icons/MaterialSymbol';
import { usePageInfoPanelOpen } from './pageInfoPanelState';
import { t } from '@nimbalyst/runtime/i18n';

/** The header button that opens and closes Page info. */
export function PageInfoToggleButton() {
  const [open, setOpen] = usePageInfoPanelOpen();
  return (
    <HeaderIconButton label={t('Page info')} active={open} onClick={() => setOpen(!open)} testId="editor-header-page-info">
      <MaterialSymbol icon="info" size={16} />
    </HeaderIconButton>
  );
}
