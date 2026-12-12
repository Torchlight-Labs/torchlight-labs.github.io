/**
 * Meeting booking (PLAN.md §5, Phase 10). The single place the Calendly
 * choice lives, so swapping providers means editing this file, not
 * hunting through templates.
 *
 * HOW TO TURN IT ON
 *   1. Create the event type in Calendly (e.g. a 30-minute intro call).
 *   2. Paste its URL below: https://calendly.com/<you>/<event>
 *   3. Rebuild. The booking section appears on /contact automatically.
 *
 * While `url` is empty the whole section is omitted from the build. That is
 * deliberate: a disabled widget reads as broken, and a live-looking one
 * that goes nowhere is worse. No section at all is the honest state.
 *
 * Phase 10 decides link vs inline embed. Until then this is a plain link:
 * zero JavaScript, no third-party cookies on this site.
 */
export const booking = {
  url: '',
  label: '30-minute intro call',
};
