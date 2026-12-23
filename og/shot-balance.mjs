// 平衡測試：公式對數、完整流程截圖及預覽圖（先在專案根目錄執行 python3 -m http.server 8790，再執行 node og/shot-balance.mjs）
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const { balance } = createRequire(import.meta.url)("../balance/calc.js");

// 與決策模型對數：退休夫婦，現金 30 萬、年度盈餘 5 萬、底線 20 萬
{
  const base = { status: "retired", income: 50000 / 12 + 200000 / 12, spend: 200000 / 12, cash: 300000, ci: 0 };
  const o = { floorMonths: 12, people: 2 };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1, `${a} != ${b}`);
  let r = balance({ ...base, premium: 22541 / 12, deductible: 50000 }, o);
  near(r.remain - r.floor, 27459); assert.equal(r.gap, 0);
  r = balance({ ...base, premium: 19611 / 12, deductible: 100000 }, o);
  near(r.remain - r.floor, -69611); near(r.gap, 69611);
  // 賠償上限 55 萬、帳單 75 萬：每人超出 20 萬
  r = balance({ ...base, premium: 38440 / 12, deductible: 0, limit: 550000 }, o);
  near(r.excess, 400000); near(r.remain - r.floor, -288440);
  r = balance({ ...base, premium: 38440 / 12, deductible: 0, limit: 550000 }, { ...o, bill: 180000 });
  assert.equal(r.excess, 0);
  // 在職例子
  const w = { status: "work", income: 30000, spend: 20000, premium: 5000, cash: 200000, deductible: 50000 };
  r = balance({ ...w, ci: 0 });
  assert.deepEqual([r.cap, r.over, r.load, r.remain, r.gap, r.saveMonths], [3000, 2000, "over", -150000, 270000, 54]);
  r = balance({ ...w, premium: 3000, ci: 300000 });
  assert.deepEqual([r.load, r.gap, r.remain], ["ok", 0, 174000]);
  assert.equal(balance({ ...w, ci: 0 }).pressure, 3);
  assert.equal(balance({ ...w, income: 21000, ci: 0 }).cap, 1000);
  assert.equal(balance({ ...w, income: 20000, ci: 0 }).load, "drain");
}
console.log("公式對數通過");

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9334", "--user-data-dir=/tmp/bal-chrome", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 40 && !tabs; i++) {
  await sleep(500);
  tabs = await fetch("http://127.0.0.1:9334/json").then((r) => r.json()).catch(() => null);
}
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const errors = [];
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description); });
const send = (method, params = {}) => new Promise((res) => {
  const my = ++id;
  const h = (e) => { const m = JSON.parse(e.data); if (m.id === my) { ws.removeEventListener("message", h); res(m.result); } };
  ws.addEventListener("message", h);
  ws.send(JSON.stringify({ id: my, method, params }));
});
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;
await send("Runtime.enable");
const OUT = "/tmp/bal-shots";
mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || "http://localhost:8790/";
const size = (width, height, k = 2) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile: k > 1 });
const shot = async (path) => {
  await sleep(300);
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(path, Buffer.from(data, "base64"));
};
const full = async () => size(390, Math.ceil(await ev("document.documentElement.scrollHeight")));
const click = (s) => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
const pick = async (key, v) => {
  const s = `[data-for="${key}"]:not([hidden]) [data-v="${v}"]`;
  if (await ev(`!!document.querySelector(${JSON.stringify(s)})`)) return click(s);
  await ev(`(() => { const e = document.getElementById("${key}"); e.value = "${v}"; e.dispatchEvent(new Event("input")); })()`);
};

async function run(name, a, { every = false, big = false, after } = {}) {
  await size(390, 844);
  await send("Page.navigate", { url: BASE + "balance/" });
  await sleep(900);
  await ev(`document.documentElement.classList.toggle("big", ${big})`);
  const snap = async (i) => { if (every) { await full(); await shot(`${OUT}/${name}-${i}.png`); await size(390, 844); } };
  await snap(0);
  await click('[data-go="1"]');
  if (every) { await click('[data-next="1"]'); console.log("空白提示", await ev(`document.querySelector(".err").innerText`)); }
  const order = [["status"], ["income"], ["spend"], ["premium"], ["cash"], ["deductible", "limit"], ["ci"]];
  for (let i = 0; i < 7; i++) {
    if (i === 2 && a.items) {
      await click('#spend-mode [data-v="items"]');
      for (const [k, v] of Object.entries(a.items)) await ev(`(() => { const e = document.getElementById("part-${k}"); e.value = "${v}"; e.dispatchEvent(new Event("input")); })()`);
    } else for (const k of order[i]) if (a[k] != null) await pick(k, a[k]);
    await snap(i + 1);
    await click(`[data-next="${i + 1}"]`);
  }
  if (after) await ev(after);
  await sleep(1100);
  const over = await ev("document.documentElement.scrollWidth - innerWidth");
  await full(); await shot(`${OUT}/${name}.png`);
  console.log(`\n[${name}] 橫向溢出 ${over}\n` + await ev(`["#r-verdict","#r-cap","#r-cap-p","#r-press","#r-sum","#r-gap","#r-gap-p","#r-todo-list","#r-ask","#r-text"].map((s) => document.querySelector(s).innerText).join("\\n")`));
}

const W = { status: "work", income: 30000, spend: 20000, premium: 5000, cash: 200000, deductible: 50000, limit: 8000000, ci: 0 };
await run("over-tip", W, { every: true });
await run("unknown", { ...W, premium: "unknown", deductible: "unknown", limit: "unknown", ci: "unknown" });
await run("balanced", { ...W, premium: 3000, ci: 500000 });
await run("over-stable", { ...W, ci: 1000000 }, { big: true });
await run("retired", { status: "retired", income: 20000, spend: 12000, premium: 1900, cash: 300000, deductible: 50000, limit: 8000000, ci: 0 }, { after: `document.querySelector("#opt-two").click(); document.querySelector("#opt-double").click()` });
await run("items-limit", { ...W, spend: null, items: { home: 9000, bills: 2000, food: 5000, move: 1000, parents: 3000 }, premium: 2500, deductible: 0, limit: 500000, ci: 500000 }, { every: true });
await run("immuno", { ...W, premium: 2500, limit: 1000000, ci: 1000000 }, { after: `document.querySelector('[data-opt="bill"] [data-v="1100000"]').click(); document.querySelector(".adjust").open = true; document.querySelector(".facts").open = true` });
await run("no-policy", { ...W, premium: 0, deductible: "none", limit: null });
await run("drain", { status: "retired", income: 0, spend: 12000, premium: 2000, cash: 1000000, deductible: "none", ci: 0 });

await size(1200, 630, 1);
await send("Page.navigate", { url: BASE + "og/og-balance.html" });
await sleep(800);
await shot(new URL("../og-balance.png", import.meta.url).pathname.replace(/%[0-9A-F]{2}(%[0-9A-F]{2})*/g, decodeURIComponent));
console.log("\n頁面錯誤", errors);
ws.close(); chrome.kill();
