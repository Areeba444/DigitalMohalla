/** The condition checklist used at handover and compared again at return. Keys are stored in the
 *  condition report as-is (ChecklistIn.checklist is free-form), so both reports line up. */
export const CHECKS: [string, string][] = [
  ['works', 'Works as expected'],
  ['no_new_damage', 'No damage beyond what is noted'],
  ['complete', 'All parts and accessories included'],
  ['clean', 'Clean and ready to use'],
];
