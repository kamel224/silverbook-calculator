// 本地預覽：以 Chrome DevTools Protocol 執行一次完整流程，並為每一頁截圖（node og/shot.mjs）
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

const URL = process.argv[2] || "http://localhost:8790/";
const c = (s) => ev(`document.querySelector('${s}').click()`);
const type = (sel, v) => ev(`(() => { const el = document.querySelector('${sel}'); el.value = '${v}'; el.dispatchEvent(new Event('input')); })()`);
const fullPage = async () => {
  const { contentSize } = await send("Page.getLayoutMetrics");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: Math.ceil(contentSize.height), deviceScaleFactor: 2, mobile: true });
};
const results = {};

// em: ["mon", 月數] / ["pct", 百分比按鈕] / ["pctIn", 自行輸入百分比] / ["amt", 萬]
const pickEm = async ([how, v]) => {
  const method = how === "pctIn" ? "pct" : how;
  await c(`[data-for="emMethod"] [data-v="${method}"]`);
  if (how === "mon") await c(`[data-for="emMon"] [data-v="${v}"]`);
  if (how === "pct") await c(`[data-for="emPct"] [data-v="${v}"]`);
  if (how === "pctIn") await type("#emPct", v);
  if (how === "amt") await type("#emAmt", v);
};

const run = async (name, { assets, spend, em, oop, income, sex, age }, every = false) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: URL });
  await sleep(1200);
  if (every) await shot("0");
  await c('[data-go="1"]'); await type("#assets", assets); if (every) await shot("1");
  await c('[data-next="1"]'); await type("#spend", spend); if (every) await shot("2");
  await c('[data-next="2"]'); await pickEm(em); if (every) { await fullPage(); await shot("3"); await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); }
  if (!every) await shot(`${name}-q3`);
  await c('[data-next="3"]'); await c(`[data-for="oop"] [data-v="${oop}"]`); if (every) await shot("4");
  await c('[data-next="4"]'); await type("#income", income); if (every) await shot("5");
  await c('[data-next="5"]'); await c(`[data-for="sex"] [data-v="${sex}"]`); if (every) await shot("6");
  await c('[data-next="6"]'); await type("#age", age); if (every) await shot("7");
  await c('[data-next="7"]');
  await sleep(300);
  await fullPage();
  await shot(every ? "8" : name);
  const { result } = await ev(`({ b: document.querySelector('#r-b').innerText, bp: document.querySelector('#r-b-p').innerText, g: document.querySelector('#r-g').innerText, gp: document.querySelector('#r-g-p').innerText, c: document.querySelector('#r-c').innerText, note: document.querySelector('#r-g-note').innerText, u60: !document.querySelector('#r-u60').hidden, warn: document.querySelector('#r-warn').hidden ? '' : document.querySelector('#r-warn').innerText, head: document.querySelector('#r-head').innerText, wa: decodeURIComponent(document.querySelector('#share-wa').href.split('text=')[1]), fbShown: [...document.querySelectorAll('.dm-fb')].some((a) => !a.hidden), err: document.querySelector('.err')?.innerText || '' })`);
  results[name] = result.value;
};

await run("m65", { assets: 300, spend: 12000, em: ["mon", 24], oop: 100000, income: 4345, sex: "m", age: 65 }, true);
await run("f70-pct", { assets: 300, spend: 15000, em: ["pct", 20], oop: 200000, income: 0, sex: "f", age: 70 });
await run("m55", { assets: 500, spend: 10000, em: ["amt", 30], oop: 50000, income: 0, sex: "m", age: 55 });
await run("f88-pctIn", { assets: 800, spend: 40000, em: ["pctIn", 12], oop: 25000, income: 0, sex: "f", age: 88 });
await run("m75-over", { assets: 50, spend: 10000, em: ["mon", 36], oop: 200000, income: 0, sex: "m", age: 75 });
console.log(JSON.stringify(results, null, 2));
ws.close(); chrome.kill();
