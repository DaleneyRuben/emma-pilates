import type { NotificationDto } from "@pilates/api-contracts";
import { fireEvent, render } from "@testing-library/react-native";

import { StyleSheet } from "react-native";

import { DeniedNotice, NotificationEntries } from "./notification-entries";
import { groupNotifications } from "./notification-groups";

jest.mock("@pilates/mobile-core", () => ({
  ...jest.requireActual<object>("@pilates/mobile-core"),
  usePushNotifications: () => ({ openSettings: jest.fn(), permissionStatus: "denied" }),
}));

const now = new Date("2026-11-27T12:00:00.000Z");

const notice = (id: string, type: string, message: string): NotificationDto =>
  ({
    id,
    category: "announcement",
    type,
    title: "Aviso",
    message,
    destinationType: null,
    destinationId: null,
    createdAt: "2026-11-27T11:00:00.000Z",
    readAt: null,
  }) as unknown as NotificationDto;

const items = [
  notice("a1", "session_assigned", "Se te asignó una clase: Reformer Pilates."),
  notice("a2", "session_assigned", "Se te asignó una clase: Mat Pilates."),
  notice("p1", "salary_paid", "Te pagamos Bs 2.340 por octubre."),
];

const renderEntries = () =>
  render(<NotificationEntries entries={groupNotifications(items)} now={now} onOpen={jest.fn()} />);

describe("NotificationEntries", () => {
  // Audit SE-06 (E-F06): 40 pt discs with 20 pt glyphs; a lone notice reads
  // 14/600 while a group label stays 16/600.
  it("draws 40 pt discs and a lone notice in compacto-600", async () => {
    const screen = await renderEntries();

    for (const disc of screen.getAllByTestId("plain-row-disc")) {
      expect(disc).toHaveStyle({ borderRadius: 20, height: 40, width: 40 });
    }
    expect(screen.getByText("Aviso")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getByText("2 clases asignadas")).toHaveStyle({ fontSize: 16 });
  });

  // Audit SE-08 (E-F06b, E-F20): an opened group's notices and «Ver todos los
  // comentarios» line up under the group label.
  it("indents an opened group's notices to the label's x", async () => {
    const screen = await renderEntries();

    await fireEvent.press(screen.getByTestId("notification-group-session_assigned"));

    const row = StyleSheet.flatten(screen.getByTestId("notification-row-a1").props.style);
    // 40 disc + 12 gap.
    expect(row.paddingLeft).toBe(52);
    expect(screen.getByText("Se te asignó una clase: Mat Pilates.")).toHaveStyle({ fontSize: 14 });
  });

  it("indents «Ver todos los comentarios» with the notices", async () => {
    const comments = [
      notice("f1", "feedback_received", "Lucía escribió desde la app."),
      notice("f2", "feedback_received", "Valeria escribió desde la app."),
    ];
    const screen = await render(
      <NotificationEntries
        entries={groupNotifications(comments)}
        now={now}
        onOpen={jest.fn()}
        onSeeAllComments={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByTestId("notification-group-feedback_received"));

    expect(screen.getByTestId("see-all-comments")).toHaveStyle({ paddingLeft: 52 });
  });

  // E-F06b: an opened group says «1 sin leer» with no time.
  it("drops the time from an opened group's line", async () => {
    const screen = await renderEntries();
    expect(screen.getByText(/^2 sin leer · /)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("notification-group-session_assigned"));

    expect(screen.getByText("2 sin leer")).toBeOnTheScreen();
  });

  it("reads a decided day off by its title and days (E-F06d)", async () => {
    const dayOff = {
      ...notice("d1", "day_off_approved", "Tus días libres del 14 al 16 dic están aprobados."),
      title: "Días libres aprobados",
    };
    const screen = await render(
      <NotificationEntries entries={groupNotifications([dayOff])} now={now} onOpen={jest.fn()} />,
    );

    expect(screen.getByText("Días libres aprobados")).toBeOnTheScreen();
    expect(screen.getByText("14 al 16 dic")).toBeOnTheScreen();
    // R10: the moment stands on its own line under both.
    expect(screen.getByText("Hace 1 hora")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Días libres aprobados. 14 al 16 dic, sin leer" }),
    ).toBeOnTheScreen();
  });

  // E-F06a: one short line and «Abrir Ajustes».
  it("says notifications are off in one line", async () => {
    const screen = await render(<DeniedNotice />);

    expect(screen.getByText("Las notificaciones están desactivadas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Abrir Ajustes" })).toBeOnTheScreen();
  });
});
