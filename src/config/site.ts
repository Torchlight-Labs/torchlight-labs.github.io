/**
 * Site-wide facts. Single source: layouts, pages and (later) JSON-LD read from
 * here, so changing the contact address or tagline is a one-line edit.
 *
 * Copy here is deliberately parity with the WordPress placeholder. Real
 * positioning copy arrives in Phase 5 once PLAN.md §7 questions are answered;
 * until then nothing on the site claims more than the old page did.
 */
export const site = {
  name: 'Torchlight Labs',
  url: 'https://torchlightlabs.io',
  email: 'info@torchlightlabs.io',
  pillars: ['Engineering', 'Analytics', 'Platform'],
  description: 'Torchlight Labs: engineering, analytics and platform.',
} as const;
