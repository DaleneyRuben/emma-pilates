import type { FirstClassItemDto } from "@pilates/api-contracts";
import { Button } from "../../components/ui/button";
import { MessageSquare } from "../../components/ui/icons";
import { firstClassWhatsAppHref } from "./first-class-copy";

/** What the team does about one person of «Primera clase». */
export function FirstClassActions({ person }: { person: FirstClassItemDto }) {
  const href = firstClassWhatsAppHref(person);
  return (
    <span className="flex flex-wrap gap-2">
      {href === null ? null : (
        <Button asChild variant="neutral" size="sm">
          <a href={href} target="_blank" rel="noreferrer">
            <MessageSquare size={16} aria-hidden="true" />
            Abrir WhatsApp
          </a>
        </Button>
      )}
    </span>
  );
}
