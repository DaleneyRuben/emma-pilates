import {
  contactAlertMessage,
  type ContactAlertItemDto,
} from "@pilates/api-contracts";

const carla: ContactAlertItemDto = {
  clientId: "c1000000-0000-5000-8000-000000000001",
  name: "Carla Mendoza",
  photo: null,
  phone: "+591 70011005",
  startedOn: "2026-11-01",
  planEndsOn: "2026-12-30",
  classesLeft: 4,
  reasons: ["no_booking_7_days"],
  planReasons: [],
};
// 21:00 in La Paz on 27 November, already the 28th in UTC.
const now = new Date("2026-11-28T01:00:00.000Z");
const hello = "Hola, Carla. Soy Ana, de Emma Pilates Studio.";
const message = (
  item: Partial<ContactAlertItemDto>,
  sender: string | null = "Ana Méndez",
) => contactAlertMessage({ ...carla, ...item }, sender, now);

describe("the message to somebody in «Seguimiento»", () => {
  it.each([
    ["no_booking_7_days", "¿Te ayudo a encontrar un horario esta semana?"],
    [
      "fewer_than_2_classes_by_day_15",
      "¿Qué días te quedan mejor? Te ayudo a reservar tus próximas clases.",
    ],
    [
      "fewer_than_4_classes_in_first_30_days",
      "¿Te ayudo a dejar reservadas tus clases de la próxima semana?",
    ],
  ] as const)("offers something for %s", (reason, offer) => {
    expect(message({ reasons: [reason] })).toBe(`${hello} ${offer}`);
  });

  it("names the day a plan ends before anything else", () => {
    expect(
      message({
        planEndsOn: "2026-12-01",
        planReasons: ["plan_ends_within_5_days"],
      }),
    ).toBe(`${hello} Tu plan vence el mar 1 dic. ¿Te ayudo a renovarlo?`);
  });

  it("still writes on the last day of her plan", () => {
    expect(message({ planEndsOn: "2026-11-27" })).not.toBeNull();
  });

  it("says when no classes are left, and not when the server does not tell", () => {
    expect(message({ classesLeft: 0 })).toBe(
      `${hello} Ya no te quedan clases en tu plan. ¿Te ayudo a renovarlo?`,
    );
    expect(
      message({
        classesLeft: 0,
        planEndsOn: "2026-12-01",
        planReasons: ["plan_ends_within_5_days"],
      }),
    ).toContain("Ya no te quedan clases");
    expect(message({ classesLeft: undefined })).toContain("un horario");
  });

  it("does not speak of a plan to who never had one", () => {
    expect(message({ classesLeft: 0, planEndsOn: null })).toBeNull();
  });

  it("offers to renew once her plan ended, whatever the reason", () => {
    const text = `${hello} Tu plan venció el mié 18 nov. ¿Te ayudo a renovarlo?`;
    const planEndsOn = "2026-11-18";
    expect(
      message({ planEndsOn, planReasons: ["plan_expired_not_renewed"] }),
    ).toBe(text);
    expect(message({ planEndsOn, classesLeft: 0 })).toBe(text);
    expect(message({ planEndsOn, promotionsRefused: false })).toBe(text);
  });

  it("writes nothing about a plan that ended to who does not want promotions", () => {
    const marked = { promotionsRefused: true };
    expect(message({ ...marked, planEndsOn: "2026-11-18" })).toBeNull();
    expect(message(marked)).toContain("un horario");
  });

  it("reads well without a name or a sender", () => {
    expect(message({ name: " carla mendoza" }, "ana")).toMatch(
      /^Hola, Carla\. Soy Ana, de Emma Pilates Studio\. ¿/,
    );
    expect(message({ name: " " })).toMatch(/^Hola\. Soy Ana, de Emma/);
    expect(message({}, null)).toMatch(
      /^Hola, Carla\. Te escribimos de Emma Pilates Studio\. ¿/,
    );
  });
});
