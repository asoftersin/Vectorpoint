import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const server = spawn(process.execPath, ["scripts/preview-server.mjs", "0"], {
  stdio: ["ignore", "pipe", "pipe"],
});
let browser;
let checks = 0;
const check = (condition, message) => {
  assert.ok(condition, message);
  checks++;
};
// Headless Chrome sometimes drops a download that follows a click, so click again before failing.
const download = async (page, link, attempts = 4) => {
  const event = page.waitForEvent("download", { timeout: 5000 });
  const [file] = await Promise.all([event.catch((error) => { if (attempts <= 1) throw error; }), link.click()]);
  return file || download(page, link, attempts - 1);
};

try {
  const url = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Preview did not start")), 10000);
    let output = "";
    let errors = "";
    server.stderr.on("data", (data) => { errors += data; });
    server.on("error", (error) => { clearTimeout(timeout); reject(error); });
    server.on("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Preview exited (${code}): ${errors}`));
    });
    server.stdout.on("data", (data) => {
      output += data;
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (match) {
        clearTimeout(timeout);
        resolve(match[0]);
      }
    });
  });
  browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
  const errors = [];
  const newContext = async (options = {}) => {
    const context = await browser.newContext({
      viewport: { width: 1400, height: 900 },
      reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
      ...options,
    });
    // Exercise only local content, never send test bookings or analytics.
    await context.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
      return route.fulfill({ status: 200, body: "" });
    });
    context.on("page", (page) => {
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
    });
    return context;
  };
  const onFirstScreen = (p, selector) => p.locator(selector).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
  });
  // Delarna använder egna webbläsarsessioner och körs samtidigt.
  const parts = [];
  parts.push(async () => {
  const context = await newContext();
  const page = await context.newPage();
  await page.goto(url);
  check(await page.locator(".nav__cta").evaluate((el) => getComputedStyle(el).columnGap === "0px"),
    "Booking label keeps normal word spacing when the long label is shown");
  check(await page.locator("#hero form:not(#heroAsk), #brief, #memo, #ai-kollen, #kostnad, #drift, #pilotPlan, #film").count() === 0, "The landing page has no competing conversion widgets");
  check(await page.locator("main > section.section, main > section.hero, main > section.contact").count() === 9, "The page has nine main sections plus the timeline");
  check(await page.locator("#heroAsk").getAttribute("action") === "https://cal.com/johan-studt/15min", "The hero form uses the same booking route");
  check(!await page.locator("#examplesDisclosure").evaluate(el => el.open), "Examples start collapsed");
  await page.locator("#examplesDisclosure > summary").evaluate(el => el.click());
  const tabs = page.getByRole("tab");
  const panels = page.getByRole("tabpanel");
  check(await tabs.count() === 3, "Three named example tabs");
  check(await panels.count() === 1, "Only one panel is exposed to assistive technology");
  check(await page.locator("#work-leads").isVisible(), "Sales is selected by default");
  check(await page.locator("#prototype").isVisible(), "Offer is outside hidden examples");
  check(await page.locator("main > section").first().getAttribute("id") === "hero", "The hero is the first thing on the page");
  for (const [selector, what] of [[".hero__title", "what we do"], ["#heroCta", "the booking button"],
    [".founder", "the founder portrait"], ["#heroAskSend", "the booking form button"]]) {
    check(await onFirstScreen(page, selector), `Desktop first screen shows ${what}`);
  }
  check(await onFirstScreen(page, ".clients") && await page.locator(".clients img").evaluateAll((imgs) =>
    imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0)) &&
    await page.locator(".clients__list li").count() === 3, "Desktop first screen shows the previous work, with the logos loaded");
  check(await page.locator(".founder__photo").evaluate((img) =>
    img.complete && img.naturalWidth > 0 && getComputedStyle(img).objectFit === "cover"), "Founder portrait loads and is cropped, not stretched");
  check(await page.locator("#heroCta").getAttribute("href") === "https://cal.com/johan-studt/15min" &&
    await page.locator("#heroCta").getAttribute("target") === "_blank", "Hero button books in a new tab, keeping the page open");
  check(await page.evaluate(() => {
    const rgb = (value) => value.match(/\d+/g).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => {
      const [hi, lo] = [lum(rgb(a)), lum(rgb(b))].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const page = getComputedStyle(document.body).backgroundColor;
    const probe = document.createElement("span");
    document.body.append(probe);
    const ok = ["--text", "--text-dim", "--muted", "--accent"].every((token) => {
      probe.style.color = `var(${token})`;
      return contrast(getComputedStyle(probe).color, page) >= 4.5;
    });
    probe.remove();
    return ok && lum(rgb(page)) > 0.8;
  }), "The page is light and every text colour keeps at least 4.5:1 contrast on it");
  const navCtaBackground = () => page.locator(".nav__cta").evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.waitForFunction(() => document.getElementById("siteNav").classList.contains("is-hero-cta"));
  check(await navCtaBackground() === "rgba(0, 0, 0, 0)", "Header booking button is a quiet outline while the hero button is visible");
  await page.evaluate(() => scrollTo({ top: document.getElementById("work").offsetTop, behavior: "instant" }));
  await page.waitForFunction(() => !document.getElementById("siteNav").classList.contains("is-hero-cta"));
  check(await navCtaBackground() === "rgb(21, 23, 26)", "Header booking button turns primary once the hero button scrolls away");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await tabs.nth(1).click();
  check(await page.locator("#work-feedback").isVisible(), "Click opens support");
  check(!await page.locator("#work-leads").isVisible(), "Previous example is hidden");
  check(await tabs.nth(1).getAttribute("aria-selected") === "true", "Selection is announced");
  await tabs.nth(1).press("ArrowRight");
  check(await page.locator("#work-report").isVisible(), "Right arrow selects reporting");
  check(await tabs.nth(2).evaluate((el) => el === document.activeElement), "Focus follows selection");
  await tabs.nth(2).press("ArrowRight");
  check(await page.locator("#work-leads").isVisible(), "Right arrow wraps");
  await tabs.nth(0).press("ArrowLeft");
  check(await page.locator("#work-report").isVisible(), "Left arrow wraps");
  await tabs.nth(2).press("Home");
  check(await tabs.nth(0).getAttribute("tabindex") === "0", "Home selects the first tab");
  await tabs.nth(0).press("End");
  check(await tabs.nth(2).getAttribute("tabindex") === "0", "End selects the last tab");
  check(await page.locator('[role="tab"][tabindex="0"]').count() === 1, "One tab stop");
  await tabs.nth(2).press("Tab");
  check(await page.locator("#work-report").evaluate((el) => el === document.activeElement), "Tab enters the active panel");
  await page.locator("#demoReport").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector("#demoReport").classList.contains("is-done"));
  check(await page.locator("#demoReport .demo__body").innerText() !== "", "Selected demo completes in reduced motion");
  check(!await page.locator("#demoReport .demo__pause").isVisible(), "Reduced motion has no unnecessary pause control");
  await page.locator("#demoReport .demo__replay").click();
  await page.waitForFunction(() => document.querySelector("#demoReport").classList.contains("is-done"));
  check(true, "Replay still completes");
  await page.evaluate(() => {
    document.querySelector("#tab-feedback").click();
    document.querySelector("#tab-report").click();
  });
  await page.waitForFunction(() => document.querySelector("#demoReport").classList.contains("is-done"));
  check(true, "Rapid hide and restore between observer frames restarts the demo");

  await page.goto(`${url}#work-feedback`);
  check(await page.locator("#work-feedback").isVisible(), "Initial direct link opens support");
  await page.evaluate(() => { window.location.hash = "work-report"; });
  await page.waitForFunction(() => !document.querySelector("#work-report").hidden);
  check(await tabs.nth(2).getAttribute("aria-selected") === "true", "Hash changes select the matching tab");
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector("#work-feedback").hidden);
  check(true, "Browser back restores the linked example");

  check(!await page.locator("#difference").evaluate(el => el.open) && !await page.locator("#tools").isVisible(), "Technical content starts closed");
  await page.locator("#difference > summary").focus();
  await page.keyboard.press("Enter");
  check(await page.locator("#tools").isVisible(), "Keyboard reveals technical content");
  const disclosure = page.locator("#pipeline");
  check(!await disclosure.evaluate((el) => el.open), "Technical detail starts closed");
  check(!await page.locator("#flowSvg4").isVisible(), "Diagram is inside the disclosure");
  await disclosure.locator("summary").focus();
  await page.keyboard.press("Enter");
  check(await page.locator("#flowSvg4").isVisible(), "Keyboard opens the diagram");
  await page.keyboard.press("Space");
  check(!await page.locator("#flowSvg4").isVisible(), "Keyboard closes the diagram");
  const faqMatches = await page.evaluate(() => {
    const schema = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((el) => JSON.parse(el.textContent)).find((data) => data["@type"] === "FAQPage");
    return [...document.querySelectorAll(".faq__item")].every((el, i) =>
      el.querySelector("p").textContent.trim() === schema.mainEntity[i].acceptedAnswer.text);
  });
  check(faqMatches, "FAQ copy and structured data agree");

  check(await page.locator("#tools .tools__item:visible").count() === 6 &&
    (await page.locator("#tools .tools__item:visible .tools__name").allInnerTexts()).map((name) => name.toLowerCase()).join(", ") ===
      "anthropic claude, openai, microsoft copilot, github copilot, google gemini, microsoft azure",
    "The AI models and assistants lead the six tools shown initially");
  await page.locator("#moreTools summary").focus();
  await page.keyboard.press("Enter");
  check(await page.locator("#tools .tools__item:visible").count() === 16, "Keyboard reveals all sixteen tools");
  check(await page.locator("#moreTools summary").innerText() === "Visa färre verktyg", "Expanded label offers collapse");
  await page.keyboard.press("Space");
  check(await page.locator("#tools .tools__item:visible").count() === 6, "Keyboard collapses the secondary tools");

  await page.goto(url);
  await page.locator('.nav__links a[href="#kontakt"]').click();
  await page.waitForFunction(() => {
    const rect = document.getElementById("kontakt").getBoundingClientRect();
    return rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2;
  });
  check(true, "Header contact link lands on the contact section");
  const ways = page.locator("#kontakt .contact__ways a");
  check(await ways.count() === 3 && await ways.evaluateAll((links) => links.map((a) => a.getAttribute("href")).join(" ") ===
    "https://cal.com/johan-studt/15min mailto:johan@vectorpoint.se https://www.linkedin.com/in/johan-studt/"),
    "Contact section offers booking, email and LinkedIn");
  await page.locator("#kontakt .contact__person img").evaluate(img => img.decode());
  check(await page.locator("#kontakt .contact__person img").evaluate((img) => img.complete && img.naturalWidth > 0),
    "Contact section shows who you are writing to");
  check(await page.locator("#copyEmail").isVisible(), "Copy button appears when the clipboard is available");
  await page.locator("#copyEmail").click();
  await page.waitForFunction(() => document.getElementById("copyEmail").textContent === "Kopierad");
  check(await page.evaluate(() => navigator.clipboard.readText()) === "johan@vectorpoint.se", "Copy button puts the address on the clipboard");
  const exercise = await page.context().newPage();
  for (const [path, file] of [["chatgpt-utbildning", "ovning-offerter.txt"], ["claude-utbildning", "ovning-avtal.txt"], ["copilot-utbildning", "ovning-motesanteckningar.txt"]]) {
    await exercise.goto(url + path + "/");
    await exercise.locator("[data-kopiera]").click();
    await exercise.getByText("Kopierat. Klistra in texten").waitFor();
    const same = (text) => text.replace(/^OFFERTER$/m, "").replace(/\s+/g, " ").trim();
    const task = (await (await fetch(url + path + "/" + file)).text()).split(/\n\n[12]\. .+\n\n/)[1];
    check(same(await exercise.evaluate(() => navigator.clipboard.readText())) === same(task), path + ": copy button gives the same exercise as the download, without the answer key");
  }
  await exercise.goto(url + "ai-utbildning-kommun/");
  await exercise.locator("[data-kopiera]").click();
  await exercise.getByText("Kopierat. Klistra in texten").waitFor();
  const request = await exercise.evaluate(() => navigator.clipboard.readText());
  check(/\nMål\nEfter/.test(request) && request.includes("\n3. Vem som håller") && /konto\]\nUppgifter/.test(request), "The municipal request keeps its headings, numbers and line breaks when copied");
  await exercise.setViewportSize({width: 390, height: 844});
  for (const path of ["chatgpt-utbildning", "claude-utbildning", "copilot-utbildning", "ai-utbildning-kommun"]) {
    await exercise.goto(url + path + "/");
    // Sämsta läget: knappen ligger precis ovanför bokningsraden.
    await exercise.evaluate(() => { const y = document.querySelector("[data-kopiera]").getBoundingClientRect().bottom + scrollY; scrollTo({top: y - innerHeight + 74, behavior: "instant"}); });
    await exercise.locator(".bokarad .btn").waitFor({state: "visible"});
    await exercise.locator("[data-kopiera]").evaluate((button) => button.click());
    const status = exercise.getByText("Kopierat. Klistra in texten");
    await status.waitFor();
    await exercise.waitForTimeout(400);
    check(await status.evaluate((el) => el.getBoundingClientRect().bottom <= document.querySelector(".bokarad").getBoundingClientRect().top), path + ": the copy message shows above the booking bar");
  }
  for (const path of ["ai-utbildning", "ai-utbildning-kommun", "chatgpt-utbildning", "copilot-utbildning", "claude-utbildning", "vad-kostar-ai", "vad-kostar-ai-agent", "ai-agenter", "valja-ai-konsult", "ai-konsult-goteborg", "ai-prototyp", "ledning", "automatisera-ordermejl", "fakturakontroll"]) {
    await exercise.goto(url + path + "/");
    const bar = exercise.locator(".bokarad .btn");
    await exercise.locator(".bokarad[data-dold]").waitFor({state: "attached"});
    check(!await bar.isVisible() && await exercise.locator('main a[href*="cal.com"]').first().evaluate((link) => link.getBoundingClientRect().bottom <= 844), path + ": booking is on the first mobile screen");
    // Mitt på sidan, på första stället utan någon annan bokningsknapp på skärmen.
    await exercise.evaluate(() => {
      const links = [...document.querySelectorAll('main a[href*="cal.com"]')].map((link) => link.getBoundingClientRect().top + scrollY);
      let y = document.body.scrollHeight * .55;
      while (links.some((top) => top > y - 100 && top < y + innerHeight)) y += 50;
      scrollTo(0, y);
    });
    await bar.waitFor({state: "visible"});
    check(await bar.getAttribute("href").then((href) => href.includes("?title=")), path + ": booking bar shows further down on mobile");
    for (const link of await exercise.locator('main section a.btn[href*="cal.com"]').all()) {
      await link.evaluate((el) => el.scrollIntoView({block: "center"}));
      await bar.waitFor({state: "hidden"});
    }
    await exercise.locator(".cta-panel").scrollIntoViewIfNeeded();
    await bar.waitFor({state: "hidden"});
  }
  await exercise.goto(url + "fakturakontroll/");
  const invoice = exercise.locator("#prov"), invoiceSum = invoice.locator("[role=status]"), invoicePrice = invoice.getByLabel("Avtalspris för servicebesök, kronor");
  const invoiceText = () => invoiceSum.innerText().then((text) => text.replace(/\s/g, " "));
  check(await invoiceText() === "Att fråga leverantören om: 1 025 kr av 8 813 kr", "fakturakontroll: example starts with the printed sum");
  await invoicePrice.fill("895");
  check(await invoiceText() === "Att fråga leverantören om: 725 kr av 8 813 kr" && await invoice.locator("tbody tr").first().innerText().then((text) => text.includes("Stämmer")), "fakturakontroll: an agreed price removes the deviation");
  await invoicePrice.fill("");
  check(await invoiceText() === "Ange noll eller ett positivt tal i varje fält.", "fakturakontroll: an empty price is explained");
  await invoice.getByRole("button", {name: "Återställ"}).click();
  check(await invoiceText() === "Att fråga leverantören om: 1 025 kr av 8 813 kr", "fakturakontroll: reset brings the example back");
  await exercise.close();
  check(!await page.locator("#askForm").isVisible(), "Writing is optional; direct booking is visible first");
  await page.locator(".contact__optional > summary").click();
  check(await page.locator("#askInput").evaluate(() => {
    const tops = [...document.querySelectorAll(".ask__chip")].map((chip) => Math.round(chip.getBoundingClientRect().top));
    return tops.length === 3 && new Set(tops).size === 1;
  }), "All three example chips share one row on desktop");
  check(await page.locator("#askMail").getAttribute("href") === "mailto:johan@vectorpoint.se", "Email button is a plain mailto link while the field is empty");
  await page.locator(".ask__chip").first().click();
  check(await page.locator("#askInput").inputValue() === "Säker AI för alla medarbetare", "Example chip fills the contact field");
  await page.locator("#askInput").fill("Test av ett manuellt moment\nmed en rad till");
  const mail = new URL(await page.locator("#askMail").getAttribute("href"));
  check(mail.protocol === "mailto:" && mail.pathname === "johan@vectorpoint.se" &&
    mail.searchParams.get("subject") === "Test av ett manuellt moment med en rad till" &&
    mail.searchParams.get("body") === "Test av ett manuellt moment\nmed en rad till", "Email button carries the visitor's text as subject and body");
  // Bokningen öppnas på sidan; Cal.com är avstängt i testet, så reservlänken till en ny flik tar över.
  await page.locator('#askForm button[type="submit"]').click();
  await page.locator("#bookSheet").waitFor({ state: "visible" });
  check(await page.locator("#bookNote").textContent() === "Test av ett manuellt moment\nmed en rad till",
    "Booking sheet opens on the page and shows the text that goes with the booking");
  check(await page.evaluate(() => document.documentElement.classList.contains("is-booking")), "The page behind the booking sheet does not scroll");
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#bookOut").click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  const booking = new URL(popup.url());
  check(booking.origin === "https://cal.com", "Booking uses the existing provider");
  check(booking.searchParams.get("notes").replace(/\r/g, "").startsWith("Test av ett manuellt moment\nmed en rad till"), "Booking carries the visitor's text");
  check(booking.searchParams.get("title") === "Test av ett manuellt moment med en rad till", "Booking title is the text on one line");
  await popup.close();
  check(await page.locator("#askInput").inputValue() === "Test av ett manuellt moment\nmed en rad till",
    "The field keeps what the visitor wrote after the booking tab opens");

  await page.locator("#heroCta").scrollIntoViewIfNeeded();
  await page.locator("#heroCta").click();
  check(await page.locator("#bookSheet").isVisible() && await page.locator("#bookNoteWrap").isHidden(),
    "The hero booking button opens the calendar on the page, with no note when nothing was written");
  await page.locator("#bookClose").click();
  check(!await page.locator("#bookSheet").isVisible(), "The close button closes the booking sheet");

  await context.close();
  });
  parts.push(async () => {
  const mobile = await newContext({ viewport: { width: 375, height: 812 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(url);
  for (const [selector, what] of [[".hero__title", "what we do"], ["#heroAskSend", "the booking button"], [".nav__cta", "the header booking button"]]) {
    check(await onFirstScreen(mobilePage, selector), `Phone first screen shows ${what}`);
  }
  check(await mobilePage.locator(".founder").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.top >= document.querySelector(".hero__title").getBoundingClientRect().bottom && rect.bottom <= document.querySelector(".hero__lead").getBoundingClientRect().top && rect.bottom < innerHeight;
  }), "Phone shows the portrait between headline and lead");
  check(await mobilePage.locator(".clients").evaluate((el) =>
    el.getBoundingClientRect().top >= document.querySelector(".founder").getBoundingClientRect().bottom) &&
    await mobilePage.locator(".clients__list li").evaluateAll((items) => {
      const rects = items.map((li) => li.getBoundingClientRect());
      const centres = rects.map((rect) => rect.top + rect.height / 2);
      return rects.every((rect) => rect.left >= 0 && rect.right <= innerWidth) &&
        Math.max(...centres) - Math.min(...centres) < 2;
    }), "On a phone the previous work follows the founder card, centred on one row");
  check(await mobilePage.locator(".prompt__chip").evaluateAll((links) =>
    links.length === 4 && links.every((a) => a.getBoundingClientRect().height >= 36)), "Prompt chips are comfortable touch targets");
  await mobilePage.locator("#examplesDisclosure > summary").click();
  for (const id of ["leads", "feedback", "report"]) {
    await mobilePage.locator(`#tab-${id}`).click();
    check(await mobilePage.locator(`#work-${id}`).isVisible(), `Mobile ${id} panel opens`);
    check(await mobilePage.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth), `Mobile ${id} has no horizontal overflow`);
    check(await mobilePage.locator("#prototype").isVisible(), "Mobile offer stays available");
  }
  await mobilePage.locator("#difference > summary").click();
  await mobilePage.locator("#pipeline summary").click();
  check(await mobilePage.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth), "Mobile diagram scroll stays inside its container");
  await mobilePage.setViewportSize({ width: 320, height: 812 });
  await mobilePage.locator("#exampleTabs").scrollIntoViewIfNeeded();
  check(await mobilePage.locator("#exampleTabs").evaluate((el) =>
    el.scrollWidth <= el.clientWidth), "Tabs fit a 320px viewport");
  for (const width of [320, 375, 390]) {
    await mobilePage.setViewportSize({ width, height: 812 });
    check(await mobilePage.locator(".nav__inner").evaluate((nav) => {
      const controls = [".nav__logo", ".nav__cta", ".nav__burger"]
        .map((selector) => nav.querySelector(selector).getBoundingClientRect());
      return controls.every((rect, i) => rect.left >= 0 && rect.right <= innerWidth &&
        (i === 0 || rect.left >= controls[i - 1].right));
    }), `Header controls fit without overlap at ${width}px`);
    check(await mobilePage.locator("#navBurger").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44;
    }), `Menu keeps a 44px touch target at ${width}px`);
    await mobilePage.locator("#navBurger").click();
    check(await mobilePage.locator("#navBurger").getAttribute("aria-expanded") === "true",
      `Menu opens at ${width}px`);
    await mobilePage.locator("#mobileNav a[href='#work']").click();
    check(await mobilePage.locator("#navBurger").getAttribute("aria-expanded") === "false",
      `Menu closes after navigation at ${width}px`);
  }
  for (const width of [320, 375, 390, 600, 768, 1024, 1100, 1180, 1280, 1400]) {
    await mobilePage.setViewportSize({ width, height: 900 });
    await mobilePage.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    check(await mobilePage.locator(".hero__line").evaluateAll((lines) => lines.every((line) => {
      const range = document.createRange();
      range.selectNodeContents(line);
      const text = range.getBoundingClientRect();
      const box = line.getBoundingClientRect();
      return text.height < parseFloat(getComputedStyle(line).lineHeight) * 1.5 && text.right <= box.right + 1;
    })), `Each hero sentence stays on one line inside its column at ${width}px`);
    check(await mobilePage.locator(".founder").evaluate((card, wide) => {
      const rect = card.getBoundingClientRect();
      const main = document.querySelector(".hero__main").getBoundingClientRect();
      if (rect.height === 0 || rect.left < 0 || rect.right > innerWidth) return false;
      return wide ? rect.left >= main.right + 24 && rect.bottom <= innerHeight : rect.top >= main.bottom;
    }, width >= 1000), `Founder card is ${width >= 1000 ? "beside the text on the first screen" : "below the text"} at ${width}px`);
    check(await mobilePage.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth), `No horizontal overflow at ${width}px`);
  }
  for (const width of [320, 375, 390, 768, 1024]) {
    await mobilePage.setViewportSize({ width, height: 900 });
    await mobilePage.locator("#kontakt").scrollIntoViewIfNeeded();
    check(await mobilePage.locator('#kontakt .contact__ways a[href^="mailto:"]').evaluate((a) =>
      a.getClientRects().length === 1), `Email address stays on one line in the contact card at ${width}px`);
    if (!await mobilePage.locator(".contact__optional").evaluate(el => el.open)) await mobilePage.locator(".contact__optional > summary").click();
    check(await mobilePage.locator("#kontakt .ask__actions > *").evaluateAll((controls) => controls.every((el) => {
      const rect = el.getBoundingClientRect();
      return rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth;
    })), `Contact actions fit with 44px touch targets at ${width}px`);
  }
  await mobile.close();
  });
  parts.push(async () => {
  const noJs = await newContext({ javaScriptEnabled: false });
  const fallback = await noJs.newPage();
  await fallback.goto(url);
  check(await fallback.locator("#askMail").getAttribute("href") === "mailto:johan@vectorpoint.se" &&
    !await fallback.locator("#copyEmail").isVisible() && await fallback.locator("#kontakt .contact__ways a:visible").count() === 3,
    "Without JS every contact route still works and no dead copy button shows");
  check(await fallback.locator(".founder").isVisible() && await fallback.locator("#heroCta").isVisible(),
    "Without JS the hero still shows the founder and the booking button");
  check(await fallback.locator("[data-reveal]").evaluateAll((els) => els.length > 20 && els.every((el) => {
    const style = getComputedStyle(el);
    return style.opacity === "1" && style.transform === "none" && style.filter === "none";
  })), "Without JS nothing waits for a scroll reveal that will never come");
  await fallback.locator("#examplesDisclosure > summary").click();
  check(!await fallback.locator("#exampleTabs").isVisible(), "No dead tab controls without JS");
  check(await fallback.locator(".demo__controls:visible").count() === 0, "No dead playback controls without JS");
  for (const id of ["leads", "feedback", "report"]) {
    check(await fallback.locator(`#work-${id}`).isVisible(), `No-JS ${id} content remains readable`);
  }
  await fallback.locator("#difference > summary").click();
  await fallback.locator("#pipeline summary").click();
  check(await fallback.locator("#flowSvg4").isVisible(), "Native disclosure works without JS");
  await fallback.locator("#moreTools summary").click();
  check(await fallback.locator("#tools .tools__item:visible").count() === 16, "All tools are accessible without JS");
  await fallback.setViewportSize({ width: 375, height: 812 });
  check(await fallback.locator("#work-leads .demo-steps__item p").first().isVisible(),
    "Mobile no-JS fallback exposes the step descriptions");
  for (const path of ["ledning", "valja-ai-konsult", "ai-agenter", "saker-ai", "tjanster", "guider", "ai-prototyp", "ai-konsult-goteborg", "ai-forordningen", "ai-testning", "ai-kundtjanst-test", "kommuners-ai-policy", "ai-utbildning", "ai-utbildning-kommun", "ai-policy", "copilot-utbildning", "ai-forordningen-utbildningskrav", "chatgpt-utbildning", "claude-utbildning", "vad-kostar-ai", "vad-kostar-ai-agent", "automatisera-ordermejl", "fakturakontroll"]) {
    await fallback.goto(url + path + "/");
    check(await fallback.locator("main h1").isVisible() && await fallback.locator("main .cta-panel a").getAttribute("href").then((href) => /^https:\/\/cal\.com\/johan-studt\/15min\?title=./.test(href)),
      path + ": readable and bookable without JS");
    if (!["ai-prototyp", "ai-konsult-goteborg", "ai-forordningen", "ai-testning", "ai-kundtjanst-test", "kommuners-ai-policy", "valja-ai-konsult", "ai-utbildning-kommun", "ai-policy", "copilot-utbildning", "ai-forordningen-utbildningskrav", "chatgpt-utbildning", "claude-utbildning", "vad-kostar-ai", "vad-kostar-ai-agent", "automatisera-ordermejl", "fakturakontroll"].includes(path))
      check(await fallback.locator('.navlinks [aria-current="page"]').getAttribute("href") === "/" + path + "/", path + ": current page marked");
    for (const width of [320, 390, 1024, 1400]) {
      await fallback.setViewportSize({width, height: 900});
      check(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ": no overflow at " + width);
    }
    if (["ai-agenter", "saker-ai", "ai-konsult-goteborg"].includes(path)) {
      await fallback.locator(".vp-example summary").click();
      check(await fallback.locator(".vp-example p").isVisible(), path + ": example expands without JS");
    }
    if (["guider", "valja-ai-konsult", "ai-testning", "ai-forordningen"].includes(path)) {
      check(await fallback.locator(".vp-panel:visible").count() === (path === "guider" ? 5 : 4),
        path + ": all advice remains readable without JS");
    }
    const resources = {
      "ledning": ["pilotbeslut.txt"],
      "ai-agenter": ["leverantorstest.csv", "testfall.json", "testprotokoll.csv", "gemma-svar.json"],
      "ai-kundtjanst-test": ["arenden.json"],
      "automatisera-ordermejl": ["mejl.json", "facit.json"],
      "kommuners-ai-policy": ["kommuner.csv", "kommuner.json", "tredje-lasningen.json"],
      "ai-konsult-goteborg": ["arbetsblad.txt"],
      "ai-prototyp": ["pilotbeslut.txt", "offertunderlag.txt", "overlamningsprov.zip"],
      "ai-utbildning-kommun": ["forfragan-ai-utbildning.txt"],
      "ai-policy": ["ai-policy-mall.docx", "ai-policy-mall.txt"],
      "copilot-utbildning": ["ovning-motesanteckningar.txt"],
      "claude-utbildning": ["ovning-avtal.txt"],
      "chatgpt-utbildning": ["ovning-offerter.txt"],
      "ai-forordningen-utbildningskrav": ["utbildningslogg.xlsx"],
      "valja-ai-konsult": ["offertforfragan.txt"]
    };
    if (path === "vad-kostar-ai") {
      check(!await fallback.locator("#kostnadskalkyl .inputs").isVisible() && await fallback.locator("#kostnadskalkyl").getByText("25 920 kr").isVisible(), "Licence costs are readable without JS and show no dead fields");
    }
    if (path === "vad-kostar-ai-agent") {
      check(!await fallback.locator("#agentkalkyl .inputs").isVisible() && await fallback.locator("#agentkalkyl").getByText("efter 9 månader").isVisible(), "Agent cost example is readable without JS and shows no dead fields");
    }
    if (path === "ai-prototyp") {
      await fallback.locator("#overlamning summary").click();
      check(await fallback.locator("#overlamning code").count() === 2, "Both handover commands available");
      await fallback.setViewportSize({width: 320, height: 900});
      check(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Open handover example fits mobile");
    }
    if (path === "ai-agenter") {
      const examples = fallback.locator("#overlamning details");
      for (const [i, expected] of [[1, "Svarsförslag"], [2, "Intern anteckning"]]) {
        await examples.nth(i).locator("summary").click();
        check(await examples.nth(i).getByText(expected, {exact: false}).first().isVisible(), "Support example opens without JS");
      }
      await fallback.locator('#modelltest summary').click();
      check(await fallback.locator('#modelltest a[download]').isVisible(), "Model decisions accessible without JS");
    }
    if (path === "tjanster") {
      const report = fallback.locator("#rapportering");
      await report.locator("summary").click();
      check(await report.getByText(/IMG_4184/).isVisible(), "Report evidence opens without JS");
      check(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "Open report fits desktop");
      await fallback.setViewportSize({width: 320, height: 900});
      check(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "Open report fits narrow screens");
      const csv = await download(fallback, report.locator("a[download]"));
      check(!await csv.failure() && csv.suggestedFilename() === "resultat.csv", "Report data downloads without JS");
    }
    for (const name of resources[path] || []) {
      const file = await download(fallback, fallback.locator('a[download][href$="' + name + '"]'));
      check(!await file.failure() && file.suggestedFilename() === name, path + ": downloads " + name + " without JS");
    }
    check(await fallback.locator(".lab :is(input, select, textarea, button):visible").count() === 0, path + ": no inactive controls without JS");
  }
  await noJs.close();
  });
  parts.push(async () => {
  const labs = await newContext({ viewport: { width: 320, height: 800 } });
  const practice = await labs.newPage();
  for (const path of ["guider", "valja-ai-konsult", "ai-forordningen", "ai-testning"]) {
    await practice.goto(url + path + "/");
    const choices = practice.locator(".vp-choices button");
    const panels = practice.locator(".vp-panel:visible");
    const count = path === "guider" ? 5 : 4;
    check(await choices.count() === count, path + ": all choices available");
    for (let i = 0; i < count; i++) {
      await choices.nth(i).click();
      check(await panels.count() === 1 &&
        await panels.getAttribute("data-choice") === await choices.nth(i).innerText(),
        path + ": only the selected advice is visible");
      check(await practice.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ": selected advice fits at 320px");
      const href = await panels.locator("a").getAttribute("href");
      if (href.startsWith("#")) check(await practice.locator(href).count() === 1, path + ": step links to article");
    }
    if (path !== "guider") {
      const controls = practice.locator(".vp-controls button");
      check(await controls.last().isDisabled(), path + ": no next step at the end");
      await controls.first().click();
      check(await choices.nth(2).getAttribute("aria-pressed") === "true", path + ": previous step");
      await controls.last().click();
      check(await choices.last().getAttribute("aria-pressed") === "true", path + ": next step");
    }
  }
  await practice.goto(url + "valja-ai-konsult/#prisjamforelse");
  const quote = practice.locator("#offertkalkyl");
  const amounts = quote.locator("input");
  const costMessage = () => quote.locator('[role="status"]').innerText();
  for (const [i, value] of ["15000", "500", "1000", "20", "0"].entries()) {
    await amounts.nth(i).fill(value);
  }
  check((await costMessage()).replace(/\s/g, "").includes("Bär1000krbilligare"), "Annual cost includes twelve months of operations");
  await amounts.nth(3).fill("21");
  check((await costMessage()).includes("lika mycket"), "Annual costs can tie");
  await amounts.nth(3).fill("21.5");
  check((await costMessage()).includes("A är 500"), "Half-hour increments work");
  await amounts.nth(2).fill("0");
  check((await costMessage()).includes("Kontrollera") && !(await quote.locator("output").last().innerText()), "Invalid rate clears stale results");
  await quote.locator("button").click();
  check(!(await amounts.first().inputValue()) && (await costMessage()).includes("Fyll i"), "Reset clears both quotes");
  await practice.goto(url + "vad-kostar-ai/#rakna");
  const licences = practice.locator("#kostnadskalkyl");
  const [seats, hourCost] = [licences.locator("input").first(), licences.locator("input").last()];
  const licence = async (row) => (await licences.locator("tbody tr").nth(row).innerText()).replace(/\s/g, "");
  check((await licence(0)).includes("2160kr") && (await licence(0)).includes("25920kr") && (await licence(0)).includes("22min"), "Licence costs are right from the start");
  await seats.fill("201");
  check((await licence(0)).includes("högst200") && (await licence(1)).includes("högst150") && (await licence(3)).includes("40341kr"), "Licence limits replace sums for larger groups");
  await seats.fill("301");
  check((await licence(2)).includes("högst300") && (await licence(4)).includes("86327kr"), "Only the large-organisation licence fits above 300 people");
  await seats.fill("1");
  check((await licence(1)).includes("minst2") && (await licences.locator("caption").innerText()).includes("1 person"), "Claude Team needs two people");
  await hourCost.fill("250");
  check((await licence(0)).includes("44min"), "Time to save follows the hourly cost");
  await hourCost.fill("0");
  check((await licence(0)).includes("180kr") && !(await licence(0)).includes("min") && (await licences.locator("[role=status]").innerText()).includes("timkostnad"), "Invalid hourly cost keeps the licence cost");
  await hourCost.fill("500");
  for (const value of ["0", "", "2.5"]) {
    await seats.fill(value);
    check((await licences.locator("[role=status]").innerText()).includes("Ange") && !/\d\s?kr/.test(await licences.locator("tbody").innerText()), "Invalid number of people clears the sums: " + (value || "empty"));
  }
  await practice.goto(url + "vad-kostar-ai-agent/#rakna");
  const agentCost = practice.locator("#agentkalkyl");
  const agentField = (i) => agentCost.locator("input").nth(i);
  const agentOut = async (name) => (await agentCost.locator(`[data-ut="${name}"]`).innerText()).replace(/\s/g, "");
  check(await agentOut("kvar") === "11555kr" && await agentOut("manader") === "efter9månader", "Agent cost example is right from the start");
  await agentField(0).fill("3000");
  check(await agentOut("kostnad") === "5336krimånaden" && await agentOut("manader") === "efter3månader", "More cases pay back the agent faster");
  await agentField(0).fill("100");
  check((await agentOut("kvar")).includes("täckerintekostnaden") && (await agentOut("manader")).includes("intemed"), "Too few cases never pay back the agent");
  await agentField(0).fill("1000");
  await agentField(1).fill("1.25");
  check(await agentOut("kvar") === "5305kr" && !(await agentCost.locator("[role=status]").innerText()), "Quarter minutes are accepted");
  await agentField(1).fill("");
  await agentField(1).blur();
  check((await agentCost.locator("[role=status]").innerText()).includes("Sparad tid: skriv 0 till 120") && await agentField(1).getAttribute("aria-invalid") === "true" && await agentOut("kvar") === "5305kr", "The wrong field is named and the last result stays");
  await agentField(1).fill("2");
  check(!(await agentCost.locator("[role=status]").innerText()) && await agentField(1).getAttribute("aria-invalid") === "false", "The message disappears when the field is corrected");
  await practice.goto(url + "ledning/");
  const chooser = practice.locator("#projektval");
  await chooser.waitFor();
  const recommendation = () => chooser.locator("p[role=status]").innerText();
  const supportChoice = chooser.locator("select").first();
  const supportHours = chooser.locator("input").first();
  check((await recommendation()).includes("veckorapport"), "Choose a feasible pilot over unavailable data");
  await supportChoice.selectOption("ready");
  check((await recommendation()).includes("supportmejl"), "Approved data changes recommendation");
  check((await chooser.locator("output").allInnerTexts()).join("|") === "Möjligt att testa. Sparar mest tid just nu.|Utse någon som kan avgöra om resultatet är rätt.|Möjligt att testa.", "The chosen row says so next to the field that was changed");
  await supportHours.fill("9");
  check((await recommendation()).includes("lika stor"), "Equal gains are a tie");
  await supportHours.fill("");
  check((await recommendation()).includes("Kontrollera"), "Empty gains are invalid");
  await supportHours.fill("40");
  await supportChoice.selectOption("risk");
  await chooser.locator("input").last().fill("0");
  check((await recommendation()).includes("Avvakta"), "Risk and no time savings prevent recommendation");
  await chooser.locator("button").click();
  check((await recommendation()).includes("veckorapport") && await supportHours.inputValue() === "16", "Restore pilot example");
  check(await practice.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Pilot choice fits mobile");
  check(await practice.locator("#vanligt .stapel li").evaluateAll((rows) => rows.length === 7 && rows.every((row) => Math.round(parseFloat(row.querySelector("i").style.getPropertyValue("--andel"))) === parseInt(row.querySelector("b").textContent))), "The bars for what companies use AI for match their figures");
  await practice.goto(url + "ai-konsult-goteborg/");
  check(await practice.locator("#vastsverige .stapel li").evaluateAll((rows) => rows.length === 7 && rows.every((row) => parseInt(row.querySelector("i").style.getPropertyValue("--andel")) === parseInt(row.querySelector("b").textContent)) && rows.filter((row) => !row.classList.contains("utan")).map((row) => parseInt(row.querySelector("b").textContent)).join() === "16"), "The bars for western Sweden match their figures and highlight automation");
  await practice.goto(url + "tjanster/");
  const correct = practice.locator(".vp-receipt button");
  const totals = practice.locator(".vp-total");
  const original = await totals.innerText();
  await correct.click();
  check(/1 189 kr.*Fika 0 kr.*4\s142\skr/.test(await totals.innerText()), "Receipt moves between categories without changing total");
  await correct.click();
  check(await totals.innerText() === original, "Receipt correction is reversible");
  await practice.goto(url + "ai-prototyp/");
  const comparison = practice.locator("#jamfor");
  await comparison.waitFor();
  check((await comparison.locator("output").allTextContents()).join() === "16 tim/mån,9 tim/mån,12 tim/mån", "Example estimates include monthly review costs");
  check(await practice.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Calculator fits on narrow screens");
  const count = comparison.locator("input").first();
  const result = comparison.locator("[role=status]");
  await count.fill("0");
  check((await result.innerText()).startsWith("Dokumentsökning"), "Advice reflects changed volume");
  await count.fill("-1");
  check((await result.innerText()).startsWith("Ange"), "Negative volume rejected");
  await count.fill("320");
  check((await result.innerText()).startsWith("Flera"), "Tied projects are identified");
  for (const input of await comparison.locator("input[step='1']").all()) await input.fill("0");
  check((await result.innerText()).startsWith("Inget"), "No project recommended for a net loss");
  await comparison.locator("button").click();
  check((await result.innerText()).startsWith("Supportmejl"), "Calculator resets to original values");
  await practice.goto(url + "ai-agenter/");
  const quiz = practice.locator("#ovning");
  await quiz.waitFor();
  for (let i = 0; i < 12; i++) {
    await quiz.locator('button[value="utkast"]').click();
    check(await practice.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Question and feedback fit on mobile " + (i + 1));
    if (i === 11) {
      const feedback = await quiz.locator("[role=status]").innerText();
      check(feedback.includes("4 av 12") && feedback.includes("4 överlämningar"), "Exercise counts correct answers and missed handoffs");
    }
    await quiz.locator(".next").click();
  }
  check((await quiz.locator(".score").innerText()) === "0 rätt av 0 besvarade", "Starting over clears previous results");
  await labs.close();
  });
  parts.push(async () => {
  const animated = await newContext({ reducedMotion: "no-preference" });
  const motionPage = await animated.newPage();
  await motionPage.goto(url);
  check(await motionPage.locator(".hero [data-reveal]").evaluateAll((els) =>
    els.length >= 5 && els.every((el) => el.classList.contains("is-visible") && getComputedStyle(el).opacity === "1")),
    "With motion the first screen is shown at once, without fading in");
  // Sections further down fade out off screen first, then wait for the scroll.
  await motionPage.waitForFunction(() => {
    const el = document.querySelector("#faq [data-reveal]");
    return !el.classList.contains("is-visible") && getComputedStyle(el).opacity === "0";
  });
  check(true, "With motion later sections wait for the scroll");
  check(await motionPage.locator("#services h2, #services .section__sub, #services .card, #prototype").evaluateAll(els =>
    els.length === 6 && els.every(el => getComputedStyle(el).opacity === "1" && getComputedStyle(el).filter === "none")),
    "Service links and prototype offer stay readable without scrolling");
  check(await motionPage.locator(".hero").evaluate((el) =>
    el.getBoundingClientRect().height <= innerHeight && getComputedStyle(el).position !== "sticky"),
    "Desktop hero fits one viewport without pinning");
  const heroTop = await motionPage.locator(".hero").evaluate((el) => el.getBoundingClientRect().top);
  await motionPage.evaluate(() => scrollTo({ top: 200, behavior: "instant" }));
  check(await motionPage.locator(".hero").evaluate((el) => el.getBoundingClientRect().top) <= heroTop - 199,
    "Hero scrolls away immediately with the document");
  await motionPage.locator("#examplesDisclosure > summary").click();
  await motionPage.locator("#demoLeads").scrollIntoViewIfNeeded();
  await motionPage.waitForFunction(() => document.querySelector("#demoLeads .demo__body").children.length > 0);
  await motionPage.locator("#tab-feedback").click();
  const stoppedDemo = await motionPage.locator("#demoLeads .demo__body").innerText();
  await motionPage.waitForTimeout(800);
  check(await motionPage.locator("#demoLeads .demo__body").innerText() === stoppedDemo, "Hidden demo stops changing");
  await motionPage.locator("#tab-leads").click();
  await motionPage.locator("#demoLeads").scrollIntoViewIfNeeded();
  await motionPage.waitForFunction(() => document.querySelector("#work-leads .demo-steps__item.is-active") !== null);
  check(true, "Returning to a cancelled example restarts it");
  for (const [tab, id] of [["leads", "demoLeads"], ["feedback", "demoFeedback"], ["report", "demoReport"]]) {
    await motionPage.locator(`#tab-${tab}`).click();
    const demo = motionPage.locator(`#${id}`);
    await demo.scrollIntoViewIfNeeded();
    await motionPage.waitForFunction(({ id, tab }) => {
      const body = document.querySelector(`#${id} .demo__body`);
      return tab === "leads" ? body.querySelector(".lead.is-in") : body.querySelector(".is-typing");
    }, { id, tab });
    const toggle = demo.locator(".demo__pause");
    await toggle.focus();
    await toggle.press("Space");
    check(await toggle.textContent() === "Fortsätt", `${tab}: keyboard pauses with a clear resume action`);
    await motionPage.evaluate(() => new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const pausedState = await demo.evaluate((el) => ({
      body: el.querySelector(".demo__body").innerHTML,
      status: el.querySelector("[data-status]").textContent,
      steps: [...el.closest(".demo-block").querySelectorAll(".demo-steps__item")].map((step) => step.className),
      animations: el.querySelector(".demo__body").getAnimations({ subtree: true }).map((animation) => animation.currentTime),
    }));
    await motionPage.waitForTimeout(1000);
    const stillPaused = await demo.evaluate((el) => ({
      body: el.querySelector(".demo__body").innerHTML,
      status: el.querySelector("[data-status]").textContent,
      steps: [...el.closest(".demo-block").querySelectorAll(".demo-steps__item")].map((step) => step.className),
      animations: el.querySelector(".demo__body").getAnimations({ subtree: true }).map((animation) => animation.currentTime),
    }));
    check(JSON.stringify(stillPaused) === JSON.stringify(pausedState),
      `${tab}: pause freezes DOM, status, steps and visual animations`);
    const originalNode = await demo.locator(".demo__body > *").first().elementHandle();
    await toggle.press("Enter");
    check(await originalNode.evaluate((el) => el.isConnected), `${tab}: resume preserves the existing demo`);
    await motionPage.waitForFunction(({ id, html }) =>
      document.querySelector(`#${id} .demo__body`).innerHTML !== html, { id, html: pausedState.body });
    check(await toggle.textContent() === "Pausa", `${tab}: progress continues after resume`);
    await toggle.click();
    await demo.locator(".demo__replay").click();
    check(!await originalNode.evaluate((el) => el.isConnected), `${tab}: replay deliberately starts fresh`);
    check(!await demo.evaluate((el) => el.classList.contains("is-paused")), `${tab}: replay clears pause`);
  }
  const report = motionPage.locator("#demoReport");
  await report.locator(".demo__pause").click();
  await motionPage.evaluate(() => {
    document.querySelector("#tab-feedback").click();
    document.querySelector("#tab-report").click();
  });
  await report.scrollIntoViewIfNeeded();
  await motionPage.waitForFunction(() =>
    document.querySelector("#work-report .demo-steps__item.is-active") !== null);
  check(!await report.evaluate((el) => el.classList.contains("is-paused")),
    "Rapid tab switches cancel a paused timer and restart unpaused");
  await motionPage.waitForFunction(() => document.querySelector("#demoReport").classList.contains("is-done"),
    null, { timeout: 60000 });
  await report.locator(".demo__pause").click();
  const completedReport = await report.locator(".demo__body").innerHTML();
  await motionPage.waitForTimeout(12500);
  check(await report.locator(".demo__body").innerHTML() === completedReport,
    "Pausing a completed demo also freezes the automatic replay delay");
  await report.locator(".demo__pause").click();
  await motionPage.waitForTimeout(500);
  check(await report.evaluate((el) => el.classList.contains("is-done")),
    "Resuming keeps the remaining delay instead of immediately replaying");
  await motionPage.waitForFunction(() => !document.querySelector("#demoReport").classList.contains("is-done"),
    null, { timeout: 14000 });
  check(true, "Automatic replay resumes after its remaining delay");
  await motionPage.setViewportSize({ width: 320, height: 812 });
  await report.scrollIntoViewIfNeeded();
  check(await report.locator(".demo__controls").evaluate((el) => {
    const controls = [...el.querySelectorAll("button")].map((button) => button.getBoundingClientRect());
    return controls.every((rect, i) => rect.left >= 0 && rect.right <= innerWidth && rect.height >= 44 &&
      (i === 0 || rect.left >= controls[i - 1].right));
  }), "Both playback controls fit at 320px with 44px touch targets");
  await motionPage.setViewportSize({ width: 1400, height: 900 });
  if (!await motionPage.locator("#difference").evaluate(el => el.open)) await motionPage.locator("#difference > summary").click();
  await motionPage.locator("#pipeline summary").click();
  await motionPage.locator("#flowSvg4").scrollIntoViewIfNeeded();
  await motionPage.waitForFunction(() => document.querySelector("#flowSvg4 .node.is-active") !== null);
  if (!await motionPage.locator("#difference").evaluate(el => el.open)) await motionPage.locator("#difference > summary").click();
  await motionPage.locator("#pipeline summary").click();
  await motionPage.waitForFunction(() => [...document.querySelectorAll("#flowSvg4 .pulse")]
    .every((el) => el.style.opacity === "0"));
  const intro = await motionPage.locator("#flowCaption4").textContent();
  await motionPage.waitForTimeout(900);
  check(await motionPage.locator("#flowCaption4").textContent() === intro, "Closed diagram stops animating");
  check(intro.startsWith("Följ en ändring"), "Closed diagram restores its intro");
  if (!await motionPage.locator("#difference").evaluate(el => el.open)) await motionPage.locator("#difference > summary").click();
  await motionPage.locator("#pipeline summary").click();
  await motionPage.locator("#flowSvg4").scrollIntoViewIfNeeded();
  await motionPage.waitForFunction(() => !document.querySelector("#flowCaption4").textContent.startsWith("Följ en ändring"));
  check(true, "Reopening restarts the diagram");
  await animated.close();
  });
  parts.push(async () => {
    for (const [width, height, path] of [[1400, 900, ""], [390, 844, ""], [320, 640, "filmer/"]]) {
      const context = await newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await page.goto(url + path);
      const at = `${path || "home"} ${width}`;
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${at}: films do not widen the page`);
      const film = page.locator("[data-film]").first();
      const id = await film.getAttribute("data-film");
      check(await page.locator("iframe").count() === 0, `${at}: no video player before a click`);
      await film.click();
      const player = page.locator(".filmruta");
      check(await player.isVisible() && (await player.locator("iframe").getAttribute("src")).startsWith(`https://www.youtube-nocookie.com/embed/${id}?`), `${at}: the film plays on the page`);
      check(await player.evaluate((el) => el.contains(document.activeElement)) && await onFirstScreen(page, ".filmruta__stang"), `${at}: the close button is reachable`);
      check(await onFirstScreen(page, ".filmruta__film") && await onFirstScreen(page, ".filmruta .btn--primary"), `${at}: the whole film and the booking button fit on the screen`);
      if (width === 390) {
        await page.setViewportSize({ width: 667, height: 375 });
        check(await page.locator(".filmruta__film").evaluate((el) => el.getBoundingClientRect().height) >= 360, "The film fills the height when the phone is turned");
        await page.setViewportSize({ width, height });
      }
      await page.keyboard.press("Escape");
      await page.locator("iframe").waitFor({ state: "detached", timeout: 2000 });
      check(!await player.isVisible() && await page.locator("iframe").count() === 0, `${at}: closing stops the film`);
      check(await film.evaluate((el) => el === document.activeElement), `${at}: focus returns to the film`);
      if (width === 1400) {
        await film.click();
        await player.locator('a[href*="cal.com"]').click();
        check(!await player.isVisible() && await page.locator("#bookSheet").evaluate((el) => el.open), "Booking from a film opens the calendar on the page");
      }
      await context.close();
    }
    const narrow = await newContext({ viewport: { width: 320, height: 640 } });
    const guide = await narrow.newPage();
    for (const path of "agent appar arkiv astra banan bilder claude cora github harness hylla lokal lon modell mote muse ova prenumeration rea resa ritning skog spel tolk trana trappa".split(" ")) {
      await guide.goto(url + path + "/", { waitUntil: "domcontentloaded" });
      const book = guide.locator(".jobb a[href*='cal.com']");
      check(await guide.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ": the guide fits a 320 px phone");
      check((await book.boundingBox()).height >= 44, path + ": the booking link in the offer is easy to tap");
    }
    await guide.setViewportSize({ width: 390, height: 844 });
    for (const path of "arkiv bilder claude harness hylla lokal mote muse ritning tolk trappa".split(" ")) {
      await guide.goto(url + path + "/", { waitUntil: "domcontentloaded" });
      check(await onFirstScreen(guide, ".steps > li:first-child h2"), path + ": the first step is visible below the question about work");
    }
    await guide.goto(url + "hylla/", { waitUntil: "load" });
    await guide.locator('[data-goatcounter-click="hylla-kopiera-2"]').click();
    await guide.locator('[data-goatcounter-click="hylla-kopiera-2"]').click();
    const after = guide.locator('.jobb-efter a[data-goatcounter-click="hylla-jobb-kopierat"]');
    check(await after.count() === 1 && await after.isVisible(), "hylla: copying the prompt shows the question once");
    await after.click();
    check(await onFirstScreen(guide, ".jobb h3"), "hylla: the question leads to the offer");
    await narrow.close();
    const noJs = await newContext({ javaScriptEnabled: false });
    const page = await noJs.newPage();
    await page.goto(url + "filmer/");
    check(await page.locator('[data-film][href^="https://www.youtube.com/shorts/"]').count() === await page.locator(".film").count(), "Films open on YouTube without JavaScript");
    await noJs.close();
  });
  await Promise.all(parts.map((part) => part()));
  check(errors.length === 0, `No browser errors: ${errors.join("; ")}`);
  console.log(`Browser tests passed (${checks} checks).`);
} finally {
  if (browser) await browser.close();
  server.kill();
}
