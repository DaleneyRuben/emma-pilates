import { answering, onlyCall } from "../test-support/api-calls";
import { AdministratorApiError, createAdministratorApi } from "./administrator-api";

// Redesign round 2 (P0C item 4): the Administrator's and Coordinator's new decisions.
describe("Administrator API, round two", () => {
  it("approves and rejects a Nutritionist's days off (E-D44)", async () => {
    const approved = answering(204);
    await createAdministratorApi(approved).approveDaysOff("day-off-1");
    expect(onlyCall(approved)).toMatchObject({
      path: "/api/v1/administrator/days-off/day-off-1/approve",
      method: "POST",
    });

    const rejected = answering(204);
    await createAdministratorApi(rejected).rejectDaysOff("day-off-1", "Semana de inscripciones");
    expect(onlyCall(rejected)).toEqual({
      path: "/api/v1/administrator/days-off/day-off-1/reject",
      method: "POST",
      body: { reason: "Semana de inscripciones" },
    });
  });

  it("answers and reopens an attendance review (E-D41a)", async () => {
    const answered = answering(204);
    await createAdministratorApi(answered).answerAttendanceReview("review-1", "nobody_attended");
    expect(onlyCall(answered)).toEqual({
      path: "/api/v1/administrator/attendance-reviews/review-1/answer",
      method: "POST",
      body: { answer: "nobody_attended" },
    });

    const reopened = answering(204);
    await createAdministratorApi(reopened).reopenAttendanceReview("review-1");
    expect(onlyCall(reopened)).toMatchObject({
      path: "/api/v1/administrator/attendance-reviews/review-1/reopen",
      method: "POST",
    });
  });

  it("releases or cancels an evaluation (E-H15)", async () => {
    const fetcher = answering(204);

    await createAdministratorApi(fetcher).cancelEvaluation("evaluation-1");

    expect(onlyCall(fetcher)).toMatchObject({
      path: "/api/v1/administrator/evaluations/evaluation-1",
      method: "DELETE",
    });
  });

  it("keeps the problem code of a refused decision", async () => {
    const fetcher = answering(409, { code: "day_off_already_decided", status: 409 });

    const refusal = createAdministratorApi(fetcher).approveDaysOff("day-off-1");

    await expect(refusal).rejects.toBeInstanceOf(AdministratorApiError);
    await expect(refusal).rejects.toEqual(
      expect.objectContaining({ code: "day_off_already_decided" }),
    );
  });
});
