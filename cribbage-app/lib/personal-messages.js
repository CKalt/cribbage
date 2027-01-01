// One-time notices shown after dismissing release notes. Use a unique id for
// each notice and an exclusive UTC deadline, e.g. 2027-02-01T00:00:00Z.
/** @type {{id: string, recipients: string[], title: string, body: string, expiresAt: string}[]} */
const MESSAGES = [];

export function getPersonalMessage(email, seen = {}, messages = MESSAGES, now = Date.now()) {
  for (const { id, recipients, title, body, expiresAt } of messages) {
    if (!recipients.includes(email) || seen[id]) continue;

    // Reject missing, ambiguous and invalid dates, including rolled-over days.
    if (typeof expiresAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(expiresAt)) continue;
    const deadline = Date.parse(expiresAt);
    if (!(deadline > now) || new Date(deadline).toISOString() !== expiresAt.replace('Z', '.000Z')) continue;

    return { id, title, body };
  }
  return null;
}
