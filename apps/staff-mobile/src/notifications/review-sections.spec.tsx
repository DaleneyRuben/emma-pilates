import type { NotificationDto } from "@pilates/api-contracts";
import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { ReviewSections } from "./review-sections";

const now = new Date("2026-11-27T12:00:00.000Z");

const receipt = (id: string, outcome: "pending" | "approved", clientName: string) =>
  ({
    id,
    category: "subscription_payment",
    type: "payment_submitted",
    title: "Comprobante por revisar",
    message: "Tienes un comprobante de pago pendiente de revisión.",
    destinationType: "payment",
    destinationId: id,
    createdAt: "2026-11-27T11:00:00.000Z",
    readAt: null,
    feedback: null,
    review: {
      subject: "payment",
      clientName,
      planName: "Paquete de 8 clases",
      amountCentavos: 47_600,
      startsOn: null,
      endsOn: null,
      outcome,
      decidedByName: outcome === "pending" ? null : "Patricia Rojas",
      decidedAt: outcome === "pending" ? null : "2026-11-27T11:30:00.000Z",
    },
  }) as unknown as NotificationDto;

// Audit SE-07 (E-F07): a full rule between rows only, none under a heading.
describe("ReviewSections", () => {
  it("draws full lines between rows and none under the headings", async () => {
    const screen = await render(
      <ReviewSections
        decided={[receipt("d1", "approved", "Valeria Quiroga"), receipt("d2", "approved", "Ana")]}
        now={now}
        onOpen={jest.fn()}
        onRemove={jest.fn()}
        pending={[
          receipt("p1", "pending", "Mariana Peña"),
          receipt("p2", "pending", "Sofía Guzmán"),
          receipt("p3", "pending", "Fabiola Torrez"),
        ]}
      />,
    );

    for (const [section, rules] of [
      ["review-pending", 2],
      ["review-decided", 1],
    ] as const) {
      const hairlines = within(screen.getByTestId(section)).getAllByTestId("row-hairline");
      expect(hairlines).toHaveLength(rules);
      for (const hairline of hairlines) {
        expect(StyleSheet.flatten(hairline.props.style)).toMatchObject({
          backgroundColor: "#DABDB8",
          height: 1,
        });
        expect(StyleSheet.flatten(hairline.props.style)).not.toHaveProperty("marginHorizontal");
      }
    }
    // 344u: «Ya revisados» shares the last line of «Por revisar».
    expect(screen.getByTestId("review-decided")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    const row = screen.getByRole("button", { name: /Mariana Peña/ });
    expect(StyleSheet.flatten(row.props.style).borderTopWidth).toBeUndefined();
  });
});
