// Seeds what a Client journey needs through the API (Maestro runScript,
// GraalJS: no imports, no async). Run with env API_URL, PASSWORD and SEED:
// - "full-session": a one-seat Reformer Session tomorrow at Centro, booked by
//   Valeria, for the Waitlist journey.
// - "reschedule": Lucía's booking on a Session starting in about 15 minutes
//   (inside the 2 h 30 cancellation window, so 05 offers «Reprogramar») and
//   a later Session the same day to move it to.
// - "late-cancel": Lucía's booking on a Session starting in about 10 minutes.
//   The Minimum Bookings check is due 3 h before a class and cancels one with
//   fewer than two bookings (AFT-019), so new Clients (invited by Camila, with
//   a cash Plan) fill these Sessions up to two.
// - "studio-cancellations": two notifications for Lucía, an Evaluation and a
//   class cancelled by the studio.
// - "campaign": a one-class campaign «Inicio de año» for every active Client
//   (FIX-064), so Mi plan shows «Clases extra: … · …».
// - "studio-contact": Centro's Google Maps link and two WhatsApp numbers, one
//   labelled «Recepción», for «El estudio» (follow-up 332, C29).
// Writes output.sessionId, output.targetId, output.targetTime (HH:MM) and
// output.date (YYYY-MM-DD), both in Bolivia, for the flow's selectors.

var api = API_URL.replace(/\/$/, "") + "/api/v1";
var minute = 60 * 1000;
var boliviaOffset = -4 * 60 * minute;

function request(method, path, token, body, headers) {
  var allHeaders = { "Content-Type": "application/json" };
  if (token) allHeaders.Authorization = "Bearer " + token;
  for (var name in headers || {}) allHeaders[name] = headers[name];
  var options = { headers: allHeaders };
  if (body !== undefined) options.body = JSON.stringify(body);
  var response = http.request(api + path, Object.assign({ method: method }, options));
  return {
    ok: response.ok,
    status: response.status,
    data: response.body ? json(response.body) : null,
  };
}

function must(result, what) {
  if (!result.ok)
    throw new Error(what + " failed: " + result.status + " " + JSON.stringify(result.data));
  return result.data;
}

function login(email) {
  return must(
    request("POST", "/authentication-sessions", null, { email: email, password: PASSWORD }),
    "login " + email,
  ).credential;
}

function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    var r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function boliviaDate(instant) {
  return new Date(instant.getTime() + boliviaOffset).toISOString().slice(0, 10);
}

function find(list, name) {
  for (var i = 0; i < list.length; i += 1) if (list[i].name === name) return list[i];
  throw new Error("no " + name);
}

var admin = login("paola.mendoza@example.com");
var centro = find(must(request("GET", "/branches", admin), "branches"), "Centro");
var reformer = find(must(request("GET", "/class-types", admin), "class types"), "Reformer Pilates");
var staff = must(request("GET", "/administrator/staff-members", admin), "staff").items;
var trainers = [find(staff, "Emma Vargas"), find(staff, "Daniela Ortiz")];

// The first free start from `from`, stepping 15 minutes, with either Trainer:
// a fixture Session at Centro or the Trainer's own may already hold a slot.
function createSession(from, minutes, capacity) {
  for (var step = 0; step < 24; step += 1) {
    var startsAt = new Date(from.getTime() + step * 15 * minute);
    for (var t = 0; t < trainers.length; t += 1) {
      var created = request("POST", "/administrator/sessions", admin, {
        branchId: centro.id,
        classTypeId: reformer.id,
        trainerStaffMemberId: trainers[t].id,
        startsAt: startsAt.toISOString(),
        durationMinutes: minutes,
        capacity: capacity,
      });
      if (created.ok) return created.data;
    }
  }
  throw new Error("no free Centro slot after " + from.toISOString());
}

function book(token, sessionId) {
  return must(
    request(
      "POST",
      "/sessions/" + sessionId + "/bookings",
      token,
      {},
      { "Idempotency-Key": uuid() },
    ),
    "booking",
  );
}

// A Client invited and sold a cash Plan by the Assistant; returns her id.
function newClient(assistant, label) {
  var stamp = Date.now();
  var invited = must(
    request("POST", "/assistant/client-invitations", assistant, {
      name: "Clienta " + label + " " + stamp,
      email: "clienta." + label.toLowerCase() + "." + stamp + "@example.com",
    }),
    "invitation",
  );
  var plans = must(request("GET", "/plans", assistant), "plans");
  must(
    request(
      "POST",
      "/assistant/clients/" + invited.clientId + "/cash-payments",
      assistant,
      { planId: find(plans, "Paquete de 8 clases").id, branchId: centro.id },
      { "Idempotency-Key": uuid() },
    ),
    "cash sale",
  );
  return invited.clientId;
}

