// Seeds what the Client journeys need that Maestro's own scripts cannot send
// (a binary image upload). Run it with the API and the worker up, on the
// fixtures database, before the suite; running it again changes nothing:
//
//   API_URL=http://127.0.0.1:3100 node .maestro/seed.mjs
//
// - Two published Promotions, for home-plan-and-notifications.yaml.
// - Emma Vargas's photo, for trainer-face.yaml.
import {
  call,
  idempotent,
  login,
  uploadImage,
} from "../../staff-mobile/.maestro/scripts/seed-api.mjs";

const day = 24 * 60 * 60_000;
const boliviaOffset = -4 * 60 * 60_000;
const civilDate = (instant) => new Date(instant + boliviaOffset).toISOString().slice(0, 10);

async function publishPromotions() {
  const token = await login("paola.mendoza@example.com");
  const existing = await call("GET", "/administrator/promotions", { token });
  const published = new Set(
    existing.filter(({ publishedAt }) => publishedAt !== null).map(({ headline }) => headline),
  );
  const promotions = [
    ["Nueva sala de Reformer en Urubó", 0xd8],
    ["Clases de Barre los sábados", 0x93],
  ];
  for (const [headline, shade] of promotions) {
    if (published.has(headline)) continue;
    const imageAssetId = await uploadImage(token, "promotion", { width: 1600, height: 900, shade });
    const promotion = await call("POST", "/administrator/promotions", {
      token,
      body: {
        headline,
        description: "Promoción de prueba.",
        displayStartsOn: civilDate(Date.now()),
        displayEndsOn: civilDate(Date.now() + 30 * day),
        imageAssetId,
      },
      headers: idempotent(),
    });
    await call("POST", `/administrator/promotions/${promotion.id}/publish`, {
      token,
      headers: idempotent(),
    });
    console.log(`published «${headline}»`);
  }
}

async function setTrainerPhoto() {
  const token = await login("emma.vargas@example.com");
  const imageAssetId = await uploadImage(token, "profile_photo", { width: 640, height: 640 });
  await call("PUT", "/staff-members/current/photo", { token, body: { imageAssetId } });
  console.log("photo set for Emma Vargas");
}

await publishPromotions();
await setTrainerPhoto();
