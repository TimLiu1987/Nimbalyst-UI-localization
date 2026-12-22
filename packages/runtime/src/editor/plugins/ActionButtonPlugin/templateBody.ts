/**
 * A new-item template's body: inline markdown as written, or the content of
 * the page (or section) a template link points at, read once through the
 * transclusion host, which already knows how to read every kind of page.
 */

import { t } from '../../../i18n';
import { getTransclusionHost, type TransclusionHost } from '../TransclusionPlugin/transclusionHost';
import { parseTransclusionHref } from '../TransclusionPlugin/transclusionLink';
import { extractTransclusionSection } from '../TransclusionPlugin/transclusionSection';
import { templateLinkHref } from './actionButtonSource';

export type TemplateBody = { ok: true; body: string } | { ok: false; error: string };

const READ_TIMEOUT_MS = 15_000;

export function resolveTemplateBody(
  template: string | undefined,
  host: TransclusionHost | null = getTransclusionHost(),
): Promise<TemplateBody> {
  if (template === undefined) return Promise.resolve({ ok: true, body: '' });
  const href = templateLinkHref(template);
  const link = href ? parseTransclusionHref(href) : null;
  if (!link) return Promise.resolve({ ok: true, body: template.replace(/\s+$/, '') });
  if (!host) return Promise.resolve({ ok: false, error: t('Template pages cannot be read here.') });

  return new Promise((resolve) => {
    let done = false;
    let unsubscribe: (() => void) | null = null;
    const finish = (result: TemplateBody) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      // The first state can arrive inside `subscribe`, before it returns the unsubscribe.
      queueMicrotask(() => unsubscribe?.());
      resolve(result);
    };
    const timer = setTimeout(() => finish({ ok: false, error: t('The template page did not load in time.') }), READ_TIMEOUT_MS);
    unsubscribe = host.subscribe(link, (state) => {
      if (state.status === 'loading') return;
      if (state.status !== 'ready') {
        const detail = 'message' in state ? state.message : undefined;
        const error = state.status === 'missing'
          ? detail ? t('The template page does not exist here: {{detail}}', { detail }) : t('The template page does not exist here.')
          : state.status === 'no-access'
            ? detail ? t('The template page is not readable by you: {{detail}}', { detail }) : t('The template page is not readable by you.')
            : detail ? t('The template page could not be read: {{detail}}', { detail }) : t('The template page could not be read.');
        finish({ ok: false, error });
        return;
      }
      const section = extractTransclusionSection(state.markdown, link.anchor);
      finish(section.status === 'ok'
        ? { ok: true, body: section.markdown }
        : { ok: false, error: t('The template page has no section "#{{section}}".', { section: section.anchor }) });
    });
  });
}
