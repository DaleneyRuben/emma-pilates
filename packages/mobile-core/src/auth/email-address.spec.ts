import { isEmailAddress } from "./email-address";

// 1-29: only an «@» was asked for, and the server refused the rest.
describe("isEmailAddress", () => {
  it.each(["gilian@ejemplo", "gilian", "@ejemplo.com", "gilian@", "gi lian@ejemplo.com", ""])(
    "refuses %p, as the server does",
    (text) => expect(isEmailAddress(text)).toBe(false),
  );

  it.each(["gilian@ejemplo.com", " gilian@ejemplo.com ", "gi.lian+1@mail.ejemplo.bo"])(
    "takes %p",
    (text) => expect(isEmailAddress(text)).toBe(true),
  );
});
