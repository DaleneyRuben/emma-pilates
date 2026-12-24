import { Check, Lock } from "../ui/icons";
import { avisoBreveClass } from "../ui/aviso";

// What a change just did (345): a solid line over the page's lower right
// corner, above the phone's tab bar, that goes away by itself. The page
// clears it when the next panel opens.
export function PageNotice({
  children,
  refused = false,
}: {
  children: string;
  /** It tells what she may not open, with a lock (3-A1-02). */
  refused?: boolean;
}) {
  const Glyph = refused ? Lock : Check;
  return (
    <p role="status" className={avisoBreveClass}>
      <Glyph size={18} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  );
}
