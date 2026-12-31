import { expect, test } from "@playwright/test";
import { inviteLinkDestination } from "../../backend/src/booking/acquisition/invite-link-page";
import { apiOrigin } from "./support/environment";

const iphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const codes = [
  "LUCIA",
  "MARIANA-GUZMAN-M",
  "CAROLINA-MENDOZA-V",
  "GINASALASDELAROSAPAZ",
  "MARIAFERNANDAGUZMANM",
  "WWWWWWWWWWWWWWWWWWWW",
];

// Device walk, 2026-12-31 (check 66): the approved sizes went by the number of
// letters, and a code of wide ones ran out of its card.
for (const [letters, style] of [
  ["that shrink with the size", ""],
  // Some systems round each letter to whole pixels: a part that never shrinks.
  [
    "of rounded widths",
    "<style>#invite-code{letter-spacing:.6px}</style></head>",
  ],
] as const)
  test(`keeps any invitation code on one line inside its card, with letters ${letters}`, async ({
    page,
    request,
  }) => {
    // The page's own policy: what draws the code has to pass it.
    const served = await request.get(`${apiOrigin}/client/invite/LUCIA`, {
      headers: { "user-agent": iphone },
    });
    const policy = served.headers()["content-security-policy"] ?? "";
    expect(policy).toContain("default-src 'none'");

    for (const code of codes) {
      const destination = inviteLinkDestination({
        userAgent: iphone,
        invite: { code, holderFirstName: "Bea", freeClass: true },
      });
      if (destination.kind !== "page") throw new Error("An iPhone gets a page");
      await page.route(`${apiOrigin}/client/invite/${code}`, (route) =>
        route.fulfill({
          body: destination.html.replace("</head>", style || "</head>"),
          contentType: "text/html",
          headers: { "content-security-policy": policy },
        }),
      );
      await page.setViewportSize({ width: 430, height: 800 });
      await page.goto(`${apiOrigin}/client/invite/${code}`);
      const text = page.getByText(code, { exact: true });
      // From wide to narrow without reloading, as a phone that is turned.
      for (const width of [430, 402, 390, 375, 360]) {
        await page.setViewportSize({ width, height: 800 });
        await expect
          .poll(
            () =>
              text.evaluate((element) => {
                const range = document.createRange();
                range.selectNodeContents(element);
                const card = element.parentElement as HTMLElement;
                const inside =
                  card.getBoundingClientRect().right -
                  parseFloat(getComputedStyle(card).paddingRight);
                return {
                  fits: range.getBoundingClientRect().right <= inside + 0.5,
                  lines: range.getClientRects().length,
                };
              }),
            { message: `${code} at ${width}`, timeout: 2_000 },
          )
          .toEqual({ fits: true, lines: 1 });
      }
    }

    // A code that fits keeps its approved size.
    await page.goto(`${apiOrigin}/client/invite/LUCIA`);
    await expect(page.getByText("LUCIA", { exact: true })).toHaveCSS(
      "font-size",
      "34px",
    );
  });