function bookFor(assistant, clientId, sessionId) {
  must(
    request(
      "POST",
      "/sessions/" + sessionId + "/bookings",
      assistant,
      { clientId: clientId },
      { "Idempotency-Key": uuid() },
    ),
    "booking for a Client",
  );
}

function roundedUp(instant, minutes) {
  var step = minutes * minute;
  return new Date(Math.ceil(instant.getTime() / step) * step);
}

if (SEED === "full-session") {
  // Tomorrow at 05:00 in Bolivia, before the fixtures' first class.
  var tomorrow = boliviaDate(new Date(Date.now() + 24 * 60 * minute));
  var full = createSession(new Date(tomorrow + "T05:00:00-04:00"), 50, 1);
  book(login("valeria@example.com"), full.id);
  output.sessionId = full.id;
  output.date = tomorrow;
} else if (SEED === "reschedule") {
  // Every login and Client first: the worker sweeps the Minimum Bookings
  // check every minute, so each Session gets its two bookings right away.
  var camila = login("camila.rojas@example.com");
  var lucia = login("lucia@example.com");
  var companions = [newClient(camila, "Uno"), newClient(camila, "Dos")];
  // Ten-minute classes keep both on the same day until about 23:15.
  var source = createSession(roundedUp(new Date(Date.now() + 15 * minute), 5), 10, undefined);
  book(lucia, source.id);
  bookFor(camila, companions[0], source.id);
  var target = createSession(
    new Date(new Date(source.endsAt).getTime() + 5 * minute),
    10,
    undefined,
  );
  bookFor(camila, companions[0], target.id);
  bookFor(camila, companions[1], target.id);
  if (boliviaDate(new Date(source.startsAt)) !== boliviaDate(new Date(target.startsAt))) {
    throw new Error("too late in the day: the two Sessions fall on different days");
  }
  output.sessionId = source.id;
  output.targetId = target.id;
  output.targetTime = new Date(new Date(target.startsAt).getTime() + boliviaOffset)
    .toISOString()
    .slice(11, 16);
  output.date = boliviaDate(new Date(source.startsAt));
} else if (SEED === "late-cancel") {
  // Logins and the second Client first, as in "reschedule".
  var assistant = login("camila.rojas@example.com");
  var booker = login("lucia@example.com");
  var second = newClient(assistant, "Tarde");
  var late = createSession(roundedUp(new Date(Date.now() + 10 * minute), 5), 10, undefined);
  book(booker, late.id);
  bookFor(assistant, second, late.id);
  output.sessionId = late.id;
  output.date = boliviaDate(new Date(late.startsAt));
} else if (SEED === "studio-cancellations") {
  var client = login("lucia@example.com");
  var days = must(request("GET", "/evaluation-slots", client), "evaluation slots").days;
  var slot = null;
  for (var d = 0; d < days.length && slot === null; d += 1)
    for (var n = 0; n < days[d].slots.length && slot === null; n += 1)
      if (days[d].slots[n].bookable && !days[d].slots[n].included) slot = days[d].slots[n];
  if (slot === null) throw new Error("no paid Evaluation slot for Lucía");
  var evaluation = must(
    request(
      "POST",
      "/evaluation-slots/" + slot.id + "/evaluation-payments",
      client,
      {},
      { "Idempotency-Key": uuid() },
    ),
    "evaluation",
  );
  must(
    request("DELETE", "/administrator/evaluations/" + evaluation.id, admin),
    "evaluation cancellation",
  );
  var nextDay = boliviaDate(new Date(Date.now() + 24 * 60 * minute));
  var cancelled = createSession(new Date(nextDay + "T05:00:00-04:00"), 50, undefined);
  book(client, cancelled.id);
  // Maestro refuses a POST without a body.
  must(
    request("POST", "/administrator/sessions/" + cancelled.id + "/cancel", admin, {}),
    "class cancellation",
  );
} else if (SEED === "studio-contact") {
  must(
    request("PUT", "/administrator/branches/" + centro.id, admin, {
      name: centro.name,
      address: centro.address,
      mapsUrl: "https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic",
      whatsappNumbers: [
        { phone: "+59169041516", label: null },
        { phone: "+59170000002", label: "Recepción" },
      ],
    }),
    "branch contact",
  );
} else if (SEED === "campaign") {
  must(
    request(
      "POST",
      "/administrator/campaigns",
      admin,
      { name: "Inicio de año", classes: 1 },
      { "Idempotency-Key": uuid() },
    ),
    "campaign",
  );
} else {
  throw new Error("unknown SEED " + SEED);
}
