// 本地預覽：用 Chrome DevTools Protocol 行一次流程，影每一版（node og/shot.mjs）
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9333", "--user-data-dir=/tmp/rc-chrome", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1500);
const tabs = await (await fetch("http://127.0.0.1:9333/json")).json();
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const send = (method, params = {}) => new Promise((res) => {
  const my = ++id;
  const h = (e) => { const m = JSON.parse(e.data); if (m.id === my) { ws.removeEventListener("message", h); res(m.result); } };
  ws.addEventListener("message", h);
  ws.send(JSON.stringify({ id: my, method, params }));
});
const ev = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
mkdirSync("/tmp/rc-shots", { recursive: true });
const shot = async (name) => {
  await sleep(400);
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  writeFileSync(`/tmp/rc-shots/${name}.png`, Buffer.from(data, "base64"));
};

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: process.argv[2] || "http://localhost:8790/" });
await sleep(1200);
const c = (s) => ev(`document.querySelector('${s}').click()`);
await shot("0");
await c('[data-go="1"]'); await c('[data-for="assets"] [data-v="300"]'); await shot("1");
await c('[data-next="1"]'); await shot("2");
await c('[data-next="2"]'); await c('[data-for="spend"] [data-v="12000"]'); await shot("3");
await c('[data-next="3"]'); await c('[data-for="income"] [data-v="4345"]'); await shot("4");
await c('[data-next="4"]'); await c('[data-for="sex"] [data-v="m"]'); await shot("5");
await c('[data-next="5"]');
const { contentSize } = await send("Page.getLayoutMetrics");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: Math.ceil(contentSize.height), deviceScaleFactor: 2, mobile: true });
await shot("6");
ws.close(); chrome.kill();
