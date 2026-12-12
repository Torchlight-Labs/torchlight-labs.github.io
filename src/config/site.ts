/**
 * Site-wide facts and copy. Single source: layouts, pages and (later)
 * JSON-LD read from here, so changing the contact address or tagline is a
 * one-line edit.
 *
 * DRAFT COPY (Phase 4, 2026-12-12): `description` and `cta` were written
 * from the projects on disk, ahead of the positioning answers in PLAN.md
 * §7 Q9. They describe capabilities only: no clients, outcomes, counts,
 * certifications or partner status. Dan to confirm or rewrite.
 */
export const site = {
  name: 'Torchlight Labs',
  url: 'https://torchlightlabs.io',
  email: 'info@torchlightlabs.io',
  pillars: ['Engineering', 'Analytics', 'Platform'],
  description:
    'Torchlight Labs connects industrial equipment, builds analytics on its data, and delivers them on a platform your teams can use.',
  cta: {
    heading: "Tell us what you can't see yet.",
    body: "A line, a plant, or a pile of machine data nobody is looking at. Send a note and we'll talk it through.",
  },
} as const;
