# Follow-up 338b: «Muy pronto», Opción 2 with the «Avísame» flow

Written 2026-12-17 for the canvas «Follow-up 338b · Muy pronto, Opción 2 con «Avísame» (clienta)».

**The owner picked Opción 2 «Bienvenida» of [338a](./338a-coming-soon-three-options.md).** From here on, read this follow-up for Opción 2, which corrects it. Opción 1 and Opción 3 are dropped. Their boards stay on the 338a canvas and are never exported.

## Targets

**Client phone** (`design/client/phone/`, 390 × 844):

| Board | Screen |
| --- | --- |
| `C08m-elige-tu-plan` | Elige tu plan |
| `C08m3-elige-tu-plan-agrega-tu-celular` | Elige tu plan with the «Agrega tu celular» sheet (new) |
| `C08m4-elige-tu-plan-permiso-notificaciones` | Elige tu plan with the notifications offer (new) |
| `C08m2-elige-tu-plan-te-avisaremos` | Elige tu plan after «Avísame» |
| `C02m-inicio` | Inicio |
| `C02m2-inicio-te-avisaremos` | Inicio after «Avísame» |
| `C12v-mi-plan` | Mi plan |
| `C03s-reservar` | Reservar |
| `C19p-notificaciones-empezo-la-preventa` | Notificaciones with the preventa notice (new) |

**Client tablet** (`design/client/tablet/`): the twin of each phone board above (`08Tm`, `08Tm3`, `08Tm4`, `08Tm2`, `02Tm`, `02Tm2`, `12Tv`, `03Ts`, `19Tp`), each in three frames:

- iPad portrait, 834 × 1194
- iPad landscape (`…-horizontal`), 1194 × 834
- Android tablet (`…-android`), 800 × 1280

**Admin web** (`design/web/`): `RW-clientas-avisame` (laptop 1440) and `RW-clientas-avisame-cel` (390). Both are new.

**What stays the same.** The rule of 338a still applies: these boards replace the regular screens only while the studio has **no visible Plan**. No existing board changes.

## 1. The copy decided by the owner

- **Class types.** The first row of «Esto es lo que vas a encontrar:» reads «Reformer, Mat, Barre, Prenatal y 60+». It replaces «Reformer, Cadillac y Mat». These are the exact names: no «Pilates» suffix and no Cadillac. None of these boards says Cadillac or «Mat Pilates».
- **Button.** «Avísame cuando empiece la preventa» replaces every «Avísame cuando abra la preventa».
- **Confirmation.** «Te avisaremos cuando empiece la preventa.» replaces «Listo. Te avisaremos con una notificación.». It uses the same neutral notice with the check icon (`C04e`).
- **Title.** «Muy pronto abrimos Emma Pilates Studio» is unchanged.

## 2. The «Avísame» flow

1. **She taps «Avísame cuando empiece la preventa».** The app saves her request at once, before any sheet opens.
2. **No valid mobile.** The «Agrega tu celular» sheet of `C02h` opens, exactly as exported (`PhonePromptSheet`, `apps/client-mobile/src/home/phone-prompt.tsx`, follow-up 254), over the welcome page (`C08m3`).
   - It keeps the same copy: «El estudio te escribe por WhatsApp si cambia una clase o hay un aviso de tu plan.»
   - Its ✕ is «Ahora no». Closing the sheet keeps her request; it only leaves the mobile empty.
   - «Revisa tu celular» (`C02h2`) and the saving error (`C02h3`) apply as they are, and are not redrawn here.
3. **Notifications never allowed.** The in-app offer opens, the same sheet as `C11n` (`C08m4`).
   - It reads «Te avisamos cuando empiece la preventa» with a solid «Activar notificaciones» and a ✕.
   - «Activar notificaciones» opens the system's own permission prompt, which is not drawn, as on `C04n` and `C11n`.
   - Whatever she answers, her request stays saved.
   - If she already allowed notifications, this step is skipped. If she denied them before, the system cannot ask again, so the step is skipped too.
4. **Confirmation** (`C08m2`): «Te avisaremos cuando empiece la preventa.» in place of the button.
   - Inicio (`C02m2`) drops the button, and its main card's label reads «Te avisaremos».
   - Tapping «Avísame» again is not possible: the button is gone for her from then on.
5. **When the Administrator makes a Plan visible**, every client who asked gets one push, once:
   - Title: «¡Empezó la preventa de Emma Pilates Studio!»
   - Body: «Ya puedes elegir tu plan en la app.»
   - It is kept in Notificaciones (`C19p`), with the action «Ver los planes» that opens Elige tu plan (`C08c`).
   - Tapping the push opens Elige tu plan.

On tablet, both sheets run across the full width, as `05Tc` does.

## 3. Admin web: who asked

Clientas gets one more filter chip, «Avísame · N», at the end of the row. It uses the same layout as «Fundadoras» (`RW-clientas-fundadoras`).

- A neutral line with the bell icon reads «3 clientas pidieron que les avisemos cuando empiece la preventa. Les llega una notificación cuando hagas visibles los planes.»
- Each row shows the client's name, her mobile («+591 70000021», or «Sin celular» when she closed the sheet) and «Pidió aviso el jue 17 dic». The row opens her profile, like every Clientas row.
- The order is newest first.
- «Exportar CSV» exports the list as it is filtered, as it does today.
- The filter stays after the preventa starts, so the studio can still see who asked.

## Backend this needs (for Implementación)

- **Store the interest.** Save a request per Client: `clientId`, `requestedAt`. It is unique per Client, and repeating the request is a no-op. Endpoint: `POST /me/presale-interest`. The Client's profile (or a `GET`) reports whether she already asked, so the app shows `C08m2`/`C02m2`.
- **Mobile.** It uses the existing profile update of `PhonePrompt`. Nothing new.
- **Push.** When the first Plan becomes visible (none were visible before), send the preventa notification above to every Client with a request who has not been notified yet. Store `notifiedAt` so nobody gets it twice. Keep the notice in her Notificaciones list with a destination of Elige tu plan.
- **Admin list.** Clientas gets a filter `avisame` (the clients with a request, newest first) and the count for the chip. It is readable by the Administrator. Its CSV includes the request date.

## Checks

- **Copy.** Across the 38 boards there is no «Cadillac», no «Mat Pilates», no «abra la preventa» and no «Ahora no» link. The tablet copy matches the phone copy.
- **Exact reuse.** The `C08m3` sheet is `C02h`'s exported markup, and `C08m4` is `C11n`'s with only the preventa title.
- **Inicio.** Its «Avísame» opens the same flow as on Elige tu plan.
- **Navigation after «Avísame».** «Inicio» leads to `C02m2`, and Notificaciones keeps «Marcar leídas» as on `C19`.
- **Web.** The new chip sits second, so it shows on the phone too, and the counts reflect a studio with no plans yet. A single page has no «página 1 de 1».
- **`rediseno.cjs`.** No findings on the client boards. On the web boards, the 11 px stat labels, the tab bar, the «Todo el estudio» contrast and the 40 px sidebar rows are the same as on the approved `RW-clientas-fundadoras` and are left as they are.
- **Independent audit.** It found no remaining blocker.
- **Open owner questions.**
  - The WhatsApp line of the reused celular sheet speaks of classes and plans, not the preventa. It is kept exactly, as asked.
  - The tablet sheets have no approved tablet `C02h` to follow, so they use the full-width sheet of `05Tc`.
