(() => {
  // 私營例子：美元整付即期年金年金率（%，下次生日年齡，2026 年 11 月推廣期）。設為 null 可隱藏私營一欄。
  const PRIVATE = {
    m: { 41: 4.5, 46: 4.8, 51: 5.1, 56: 5.3, 61: 5.7, 66: 6.0, 71: 6.4, 76: 7.1, 81: 7.5, 86: 8.0 },
    f: { 41: 4.4, 46: 4.6, 51: 4.9, 56: 5.1, 61: 5.4, 66: 5.8, 71: 6.1, 76: 6.7, 81: 7.0, 86: 7.4 },
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const H = window.HKMC_ANNUITY;
  const state = { sex: "m", age: 65, amt: 100 };
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const num = (v) => { const n = parseFloat(String(v).replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : null; };

  const root = document.documentElement;
  if (localStorage.getItem("big") === "1") root.classList.add("big");
  $("#fontbtn").addEventListener("click", () => {
    root.classList.toggle("big");
    localStorage.setItem("big", root.classList.contains("big") ? "1" : "0");
  });

  const privateRate = (age, sex) => {
    const tbl = PRIVATE && PRIVATE[sex];
    if (!tbl) return null;
    const keys = Object.keys(tbl).map(Number).sort((a, b) => a - b);
    const nb = age + 1;
    if (nb <= keys[0]) return tbl[keys[0]];
    if (nb >= keys[keys.length - 1]) return tbl[keys[keys.length - 1]];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (nb >= a && nb <= b) return tbl[a] + ((tbl[b] - tbl[a]) * (nb - a)) / (b - a);
    }
    return null;
  };

  const render = () => {
    const age = Math.round(state.age || 0);
    const amt = (state.amt || 0) * 10000;
    const idx = state.sex === "m" ? 0 : 1;
    const warn = [];

    const gAge = Math.min(Math.max(age, H.minAge), H.maxAge);
    const perM = H.perMillion[gAge][idx];
    if (age < H.minAge) {
      $("#r-gov").innerHTML = "未符合資格";
      $("#r-gov-s").textContent = "香港年金計劃須年滿 60 歲方可投保。";
    } else {
      $("#r-gov").innerHTML = `${money((perM * Math.min(amt, H.maxPremium)) / 1e6)}<small>／月</small>`;
      $("#r-gov-s").textContent = `${gAge} 歲${state.sex === "m" ? "先生" : "女士"}：每 100 萬每月保證派發 ${money(perM)}（年派發率約 ${((perM * 12) / 1e4).toFixed(1)}%）`;
      if (age > H.maxAge) warn.push(`86 歲或以上須致電香港年金公司 ${H.hotline} 查詢，以上以 85 歲數字估算。`);
      if (amt > H.maxPremium) warn.push("香港年金計劃每人保費上限為 500 萬，以上以 500 萬計算。");
      if (amt > 0 && amt < H.minPremium) warn.push("香港年金計劃每份保單最低保費為 5 萬。");
    }

    const pr = privateRate(age, state.sex);
    $("#prv-box").hidden = pr == null;
    if (pr != null) {
      if (age < 40 || age > 85) {
        $("#r-prv").innerHTML = "未符合資格";
        $("#r-prv-s").textContent = "此市場例子的投保年齡為 40 至 85 歲。";
      } else {
        $("#r-prv").innerHTML = `約 ${money((pr / 100) * amt / 12)}<small>／月</small>`;
        $("#r-prv-s").textContent = `年金率約 ${pr.toFixed(1)}%，含推廣折扣，折扣完結後數字會改變。`;
      }
    }

    const w = $("#r-warn");
    w.hidden = !warn.length;
    w.textContent = warn.join(" ");
    $$("#full tr").forEach((tr) => tr.classList.toggle("on", +tr.dataset.age === gAge));

    const text = `年金對比懶人包：${age} 歲${state.sex === "m" ? "先生" : "女士"}投入 ${state.amt} 萬，香港年金計劃每月約 ${age >= H.minAge ? money((perM * amt) / 1e6) : "（須年滿 60 歲）"}。詳細比較：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  };

  const sync = (key) => $$(`[data-for="${key}"] button`).forEach((b) => b.classList.toggle("sel", String(state[key]) === b.dataset.v));
  $$(".chips").forEach((box) => {
    const key = box.dataset.for;
    box.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      state[key] = key === "sex" ? b.dataset.v : num(b.dataset.v);
      if (key === "age") $("#age").value = b.dataset.v;
      sync(key); render();
    }));
  });
  ["age", "amt"].forEach((k) => $("#" + k).addEventListener("input", (e) => { state[k] = num(e.target.value); sync(k); render(); }));

  const rows = Object.keys(H.perMillion).map(Number).sort((a, b) => a - b)
    .map((a) => `<tr data-age="${a}"><td>${a} 歲</td><td>${money(H.perMillion[a][0])}</td><td>${money(H.perMillion[a][1])}</td></tr>`).join("");
  $("#full").innerHTML = `<thead><tr><th>投保年齡</th><th>先生／月</th><th>女士／月</th></tr></thead><tbody>${rows}</tbody>`;

  render();
})();
