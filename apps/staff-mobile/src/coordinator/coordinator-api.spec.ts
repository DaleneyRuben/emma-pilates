import { StaffApiError } from "../staff-api-error";
import { loggedContact } from "../test-support/usability-fixtures";
import { answering, onlyCall } from "../test-support/api-calls";
import { createCoordinatorApi } from "./coordinator-api";

// Redesign round 2 (P0C item 4): «Anotar contacto» and its «Deshacer» (E-K04, K07).
describe("Coordinator API", () => {
  it("logs a contact with its outcome, note and the alert it answers", async () => {
    const fetcher = answering(201, loggedContact());

    await expect(
      createCoordinatorApi(fetcher).logContact("client-carla", {
        outcome: "will_renew",
        note: "Pasa el lunes",
        contactAlertId: "alert-1",
      }),
    ).resolves.toEqual(loggedContact());
    expect(onlyCall(fetcher)).toEqual({
      path: "/api/v1/administrator/clients/client-carla/contacts",
      method: "POST",
      body: { outcome: "will_renew", note: "Pasa el lunes", contactAlertId: "alert-1" },
    });
  });

  it("logs a contact from her file without an alert", async () => {
    const fetcher = answering(201, loggedContact());

    await createCoordinatorApi(fetcher).logContact("client-carla", { outcome: "no_answer" });

    expect(onlyCall(fetcher).body).toEqual({ outcome: "no_answer" });
  });

  it("undoes a contact just logged", async () => {
    const fetcher = answering(204);

    await createCoordinatorApi(fetcher).undoContact("client-carla", "contact-1");

    expect(onlyCall(fetcher)).toMatchObject({
      path: "/api/v1/administrator/clients/client-carla/contacts/contact-1",
      method: "DELETE",
    });
  });

  it("keeps the problem code of a refused contact", async () => {
    const fetcher = answering(404, { code: "client_not_found", status: 404 });

    await expect(
      createCoordinatorApi(fetcher).undoContact("client-carla", "contact-1"),
    ).rejects.toEqual(new StaffApiError(404, "client_not_found"));
  });
});
