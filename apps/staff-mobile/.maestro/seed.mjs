// Seeds what the Staff journeys need that Maestro's own scripts cannot send
// (a binary receipt upload) or must not wait for (a finished class). Run it
// once against a fresh fixtures database, with the API and the worker up,
// before the suite (Test 19):
//
//   API_URL=http://127.0.0.1:3100 node .maestro/seed.mjs
//
// - Mariana (no Plan yet) and Sofía (expired Plan) each buy
//   the 8-class Plan by transfer and send a receipt, for
//   administrator-review-payments.yaml to confirm one and reject the other.
//   A Client whose Plan is still active cannot buy, so this needs the
//   fixtures as they ship, not a database the Client suite has used.
// - A five-minute Reformer Session for Emma at Centro starting in about two
//   minutes, booked by Lucía and Valeria (with one booking the worker cancels
//   it under the minimum), for trainer-attendance.yaml; it has ended by the
//   time the suite reaches that flow.
import { call, idempotent, login, uploadImage } from "./scripts/seed-api.mjs";

const minute = 60_000;
const receiptSize = { width: 240, height: 320 };

async function sendTransfer(email) {
  const token = await login(email);
  const plans = await call("GET", "/plans", { token });
  const plan = plans.find((candidate) => candidate.name === "Paquete de 8 clases");
  const intent = await call("POST", "/purchase-intents", {
    token,
    body: { planId: plan.id },
    headers: idempotent(),
  });
  const imageAssetId = await uploadImage(token, "transfer_receipt", receiptSize);
  await call("POST", `/purchase-intents/${intent.id}/receipt`, {
    token,
    body: { imageAssetId },
    headers: idempotent(),
  });
  await call("POST", `/purchase-intents/${intent.id}/submit`, { token, headers: idempotent() });
  console.log(`transfer in review for ${email}`);
}

async function seedFinishedSession() {
  const admin = await login("paola.mendoza@example.com");
  const branches = await call("GET", "/branches", { token: admin });
  const classTypes = await call("GET", "/class-types", { token: admin });
  const { items: staff } = await call("GET", "/administrator/staff-members", { token: admin });
  const centro = branches.find((branch) => branch.name === "Centro");
  const reformer = classTypes.find((classType) => classType.name === "Reformer Pilates");
  const emma = staff.find((member) => member.name === "Emma Vargas");
  const clients = [await login("lucia@example.com"), await login("valeria@example.com")];
  const from = Math.ceil((Date.now() + 2 * minute) / minute) * minute;
  // Another class at Centro or Emma's own may hold the slot: step 10 minutes.
  for (let step = 0; step < 12; step += 1) {
    const startsAt = new Date(from + step * 10 * minute).toISOString();
    try {
      const session = await call("POST", "/administrator/sessions", {
        token: admin,
        body: {
          branchId: centro.id,
          classTypeId: reformer.id,
          trainerStaffMemberId: emma.id,
          startsAt,
          durationMinutes: 5,
        },
      });
      for (const token of clients)
        await call("POST", `/sessions/${session.id}/bookings`, {
          token,
          body: {},
          headers: idempotent(),
        });
      console.log(`finished Session for Emma at ${startsAt}, ends five minutes later`);
      return;
    } catch (error) {
      if (step === 11) throw error;
    }
  }
}

await sendTransfer("mariana@example.com");
await sendTransfer("sofia@example.com");
await seedFinishedSession();
