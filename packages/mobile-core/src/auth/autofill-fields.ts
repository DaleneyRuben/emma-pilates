/**
 * Follow-up 340: the e-mail is the account name the phone saves a password
 * under, and fills on Iniciar sesión (Android's hint is `emailAddress`).
 */
export const emailAutofill = {
  autoComplete: "email",
  importantForAutofill: "yes",
  textContentType: "username",
} as const;

/** Follow-up 340: a password she creates, which the phone offers to save. */
export const newPasswordAutofill = {
  autoComplete: "new-password",
  textContentType: "newPassword",
} as const;
