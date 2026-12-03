import type { NotificationDto } from "@pilates/api-contracts";
import { render } from "@testing-library/react-native";

import { NotificationEntries } from "./notification-entries";
import { groupNotifications } from "./notification-groups";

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
    expect(screen.getByText("Te pagamos Bs 2.340 por octubre.")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByText("2 clases asignadas")).toHaveStyle({ fontSize: 16 });
  });
});
