import type { AdminFeedbackDto } from "@pilates/api-contracts";
import { Link } from "@tanstack/react-router";
import { TextLink } from "../components/ui/text-link";

/**
 * Walkthrough finding 88: who sent a Feedback. A Client's name opens her file
 * in Clientes (searched by her email, so the list holds her); a Staff
 * Member's name is plain text.
 */
export function FeedbackSender({
  feedback,
  quiet = false,
}: {
  feedback: AdminFeedbackDto;
  /** In a row's line, where the link reads as the text around it. */
  quiet?: boolean;
}) {
  // `== null`: an API older than this field sends none.
  if (feedback.senderClientId == null) {
    return <span>{feedback.senderName}</span>;
  }
  const link = (
    <Link
      to="/clientas"
      search={{ q: feedback.senderEmail, cliente: feedback.senderClientId }}
      onClick={(event) => event.stopPropagation()}
      className={quiet ? "rounded-[6px] focus-visible:shadow-foco" : undefined}
    >
      {feedback.senderName}
    </Link>
  );
  return quiet ? (
    link
  ) : (
    <TextLink asChild inline>
      {link}
    </TextLink>
  );
}
