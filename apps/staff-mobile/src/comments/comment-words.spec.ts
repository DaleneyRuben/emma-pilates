import type { AdminFeedbackDto } from "@pilates/api-contracts";

import { senderRole } from "./comment-words";

const line = (role: string, senderGender: string | null) =>
  senderRole({ role, senderGender } as AdminFeedbackDto);

// Walkthrough finding 118: a Role reads in the person's gender everywhere.
describe("senderRole", () => {
  it.each([
    ["coordinator", "male", "Coordinador"],
    ["coordinator", "female", "Coordinadora"],
    ["administrator", "male", "Administrador"],
    ["administrator", "female", "Administradora"],
    ["trainer", "male", "Instructor"],
    ["trainer", "female", "Instructora"],
    ["trainer", null, "Instructora"],
    ["client", null, "Clienta"],
  ])("names a %s whose profile says %s", (role, gender, label) => {
    expect(line(role, gender)).toBe(label);
  });
});
