import { Check } from "lucide-react";
import { avisoBreveClass } from "../ui/aviso";

// What a change just did (345): a solid line over the page's lower right
// corner, above the phone's tab bar, that goes away by itself. The page
// clears it when the next panel opens.
export function PageNotice({ children }: { children: string }) {
  return (
    <p role="status" className={avisoBreveClass}>
      <Check
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="shrink-0"
      />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  );
}
