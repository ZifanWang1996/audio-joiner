// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skip: 'Skip to content', navigation: 'Main navigation', footerNavigation: 'Footer navigation', signIn: 'Sign in', builtWith: 'Built with ShipSite',
  sequence: 'Audio sequence', drop: 'Drop MP3 or WAV clips here', choose: 'Choose audio files', add: 'Add more audio files',
  needsClips: 'Add two clips to export', export: 'Export sequence', format: 'Output format', more: 'More options', between: 'Between clips', pauseGap: 'Pause', crossfade: 'Crossfade', seconds: 'Duration in seconds',
  bitrate: 'MP3 bitrate', match: 'Match volume and limit peaks', mp3Note: 'MP3 is lossy. WAV is 16-bit PCM.',
  batchTitle: 'Batch projects and presets', batchComingSoon: 'Coming soon with Pro. You can still export one project at a time for free.',
  queue: 'Clip order', up: 'Move up', down: 'Move down', remove: 'Remove', replace: 'Replace', trim: 'Trim', start: 'Start (seconds)', end: 'End (seconds)',
  undo: 'Undo', clear: 'Clear', confirmClear: 'Clear all clips?', reading: 'Reading clips', joining: 'Joining clips', encoding: 'Encoding audio', stopped: 'Export canceled. Your clips are still here.',
  invalid: 'Could not read this MP3 or WAV. Replace it or remove it.', exportError: 'Could not export this sequence. Your clips are still here. Try again or reduce the length.',
  playError: 'Could not start playback. Try playing again.', addHint: 'Choose at least two readable clips to export.', cancel: 'Cancel', eta: 'About {seconds} s left',
  result: 'Joined recording', play: 'Play', pause: 'Pause playback', audition: 'Listen to join {start}–{end}', stopAudition: 'Pause join {start}–{end}',
  seek: 'Playback position', edit: 'Edit sequence', download: 'Download {format}', share: 'Copy tool link', copied: 'Tool link copied', copyError: 'Copy the address from your browser to share the tool.',
  contactEmail: 'Your email', contactMessage: 'Message', contactSend: 'Send message', contactSending: 'Sending message…', contactSent: 'Message sent to the owner.', contactFailed: 'Your message was not sent. Please try again.',
  billingSchedule: 'Billing schedule', billingMonth: 'Monthly', billingYear: 'Yearly', proComingSoon: 'Coming soon', checked: 'Last checked',
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
