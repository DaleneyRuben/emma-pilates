import { checkEmailLayout } from "./check-email-layout";

describe("checkEmailLayout", () => {
  it("leaves the button at a phone's foot", () => {
    expect(checkEmailLayout({ height: 844, insetTop: 47, width: 390 })).toMatchObject({
      drawing: 342,
      footBottom: 36,
      look: { title: "titulo-42" },
      side: 24,
      tablet: false,
    });
  });

  it("draws the email smaller at 320 pt", () => {
    expect(checkEmailLayout({ height: 568, insetTop: 20, width: 320 })).toMatchObject({
      contentTop: 86,
      drawing: 264,
      footBottom: 20,
      look: { title: "titulo-36" },
      side: 20,
      titleTop: 10,
    });
  });

  it("centres a 520 pt column on an upright tablet", () => {
    expect(checkEmailLayout({ height: 1280, insetTop: 24, width: 800 })).toMatchObject({
      contentTop: 180,
      drawing: 480,
      look: { email: "correo-21", title: "bienvenida-58" },
      lying: false,
      side: 140,
    });
  });

  it("sets the email beside its words on a tablet held sideways", () => {
    expect(checkEmailLayout({ height: 834, insetTop: 24, width: 1194 })).toMatchObject({
      drawing: 480,
      lying: true,
    });
  });
});
