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
  /**
   * Completes the home page <title> ("Torchlight Labs | …"); other pages
   * use "Page | Torchlight Labs". A bare brand name tells a search result
   * nothing about the company. Kept under ~60 characters in total so
   * Google shows it whole. DRAFT, pending Q9.
   */
  tagline: 'Industrial data engineering and analytics',
  /**
   * Raster logo for structured data (Organization.logo). This is the legacy
   * WordPress path that email signatures hot-link: it is byte-locked and
   * permanent (AGENTS.md), so it is also the most stable logo URL we have.
   * 1478×486, transparent, reads correctly on white as Google requires.
   */
  logoPng: { path: '/wp-content/uploads/2025/02/Torchlight-Main-Logo-1.png', width: 1478, height: 486 },
  /** Public profiles for Organization.sameAs, e.g. LinkedIn. Empty until Q9. */
  profiles: [] as string[],
  description:
    'Torchlight Labs connects industrial equipment, builds analytics on its data, and delivers them on a platform your teams can use.',
  cta: {
    heading: "Tell us what you can't see yet.",
    body: "A line, a plant, or a pile of machine data nobody is looking at. Send a note and we'll talk it through.",
  },
} as const;
