import { useState } from "react";

import type { AcquisitionChannelChoice } from "../acquisition/acquisition-channel-field";
import type { AuthenticationApi } from "./authentication-api";
import { useReferralCodeCheck } from "./use-referral-code-check";

/** The two answers that open the code's block, each with its own label. */
const asksForCode = (channel: AcquisitionChannelChoice | null) =>
  channel === "friend" || channel === "trainer";

/**
 * «¿Cómo nos conociste?» and the code it opens (follow-up 361, 12A). A friend
 * or a Trainer opens the block; another answer closes it, unless its code may
 * still count: a valid one does, whatever she answers.
 */
export function useReferralCode(
  api: Pick<AuthenticationApi, "lookUpReferralCode">,
  given: string | null,
) {
  const [channel, setChannel] = useState<AcquisitionChannelChoice | null>(null);
  const [open, setOpen] = useState(given !== null);
  const [typed, setTyped] = useState(given ?? "");
  const [focused, setFocused] = useState(false);
  const [refused, setRefused] = useState(false);
  /** She opened it with her answer, so the form scrolls to show it. */
  const [openedByAnswer, setOpenedByAnswer] = useState(false);
  // A code that arrives while the form is open (the install referrer answers
  // late) fills an empty field.
  const [seenGiven, setSeenGiven] = useState(given);
  if (given !== seenGiven) {
    setSeenGiven(given);
    if (given !== null && typed.trim() === "") {
      setOpen(true);
      setTyped(given);
    }
  }

  const check = useReferralCodeCheck(api, open ? typed : "");
  // Adjusted while rendering when a new answer comes (React's pattern for
  // state that follows a value), so the chip is marked in the same frame.
  const [seenCheck, setSeenCheck] = useState(check);
  if (check !== seenCheck) {
    setSeenCheck(check);
    if (check.status === "valid" && (channel === null || asksForCode(channel))) {
      setChannel(check.holderKind === "client" ? "friend" : "trainer");
    }
    // She answered something else before the code turned out not to exist.
    if (check.status === "unknown" && !focused && channel !== null && !asksForCode(channel)) {
      setOpen(false);
    }
  }

  const holder =
    check.status === "valid" ? check.holderKind : channel === "trainer" ? "trainer" : "client";

  return {
    channel,
    check,
    focused,
    label: holder === "trainer" ? "Código de tu instructora" : "Código de tu amiga",
    open,
    openedByAnswer,
    refused,
    /** What the registration sends; nothing while the block is closed. */
    sent: open ? typed.trim() : "",
    typed,
    choose(answer: AcquisitionChannelChoice) {
      setChannel(answer);
      if (asksForCode(answer)) {
        if (!open) setOpenedByAnswer(true);
        setOpen(true);
      } else if (typed.trim() === "" || check.status === "unknown" || refused) {
        setOpen(false);
        setOpenedByAnswer(false);
        setRefused(false);
      }
    },
    setFocused,
    setRefused,
    /** Another code is another answer: the last refusal was about the one before. */
    setTyped(next: string) {
      setTyped(next);
      setRefused(false);
    },
    /** The copied code (C01b8) marks its own answer. */
    use(code: string, answer: AcquisitionChannelChoice) {
      setChannel(answer);
      setOpen(true);
      setTyped(code);
      setRefused(false);
    },
  };
}
