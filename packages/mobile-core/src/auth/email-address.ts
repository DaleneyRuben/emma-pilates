import { z } from "zod";

const emailAddress = z.email();

/** The server's own rule: «gilian@ejemplo» has an «@» and is refused all the same (1-29). */
export const isEmailAddress = (text: string): boolean =>
  emailAddress.safeParse(text.trim()).success;
