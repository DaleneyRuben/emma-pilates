// Runs one app's journeys on one device and prints, per flow, pass or fail
// and its minutes; exits 1 when any fails. Node, no dependencies.
//
//   DEVICE=<udid or serial> APP_ID=com.emmapilates.client PASSWORD=<fixtures password> \
//   API_URL=http://127.0.0.1:3100 [APP_LINK=<development build link>] \
//     node apps/staff-mobile/.maestro/scripts/run-flows.mjs <client|staff> [flow ...] [-- <maestro args>]
//
// With no flow named it runs config.yaml's flowsOrder, minus the flows that
// need data no API can create, which it lists as not run; name one to run it,
// with what it needs after «--» (-- -e PAYMENT_ID=...). A flow that fails does
// not stop the others. Leave APP_LINK out for a release build.
//
// Start from a freshly rebuilt fixtures database for each app, with the API
// and the worker up and one photo on the device (Test 19): this script never
// resets a database. It runs seed.mjs itself; SKIP_SEED=1 leaves that out, to
// repeat a flow on a database already seeded. Logs and screenshots go to
// OUTPUT, or to a new temporary folder.
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const backDated = "needs a database with a back-dated row (see its header)";
const suites = {
  client: {
    manual: { "fix227-expired-qr": backDated },
    seeds: [{ args: [], flows: ["home-plan-and-notifications", "trainer-face"], first: true }],
  },
  staff: {
    manual: {
      "fix006-late-freeze": backDated,
      "fix227-expired-confirm": backDated,
      "fix227-reject": "needs -e PAYMENT_ID of a Client's pending transfer",
    },
    seeds: [
      // First of all, so that the seeded class has ended by trainer-attendance.
      {
        args: [],
        flows: ["administrator-review-payments", "trainer-attendance"],
        first: true,
      },
      { args: ["evaluations"], flows: ["fix003-confirm", "fix003-reject"], first: false },
    ],
  },
};

const fail = (message) => {
  console.error(message);
  process.exit(2);
};

const argv = process.argv.slice(2);
const split = argv.includes("--") ? argv.indexOf("--") : argv.length;
const [app, ...named] = argv.slice(0, split);
const maestroArgs = argv.slice(split + 1);
const suite = Object.hasOwn(suites, app ?? "") ? suites[app] : fail("usage: client or staff first");
const { DEVICE, APP_ID, PASSWORD, API_URL, APP_LINK, OUTPUT, SKIP_SEED } = process.env;
for (const [name, value] of Object.entries({ DEVICE, APP_ID, PASSWORD, API_URL }))
  if (!value) fail(`${name} is missing`);

const folder = resolve(import.meta.dirname, `../../../${app}-mobile/.maestro`);
const config = readFileSync(join(folder, "config.yaml"), "utf8");
const order = [...config.split("flowsOrder:")[1].matchAll(/^ +- (\S+)$/gm)].map(([, flow]) => flow);
for (const flow of named)
  if (!order.includes(flow)) fail(`no flow ${flow} in ${app}'s config.yaml`);
const chosen = named.length > 0 ? named : order.filter((flow) => !(flow in suite.manual));
const output = OUTPUT ? resolve(OUTPUT) : mkdtempSync(join(tmpdir(), `maestro-${app}-`));
mkdirSync(output, { recursive: true });

const seed = ({ args }) => {
  const { status } = spawnSync(process.execPath, [join(folder, "seed.mjs"), ...args], {
    env: process.env,
    stdio: "inherit",
  });
  if (status !== 0) console.log(`FAIL seed.mjs ${args.join(" ")}`);
  return status === 0;
};

const run = (flow) => {
  const log = join(output, `${flow}.log`);
  const file = openSync(log, "w");
  const env = { APP_ID, PASSWORD, API_URL, ...(APP_LINK ? { APP_LINK } : {}) };
  const started = Date.now();
  const { error, status } = spawnSync(
    "maestro",
    [
      ...["--device", DEVICE, "test", "--test-output-dir", join(output, flow)],
      ...Object.entries(env).flatMap(([name, value]) => ["-e", `${name}=${value}`]),
      ...maestroArgs,
      join(folder, `${flow}.yaml`),
    ],
    { cwd: output, stdio: ["ignore", file, file] },
  );
  closeSync(file);
  if (error) fail(`maestro did not start: ${error.message}`);
  const minutes = ((Date.now() - started) / 60_000).toFixed(1);
  console.log(`${status === 0 ? "PASS" : "FAIL"} ${flow} ${minutes} min`);
  if (status !== 0) console.log(`     ${log}`);
  return status === 0;
};

const wanted = SKIP_SEED
  ? []
  : suite.seeds.filter(({ flows }) => flows.some((f) => chosen.includes(f)));
let failures = wanted.filter(({ first }) => first).filter((part) => !seed(part)).length;
const later = wanted.filter(({ first }) => !first);
for (const flow of chosen) {
  const due = later.findIndex(({ flows }) => flows.includes(flow));
  if (due >= 0 && !seed(later.splice(due, 1)[0])) failures += 1;
  if (!run(flow)) failures += 1;
}
if (named.length === 0)
  for (const [flow, reason] of Object.entries(suite.manual))
    console.log(`NOT RUN ${flow}: ${reason}`);
console.log(`${failures === 0 ? "All passed" : `${failures} failed`} · ${output}`);
process.exit(failures === 0 ? 0 : 1);
