// 本地預覽年金懶人包（node og/shot-annuity.mjs）
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9333", "--user-data-dir=/tmp/rc-chrome", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 40 && !tabs; i++) {
  await sleep(500);
  tabs = await fetch("http://127.0.0.1:9333/json").then((r) => r.json()).catch(() => null);
}
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const send = (method, params = {}) => new Promise((res) => {
  const my = ++id;
  const h = (e) => { const m = JSON.parse(e.data); if (m.id === my) { ws.removeEventListener("message", h); res(m.result); } };
  ws.addEventListener("message", h);
  ws.send(JSON.stringify({ id: my, method, params }));
});
const ev = (expression) => send("Runtime.evaluate", { expression, returnByValue: true });
mkdirSync("/tmp/rc-shots", { recursive: true });

const URL = process.argv[2] || "http://localhost:8790/annuity/";
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: URL });
await sleep(1500);
const read = async () => (await ev(`[...document.querySelectorAll('.res-v,.res-s,#r-warn')].map((e) => e.innerText).join(' | ')`)).result.value;
const out = { m65: await read() };
for (const [k, js] of [
  ["f70", `document.querySelector('[data-for=sex] [data-v=f]').click(); document.querySelector('[data-for=age] [data-v="70"]').click()`],
  ["m55", `{document.querySelector('[data-for=sex] [data-v=m]').click(); const a=document.querySelector('#age'); a.value='55'; a.dispatchEvent(new Event('input'))}`],
  ["m88-600", `{const a=document.querySelector('#age'); a.value='88'; a.dispatchEvent(new Event('input')); const b=document.querySelector('#amt'); b.value='600'; b.dispatchEvent(new Event('input'))}`],
]) { await ev(js); await sleep(100); out[k] = await read(); }
await ev(`document.querySelector('#age').value='65';document.querySelector('#age').dispatchEvent(new Event('input'));document.querySelector('#amt').value='100';document.querySelector('#amt').dispatchEvent(new Event('input'))`);
const { contentSize } = await send("Page.getLayoutMetrics");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: Math.ceil(contentSize.height), deviceScaleFactor: 2, mobile: true });
await sleep(500);
const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
writeFileSync("/tmp/rc-shots/annuity.png", Buffer.from(data, "base64"));
console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill();
