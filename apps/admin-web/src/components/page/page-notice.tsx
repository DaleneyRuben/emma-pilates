import { Facts } from "../ui/facts";
import { Check, Lock } from "../ui/icons";
import { avisoBreveClass } from "../ui/aviso";
import { TextLink } from "../ui/text-link";

// What a change just did (345): a solid line over the page's lower right
// corner, above the phone's tab bar, that goes away by itself. The page
// clears it when the next panel opens.
export function PageNotice({
  children,
  refused = false,
  action,
}: {
  children: string;
  /** It tells what she may not open, with a lock (3-A1-02). */
  refused?: boolean;
  /** «Deshacer»: gone with the notice, which lets clicks through elsewhere. */
  action?: { label: string; onClick: () => void };
}) {
  const Glyph = refused ? Lock : Check;
  return (
    <p role="status" className={avisoBreveClass}>
      <Glyph size={18} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1">
        <Facts>{children}</Facts>
      </span>
      {action === undefined ? null : (
        <TextLink
          onClick={action.onClick}
          className="pointer-events-auto -my-2.5 shrink-0 px-1.5 text-sobre-primario focus-visible:shadow-foco-solido"
        >
          {action.label}
        </TextLink>
      )}
    </p>
  );
}
