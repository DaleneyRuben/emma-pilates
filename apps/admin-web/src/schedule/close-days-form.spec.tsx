import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { displayCivilDate } from "../components/form/civil-date";
import { addDays, boliviaToday } from "../lib/bolivia-time";
import { CloseDaysForm } from "./close-days-form";

const today = boliviaToday();
const from = addDays(today, 5);
const to = addDays(today, 7);
const effect = {
  closedDays: 3,
  classes: 11,
  bookings: 19,
  daysToAdd: 3,
  plansGainingDays: 41,
  evaluations: 1,
  anotherBranchOpen: false,
};

type Props = Parameters<typeof CloseDaysForm>[0];

function open(props: Partial<Props> = {}) {
  const onDatesChange = jest.fn();
  const onSubmit = jest.fn();
  const user = userEvent.setup();
  const { unmount } = render(
    <CloseDaysForm
      preview={{ status: "ready", effect }}
      busy={false}
      locked={false}
      onEdit={() => undefined}
      failure={null}
      onDatesChange={onDatesChange}
      onSubmit={onSubmit}
      {...props}
    />,
  );
  return { user, onDatesChange, onSubmit, unmount };
}
type User = ReturnType<typeof open>["user"];

const date = async (user: User, label: string, value: string) => {
  const field = screen.getByLabelText(label);
  await user.clear(field);
  await user.paste(displayCivilDate(value));
};
const dates = async (user: User, first = from, last = to) => {
  await user.click(screen.getByLabelText("Desde"));
  await date(user, "Desde", first);
  await user.click(screen.getByLabelText("Hasta"));
  await date(user, "Hasta", last);
};
const planDays = () => screen.getByLabelText("Días para los planes");
const reason = (user: User, name: string) =>
  user.selectOptions(screen.getByLabelText("Motivo"), name);

