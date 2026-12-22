/**
 * Her email on one line of a table: cut with «…» where the column ends, so
 * it never breaks inside a word. The whole address stays in the page for
 * screen readers and shows on hover.
 */
export function ClientEmail({ email }: { email: string }) {
  return (
    <span title={email} className="block truncate">
      {email}
    </span>
  );
}
