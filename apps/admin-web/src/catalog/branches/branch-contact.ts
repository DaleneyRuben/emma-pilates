import type { AdminBranchDto } from "@pilates/api-contracts";
import { z } from "zod";

// The backend's branch-contact rules (booking/catalog/branch-contact.ts):
// an https link up to 500 characters, a link for reviews on one of Google's
// own addresses, and up to five distinct numbers in
// E.164 once spaces, brackets and dashes are dropped.
export const whatsappNumbersLimit = 5;

const phone = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^\+[1-9][0-9]{7,14}$/,
        "Escribe el número con el código del país, como +591 69041516.",
      ),
  );

const whatsappNumber = z.object({
  phone,
  label: z
    .string()
    .trim()
    .max(40, "Hasta 40 caracteres.")
    .transform((label) => (label === "" ? null : label)),
});

const googleHosts = new Set([
  "g.page",
  "g.co",
  "goo.gl",
  "maps.app.goo.gl",
  "share.google",
  "google.com",
  "www.google.com",
  "google.com.bo",
  "www.google.com.bo",
  "maps.google.com",
  "search.google.com",
]);

const isGoogleLink = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const { protocol, host, username, password } = new URL(value);
  return (
    protocol === "https:" &&
    googleHosts.has(host) &&
    username === "" &&
    password === ""
  );
};

export const contactSchema = {
  mapsUrl: z
    .string()
    .trim()
    .max(500, "Hasta 500 caracteres.")
    .refine(
      (url) => url === "" || url.startsWith("https://"),
      "Pega un link que empiece con https://.",
    )
    .transform((url) => (url === "" ? null : url)),
  reviewUrl: z
    .string()
    .trim()
    .max(500, "Hasta 500 caracteres.")
    .refine(
      (url) => url === "" || isGoogleLink(url),
      "Pega un link de Google que empiece con https://.",
    )
    .transform((url) => (url === "" ? null : url)),
  whatsappNumbers: z
    .array(whatsappNumber)
    .max(whatsappNumbersLimit)
    .superRefine((numbers, context) => {
      numbers.forEach((number, index) => {
        if (numbers.findIndex((other) => other.phone === number.phone) < index)
          context.addIssue({
            code: "custom",
            path: [index, "phone"],
            message: "Este número ya está en la lista.",
          });
      });
    }),
};

export type ContactValues = {
  mapsUrl: string;
  reviewUrl: string;
  whatsappNumbers: { phone: string; label: string }[];
};

export const contactDefaults = (
  branch: AdminBranchDto | undefined,
): ContactValues => ({
  mapsUrl: branch?.mapsUrl ?? "",
  reviewUrl: branch?.reviewUrl ?? "",
  whatsappNumbers: (branch?.whatsappNumbers ?? []).map((number) => ({
    phone: number.phone,
    label: number.label ?? "",
  })),
});
