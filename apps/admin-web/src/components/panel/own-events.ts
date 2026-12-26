/**
 * The presses and focuses made in a panel's movable content, or in anything
 * it opened (a calendar, a list). React does not see that content inside the
 * sheet that shows it, so the sheet asks here before closing for them.
 */
export const ownEvents = new WeakSet<Event>();
