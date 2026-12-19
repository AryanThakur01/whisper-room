// Screen audit (slice 9): every screen at phone and desktop width, in every theme and mode,
// laid out as one contact sheet per screen. Needs `pnpm dev` (web and relay) running.
// Usage: pnpm audit:screens   (APP_URL, CHROME and OUT can be overridden by environment)
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const APP_URL = process.env.APP_URL ?? "http://localhost:5173";
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = resolve(process.env.OUT ?? "screen-audit");
const PORT = 9334;
const WIDTHS = [
  [390, 844],
  [1440, 900],
];
// Neumorphism is parked for now; the redesign is clay only.
const LOOKS = [
  ["clay", "light"],
  ["clay", "dark"],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A Chrome DevTools Protocol client over the browser's own WebSocket. */
async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const { webSocketDebuggerUrl } = await (
        await fetch(`http://localhost:${PORT}/json/version`)
      ).json();
      const ws = new WebSocket(webSocketDebuggerUrl);
      await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
      let id = 0;
      const pending = new Map();
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data);
        if (d.id) pending.get(d.id)?.(d);
      };
      return (method, params = {}, sessionId) =>
        new Promise((ok, fail) => {
          const n = ++id;
          pending.set(n, (d) =>
            d.error ? fail(new Error(`${method}: ${d.error.message}`)) : ok(d.result),
          );
          ws.send(JSON.stringify({ id: n, method, params, sessionId }));
        });
    } catch {
      await sleep(250);
    }
  }
  throw new Error("Chrome didn't start; set CHROME to its path");
}

/** A tab in its own browser context: separate storage, like a separate browser. */
async function openBrowser(send, [width, height]) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s("Page.enable");
  await s("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600,
  });
  const ev = async (expression) => {
    const r = await s("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return {
    ev,
    capture: async (options = {}) =>
      (await s("Page.captureScreenshot", { format: "png", ...options })).data,
    go: async (url) => (await s("Page.navigate", { url }), await sleep(3000)),
    click: async (text) => {
      await ev(`(() => { const el = [...document.querySelectorAll("button,a,[role=menuitem]")].find((e) =>
        (e.getAttribute("aria-label") || e.textContent).trim().startsWith(${JSON.stringify(text)}));
        if (!el) throw new Error("no control: " + ${JSON.stringify(text)}); el.click(); })()`);
      await sleep(1200);
    },
    type: async (label, value) => {
      await ev(`(() => { const el = document.querySelector('[aria-label=${JSON.stringify(label)}]');
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await sleep(300);
    },
    /** One screenshot per look, switching theme and mode in place like the appearance switcher. */
    shootLooks: async (name, width) => {
      const files = [];
      for (const [theme, mode] of LOOKS) {
        await ev(
          `Object.assign(document.documentElement.dataset, { theme: "${theme}", mode: "${mode}" })`,
        );
        await sleep(300);
        const { data } = await s("Page.captureScreenshot", { format: "png" });
        const file = join(OUT, "shots", `${name}-${width}-${theme}-${mode}.png`);
        await writeFile(file, Buffer.from(data, "base64"));
        files.push([`${theme} ${mode}`, file]);
      }
      return files;
    },
  };
}

/** Lays one screen's four looks side by side and screenshots that page. */
async function contactSheet(send, name, width, files) {
  const cells = files
    .map(
      ([label, file]) =>
        `<figure><img src="${pathToFileURL(file)}"><figcaption>${label}</figcaption></figure>`,
    )
    .join("");
  const html = `<!doctype html><body style="margin:0;background:#888;font:14px sans-serif">
    <h1 style="margin:8px">${name} · ${width}px</h1>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:8px">${cells}</div>
    <style>img{width:100%;display:block}figure{margin:0}figcaption{color:#fff;padding:4px}</style></body>`;
  const page = join(OUT, "shots", `${name}-${width}.html`);
  await writeFile(page, html);
  const tab = await openBrowser(send, [width < 600 ? 1600 : 2400, width < 600 ? 1000 : 700]);
  await tab.go(pathToFileURL(page).href);
  const data = await tab.capture({ captureBeyondViewport: true });
  await writeFile(join(OUT, `${name}-${width}.png`), Buffer.from(data, "base64"));
}

await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, "shots"), { recursive: true });
const profile = await mkdtemp(join(tmpdir(), "screen-audit-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

try {
  const send = await connect();
  for (const size of WIDTHS) {
    const width = size[0];
    const sheets = [];
    const host = await openBrowser(send, size);
    const guest = await openBrowser(send, size);
    await host.go(`${APP_URL}/`);
    sheets.push(["main", await host.shootLooks("main", width)]);
    await host.type("Your name", "Alice");
    await host.click("Start a chat");
    sheets.push(["waiting", await host.shootLooks("waiting", width)]);
    const link = await host.ev(`document.querySelector('[aria-label="Share link"]').value`);
    await guest.go(link);
    sheets.push(["join", await guest.shootLooks("join", width)]);
    await guest.type("Your name", "Bob");
    await guest.click("Join chat");
    await sleep(1500);
    await guest.type(
      "Message",
      "Hi Alice, this is a longer message to see how bubbles wrap on screen.",
    );
    await guest.ev(`document.querySelector("form").requestSubmit()`);
    await sleep(1500);
    sheets.push(["conversation", await host.shootLooks("conversation", width)]);
    await host.click("Verify");
    sheets.push(["verify", await host.shootLooks("verify", width)]);
    await host.ev(
      `document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`,
    );
    await sleep(500);
    await host.click("All chats");
    sheets.push(["main-with-chats", await host.shootLooks("main-with-chats", width)]);
    await host.ev(`document.querySelector('a[href^="/chats/"]').click()`);
    await sleep(1200);
    await host.click("More options");
    await host.click("End chat");
    sheets.push(["end-dialog", await host.shootLooks("end-dialog", width)]);
    await host.click("End for both of us");
    await sleep(1500);
    sheets.push(["peer-left", await guest.shootLooks("peer-left", width)]);
    for (const [name, files] of sheets) await contactSheet(send, name, width, files);
    console.log(`${width}px: ${sheets.length} screens`);
  }
  console.log(`Contact sheets in ${OUT}`);
} catch (error) {
  console.error("Audit failed:", error.message);
  process.exitCode = 1;
} finally {
  // Chrome keeps writing its profile until it has really exited.
  const exited = new Promise((r) => chrome.once("exit", r));
  chrome.kill();
  await exited;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
