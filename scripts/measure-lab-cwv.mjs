/**
 * Laboratório LCP/CLS via PerformanceObserver (não usa loadEventEnd).
 * Uso: node scripts/measure-lab-cwv.mjs --base http://localhost:3010 --label HEAD
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const CHROME = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://localhost:3010";
const LABEL = process.argv.includes("--label")
  ? process.argv[process.argv.indexOf("--label") + 1]
  : "run";
const RUNS = Number(process.env.LAB_RUNS || 3);

const PAGES = [
  { id: "home", path: "/" },
  { id: "course", path: "/cursos/trafego-pago-na-pratica" },
  { id: "services", path: "/trafego-pago" },
];

const VIEWPORTS = [
  { id: "desktop", width: 1365, height: 900, mobile: false },
  { id: "mobile", width: 390, height: 844, mobile: true },
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function waitForDebugger(port, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {
      // still booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Chrome debugger not ready on ${port}`);
}

async function withChrome(fn) {
  const port = await new Promise((resolve) => {
    const srv = createServer();
    srv.listen(0, "127.0.0.1", () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
  const userData = path.join(process.env.TEMP || "/tmp", `cwv-chrome-${Date.now()}-${port}`);
  mkdirSync(userData, { recursive: true });
  const child = spawn(
    CHROME,
    [
      `--remote-debugging-port=${port}`,
      `--remote-debugging-address=127.0.0.1`,
      `--user-data-dir=${userData}`,
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-dev-shm-usage",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  try {
    await waitForDebugger(port);
    return await fn(port);
  } finally {
    child.kill();
  }
}

async function cdp(port, method) {
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
  let page = targets.find((t) => t.type === "page");
  if (!page) {
    page = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
  }
  const client = await new Promise((resolve, reject) => {
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    ws.addEventListener("open", () => {
      const send = (m, p = {}) =>
        new Promise((res, rej) => {
          const msgId = ++id;
          pending.set(msgId, { res, rej });
          ws.send(JSON.stringify({ id: msgId, method: m, params: p }));
        });
      resolve({ send, close: () => ws.close() });
    });
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    });
    ws.addEventListener("error", reject);
  });
  try {
    return await method(client);
  } finally {
    client.close();
  }
}

async function measureOnce(port, url, viewport) {
  return cdp(port, async ({ send }) => {
    await send("Target.setDiscoverTargets", { discover: true });
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");
    await send("Network.setCacheDisabled", { cacheDisabled: true });
    await send("Emulation.setDeviceMetricsOverride", {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: viewport.mobile ? 2 : 1,
      mobile: viewport.mobile,
    });
    if (viewport.mobile) {
      await send("Emulation.setTouchEmulationEnabled", { enabled: true });
      await send("Network.setUserAgentOverride", {
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      });
    }

    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => {
        window.__lab = { lcp: null, cls: 0 };
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) window.__lab.lcp = last.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__lab.cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch (e) {
          window.__lab.error = String(e);
        }
      })();`,
    });

    await send("Page.navigate", { url });
    // Janela quieta para estabilizar LCP; não usar loadEventEnd como proxy.
    await new Promise((r) => setTimeout(r, 9000));
    await send("Page.captureSnapshot").catch(() => null);

    const result = await send("Runtime.evaluate", {
      expression: `(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const lcpEntries = performance.getEntriesByType("largest-contentful-paint");
        const lcpFromApi = lcpEntries.length ? lcpEntries[lcpEntries.length - 1].startTime : null;
        return JSON.stringify({
          lcp: window.__lab?.lcp ?? lcpFromApi,
          cls: window.__lab?.cls ?? null,
          error: window.__lab?.error ?? null,
          loadEventEnd: nav?.loadEventEnd ?? null,
          url: location.href,
          title: document.title,
          readyState: document.readyState
        });
      })()`,
      returnByValue: true,
    });
    return JSON.parse(result.result.value);
  });
}

async function main() {
  const rows = [];
  await withChrome(async (port) => {
    for (const page of PAGES) {
      for (const vp of VIEWPORTS) {
        const samples = [];
        for (let i = 0; i < RUNS; i++) {
          const url = `${BASE.replace(/\/$/, "")}${page.path}`;
          const sample = await measureOnce(port, url, vp);
          samples.push(sample);
          console.info("[sample]", LABEL, page.id, vp.id, i + 1, {
            lcpMs: sample.lcp,
            cls: sample.cls,
            // loadEventEnd registrado só como contexto — não substitui LCP
            loadEventEndMs: sample.loadEventEnd,
          });
        }
        const lcpValues = samples.map((s) => s.lcp).filter((v) => typeof v === "number");
        const clsValues = samples.map((s) => s.cls).filter((v) => typeof v === "number");
        rows.push({
          label: LABEL,
          page: page.id,
          path: page.path,
          viewport: vp.id,
          width: vp.width,
          height: vp.height,
          runs: RUNS,
          lcpMs: lcpValues,
          cls: clsValues,
          lcpMedianMs: lcpValues.length ? median(lcpValues) : null,
          clsMedian: clsValues.length ? median(clsValues) : null,
          cache: "disabled",
          throttling: "none (lab local)",
          note: "PerformanceObserver LCP/CLS; loadEventEnd não usado como proxy",
        });
      }
    }
  });

  const outDir = "docs/evidence/com-offer-1";
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `lab-cwv-${LABEL}.json`);
  writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, rows }, null, 2));
  console.info("[wrote]", outPath);
  for (const row of rows) {
    console.info(
      `[median] ${row.label} ${row.page}/${row.viewport} LCP=${row.lcpMedianMs?.toFixed?.(0) ?? "n/a"}ms CLS=${row.clsMedian?.toFixed?.(3) ?? "n/a"}`,
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
