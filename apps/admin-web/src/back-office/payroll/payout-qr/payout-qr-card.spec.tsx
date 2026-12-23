import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PayoutQrCard } from "./payout-qr-card";

const imageUrl = "/api/v1/administrator/payout-qrs/qr-1/image";

// FIX-072; owner, 2026-11-28 (RW-sueldos-registrar-qr, RW-sueldos-registrar):
// what Administration sees of a person's payout QR when it approves or
// registers her salary. A QR has no last valid day; a reported problem hides it.
describe("PayoutQrCard", () => {
  it("draws a QR whole with Ampliar, Guardar QR and no last day", async () => {
    const user = userEvent.setup();
    const onReport = jest.fn();
    render(
      <PayoutQrCard
        onReport={onReport}
        qr={{ kind: "available", imageUrl }}
        staffName="Daniela Ortiz"
      />,
    );

    const image = screen.getByRole("img", {
      name: "QR de cobro de Daniela Ortiz",
    });
    expect(image).toHaveAttribute("src", `${imageUrl}?variant=readable`);
    expect(screen.queryByText(/Vale hasta/)).not.toBeInTheDocument();
    expect(screen.queryByText("Vence pronto")).not.toBeInTheDocument();
    const save = screen.getByRole("link", { name: "Guardar QR" });
    expect(save).toHaveAttribute("download", "qr-cobro-daniela-ortiz.jpg");

    await user.click(
      screen.getByRole("button", {
        name: "Avisar que el QR tiene un problema",
      }),
    );
    expect(onReport).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Ampliar" }));
    const dialog = screen.getByRole("dialog", {
      name: "QR de cobro de Daniela Ortiz",
    });
    expect(dialog).not.toHaveTextContent(/Vale hasta/);
  });

  it("says when the person has not uploaded a QR yet", () => {
    render(<PayoutQrCard qr={null} staffName="Daniela Ortiz" />);

    expect(screen.getByText("Sin QR de cobro.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Daniela todavía no subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de cobro.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("never draws a QR with a reported problem, and says what was reported", () => {
    const { rerender } = render(
      <PayoutQrCard
        qr={{
          kind: "flagged",
          reportedAt: "2026-11-28T15:00:00.000Z",
          reason: "No se puede leer, la imagen está borrosa.",
        }}
        staffName="Daniela Ortiz"
      />,
    );

    expect(
      screen.getByText("Le avisaste que su QR tiene un problema."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Se lo avisaste a Daniela el sáb 28 nov: «No se puede leer, la imagen está borrosa.» No mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece aquí.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Guardar QR" }),
    ).not.toBeInTheDocument();

    rerender(
      <PayoutQrCard
        qr={{
          kind: "flagged",
          reportedAt: "2026-11-28T15:00:00.000Z",
          reason: null,
        }}
        staffName="Daniela Ortiz"
      />,
    );
    expect(
      screen.getByText(
        "Se lo avisaste a Daniela el sáb 28 nov. No mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece aquí.",
      ),
    ).toBeInTheDocument();
  });
});