describe("«Cerrar días»", () => {
  it("says what will happen and sends the days, the reason and the plans'", async () => {
    const { user, onSubmit, onDatesChange } = open();
    await dates(user);
    await reason(user, "Bloqueos");
    expect(onDatesChange).toHaveBeenLastCalledWith({
      startsOn: from,
      endsOn: to,
    });
    expect(screen.getByText("Las clientas lo leen en su aviso.")).toBeVisible();
    expect(planDays()).toHaveDisplayValue("Sumar 3 días");
    expect(
      screen.getByText("Así nadie pierde días que ya pagó."),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Qué va a pasar" }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual([
      "Se cancelan 11 clases19 reservas vuelven a su plan",
      "41 planes ganan 3 díasEl plan que sigue también se mueve",
      "Se cancela 1 evaluación de nutriciónPuede elegir otro día",
      "Un solo aviso a cada clientaDespués te decimos a quién escribirle",
    ]);
    expect(screen.getByText("No se puede deshacer.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Cerrar 3 días" }));
    expect(onSubmit).toHaveBeenCalledWith({
      startsOn: from,
      endsOn: to,
      reason: "blockades",
      customReason: null,
      addsDays: true,
    });
  });

  it("starts without the days for a holiday, until someone chooses", async () => {
    const { user } = open({
      preview: {
        status: "ready",
        effect: { ...effect, closedDays: 1, daysToAdd: 1 },
      },
    });
    await dates(user, from, from);
    await reason(user, "Feriado");
    expect(planDays()).toHaveDisplayValue("No sumar");
    expect(screen.getByText("Los planes no ganan este día.")).toBeVisible();
    expect(screen.queryByText(/planes ganan/)).toBeNull();
    await reason(user, "Arreglos en el estudio");
    expect(planDays()).toHaveDisplayValue("Sumar 1 día");

    await user.selectOptions(planDays(), "Sumar 1 día");
    await reason(user, "Feriado");
    expect(planDays()).toHaveDisplayValue("Sumar 1 día");
  });

  it("starts without the days while another branch stays open", async () => {
    const { user, onSubmit } = open({
      preview: {
        status: "ready",
        effect: { ...effect, anotherBranchOpen: true },
      },
    });
    await dates(user);
    await reason(user, "Bloqueos");
    expect(planDays()).toHaveDisplayValue("No sumar");
    expect(screen.getByText("Los planes no ganan estos días.")).toBeVisible();
    await user.selectOptions(planDays(), "Sumar 3 días");
    await user.click(screen.getByRole("button", { name: "Cerrar 3 días" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ addsDays: true }),
    );
  });

  it("offers only the days an earlier closure did not give", async () => {
    const ready = (daysToAdd: number) => ({
      preview: {
        status: "ready" as const,
        effect: {
          ...effect,
          daysToAdd,
          plansGainingDays: daysToAdd === 0 ? 0 : 41,
        },
      },
    });
    const { user, unmount } = open(ready(1));
    await dates(user);
    expect(planDays()).toHaveDisplayValue("Sumar 1 día");
    expect(screen.getByText("41 planes ganan 1 día")).toBeVisible();
    expect(screen.getByRole("button", { name: "Cerrar 3 días" })).toBeEnabled();
    unmount();

    const again = open(ready(0));
    await dates(again.user);
    expect(planDays()).toHaveDisplayValue("No sumar");
    expect(screen.getByText("Los planes ya ganaron estos días.")).toBeVisible();
    expect(screen.queryByRole("option", { name: /^Sumar/ })).toBeNull();
  });

  it("asks for another reason in words, up to 40 letters", async () => {
    const { user, onSubmit } = open();
    await dates(user, from, from);
    expect(screen.queryByLabelText("Escribe el motivo")).toBeNull();
    await reason(user, "Otro motivo");
    const words = screen.getByLabelText("Escribe el motivo");
    expect(
      screen.getByText("Las clientas lo leen en su aviso. Hasta 40 letras."),
    ).toBeVisible();
    const close = screen.getByRole("button", { name: "Cerrar 1 día" });

    await user.click(close);
    expect(await screen.findByText("Escribe el motivo.")).toBeVisible();
    await user.click(words);
    await user.paste("a".repeat(41));
    expect(await screen.findByText("Usa hasta 40 letras.")).toBeVisible();
    await user.click(close);
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(words);
    await user.paste(" aniversario de La Paz ");
    expect(
      screen.getByText(
        "Las clientas leerán «Por aniversario de La Paz». Hasta 40 letras.",
      ),
    ).toBeVisible();
    await user.click(close);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "other",
        customReason: "aniversario de La Paz",
      }),
    );
  });

  it("closes from today and up to 30 days ahead", async () => {
    const { user, onSubmit, onDatesChange } = open();
    await reason(user, "Bloqueos");
    await dates(user, addDays(today, -1), today);
    expect(onDatesChange).toHaveBeenLastCalledWith(null);
    await user.click(screen.getByRole("button", { name: "Cerrar días" }));
    expect(await screen.findByText("Elige una fecha desde hoy.")).toBeVisible();
    await dates(user, today, addDays(today, 31));
    expect(
      await screen.findByText("Elige una fecha de los próximos 30 días."),
    ).toBeVisible();
    await dates(user, to, from);
    expect(
      await screen.findByText("Elige el mismo día o uno posterior."),
    ).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("fills «Hasta» with the first day, to close only one", async () => {
    const { user } = open();
    await user.click(screen.getByLabelText("Desde"));
    await date(user, "Desde", from);
    expect(screen.getByLabelText("Hasta")).toHaveValue(displayCivilDate(from));
  });

  it("asks for the dates and the reason", async () => {
    const { user, onSubmit } = open({ preview: { status: "none" } });
    expect(screen.queryByText("Qué va a pasar")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cerrar días" }));
    expect(await screen.findAllByText("Elige la fecha.")).not.toHaveLength(0);
    expect(screen.getAllByText("Elige el motivo.")).not.toHaveLength(0);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("forgets an error once another field settles it", async () => {
    const { user } = open();
    await reason(user, "Otro motivo");
    await user.click(screen.getByRole("button", { name: "Cerrar días" }));
    expect(await screen.findAllByText("Elige la fecha.")).toHaveLength(2);
    await user.click(screen.getByLabelText("Desde"));
    await date(user, "Desde", to);
    await reason(user, "Bloqueos");
    await reason(user, "Otro motivo");
    // Not before there was a chance to write it.
    expect(screen.queryByText("Escribe el motivo.")).toBeNull();
    await waitFor(() =>
      expect(screen.queryByText("Elige la fecha.")).toBeNull(),
    );
    expect(screen.queryByText(/^Faltan? \d/)).toBeNull();

    await date(user, "Hasta", from);
    expect(
      await screen.findByText("Elige el mismo día o uno posterior."),
    ).toBeVisible();
    await date(user, "Desde", from);
    await waitFor(() =>
      expect(
        screen.queryByText("Elige el mismo día o uno posterior."),
      ).toBeNull(),
    );
  });

  it("does not close before saying what will happen", async () => {
    const { user, onSubmit } = open({ preview: { status: "loading" } });
    await dates(user);
    await reason(user, "Bloqueos");
    expect(screen.getByText("Contando las clases…")).toBeVisible();
    const close = screen.getByRole("button", { name: "Cerrar 3 días" });
    expect(close).toBeDisabled();
    await user.click(close);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("has nothing to close on days without classes nor plans", async () => {
    const { user } = open({
      preview: {
        status: "ready",
        effect: {
          ...effect,
          classes: 0,
          bookings: 0,
          plansGainingDays: 0,
          evaluations: 0,
        },
      },
    });
    await dates(user);
    expect(screen.getByText("No hay clases en esos días.")).toBeVisible();
    expect(screen.queryByText("No se puede deshacer.")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Cerrar 3 días" }),
    ).toBeDisabled();
  });

  it("offers to count again when it could not", async () => {
    const onRetry = jest.fn();
    const { user } = open({ preview: { status: "failed", onRetry } });
    await dates(user);
    expect(
      screen.getByText("No pudimos contar las clases de esos días."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Cerrar 3 días" }),
    ).toBeDisabled();
  });

  it("shows why it could not close", () => {
    open({ failure: "No pudimos cerrar los días. Inténtalo de nuevo." });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "No pudimos cerrar los días. Inténtalo de nuevo.",
    );
  });
});
