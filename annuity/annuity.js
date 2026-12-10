(() => {
  // 按父母現時實際歲數對齊（每 100 萬港元每月保證金額及年派發率）
  const ROWS = [
    { age: 60, anb: 61, gov: [5100, 4700, 6.1, 5.6], std: [4417, 4167, 5.3, 5.0], disc: [4801, 4529, 5.76, 5.43] },
    { age: 65, anb: 66, gov: [5800, 5300, 7.0, 6.4], std: [4667, 4333, 5.6, 5.2], disc: [5072, 4710, 6.09, 5.65] },
    { age: 70, anb: 71, gov: [6560, 5840, 7.9, 7.0], std: [4917, 4583, 5.9, 5.5], disc: [5344, 4982, 6.41, 5.98] },
    { age: 75, anb: 76, gov: [7360, 6420, 8.8, 7.7], std: [5417, 5167, 6.5, 6.2], disc: [5888, 5616, 7.07, 6.74] },
    { age: 80, anb: 81, gov: [8160, 7030, 9.8, 8.4], std: [5750, 5417, 6.9, 6.5], disc: [6250, 5888, 7.50, 7.07] },
  ];

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const H = window.HKMC_ANNUITY;
  const state = { sex: "m", age: 65, amt: 100, tsex: "m" };
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const num = (v) => {
    const n = parseFloat(String(v).replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : null;
  };

  // 字體放大切換
  const root = document.documentElement;
  if (localStorage.getItem("big") === "1") root.classList.add("big");
  $("#fontbtn").addEventListener("click", () => {
    root.classList.toggle("big");
    localStorage.setItem("big", root.classList.contains("big") ? "1" : "0");
  });

  const interpPrv = (age, sexIdx, key) => {
    if (age < 60 || age > 80) return null;
    for (let i = 0; i < ROWS.length; i++) {
      if (ROWS[i].age === age) return { m: ROWS[i][key][sexIdx], p: ROWS[i][key][sexIdx + 2] };
      if (i < ROWS.length - 1 && age > ROWS[i].age && age < ROWS[i + 1].age) {
        const a = ROWS[i], b = ROWS[i + 1], r = (age - a.age) / (b.age - a.age);
        return {
          m: a[key][sexIdx] + (b[key][sexIdx] - a[key][sexIdx]) * r,
          p: a[key][sexIdx + 2] + (b[key][sexIdx + 2] - a[key][sexIdx + 2]) * r,
        };
      }
    }
    return null;
  };

  const renderTable = () => {
    const t = state.tsex;
    const gAge = Math.round(state.age || 0);
    if (t === "both") {
      const body = ROWS.map((r) => `<tr class="${r.age === gAge ? "on" : ""}">
        <td>${r.age}歲<small>ANB ${r.anb}</small></td>
        <td><span class="amt-b">男 ${money(r.gov[0])}</span><span class="pct">${r.gov[2].toFixed(1)}%</span><span class="amt-b">女 ${money(r.gov[1])}</span><span class="pct">${r.gov[3].toFixed(1)}%</span></td>
        <td><span class="amt-b">男 ${money(r.std[0])}</span><span class="pct">${r.std[2].toFixed(1)}%</span><span class="amt-b">女 ${money(r.std[1])}</span><span class="pct">${r.std[3].toFixed(1)}%</span></td>
        <td><span class="amt-hi">男 約${money(r.disc[0])}</span><span class="pct">${r.disc[2].toFixed(2)}%</span><span class="amt-hi">女 約${money(r.disc[1])}</span><span class="pct">${r.disc[3].toFixed(2)}%</span></td>
      </tr>`).join("");
      $("#rate-tbl").innerHTML = `<thead><tr><th>年齡</th><th>政府年金<br>（全保證）</th><th>私營即期<br>（標準）</th><th class="hi">私營即期<br>（8%折扣*）</th></tr></thead><tbody>${body}</tbody>`;
      return;
    }
    const idx = t === "m" ? 0 : 1;
    const body = ROWS.map((r) => `<tr class="${r.age === gAge ? "on" : ""}">
      <td>${r.age}歲<small>ANB ${r.anb}</small></td>
      <td><span class="amt-b">${money(r.gov[idx])}</span><span class="pct">${r.gov[idx + 2].toFixed(1)}%</span></td>
      <td><span class="amt-b">${money(r.std[idx])}</span><span class="pct">${r.std[idx + 2].toFixed(1)}%</span></td>
      <td><span class="amt-hi">約 ${money(r.disc[idx])}</span><span class="pct">${r.disc[idx + 2].toFixed(2)}%</span></td>
    </tr>`).join("");
    $("#rate-tbl").innerHTML = `<thead><tr><th>年齡</th><th>政府年金<br>（全保證）</th><th>私營即期<br>（標準）</th><th class="hi">私營即期<br>（8%折扣*）</th></tr></thead><tbody>${body}</tbody>`;
  };

  const render = () => {
    const age = Math.round(state.age || 0);
    const amt = Math.max(0, state.amt || 0);
    const amtHKD = amt * 10000;
    const idx = state.sex === "m" ? 0 : 1;
    const warn = [];

    if (age < H.minAge) {
      $("#r-gov").innerHTML = "請私訊查詢";
      $("#r-gov-s").textContent = "須年滿 60 歲方可投保";
    } else {
      const gAge = Math.min(age, H.maxAge);
      const perM = H.perMillion[gAge][idx];
      const capHKD = Math.min(amtHKD, H.maxPremium);
      $("#r-gov").innerHTML = `${money((perM * capHKD) / 1e6)}<small>／月</small>`;
      $("#r-gov-s").textContent = `全保證・年派發率約 ${((perM * 12) / 1e4).toFixed(1)}%`;
      if (age > H.maxAge) warn.push("86 歲或以上政府年金須另行查詢，暫以 85 歲數字作參考。");
      if (amtHKD > H.maxPremium) warn.push("政府年金每人上限 500 萬港元，政府一欄以上限計算。");
      if (amtHKD > 0 && amtHKD < H.minPremium) warn.push("政府年金最低保費為 5 萬港元。");
    }

    const pStd = interpPrv(age, idx, "std");
    const pDisc = interpPrv(age, idx, "disc");
    if (!pStd || !pDisc) {
      $("#r-prv-std").innerHTML = "請私訊查詢";
      $("#r-prv-std-s").textContent = "涵蓋 40–85 歲，按年齡度身計算";
      $("#r-prv-disc").innerHTML = "請私訊查詢";
      $("#r-prv-disc-s").textContent = "按本金及推廣期計算最新折扣";
    } else {
      const scale = amt / 100;
      $("#r-prv-std").innerHTML = `${money(pStd.m * scale)}<small>／月</small>`;
      $("#r-prv-std-s").textContent = `ANB ${age + 1} 歲・標準率 ${pStd.p.toFixed(1)}%`;
      $("#r-prv-disc").innerHTML = `約 ${money(pDisc.m * scale)}<small>／月</small>`;
      $("#r-prv-disc-s").textContent = `假設 8% 折扣參考率 ${pDisc.p.toFixed(2)}%`;
    }

    if (age >= 65 && amt > 0) {
      const govM = age >= 60 ? (H.perMillion[Math.min(age, H.maxAge)][idx] * Math.min(amtHKD, H.maxPremium)) / 1e6 : 0;
      if (govM > 10900) {
        warn.push("提醒：每月年金計入長生津「每月總入息」（單身上限 $10,900／夫婦 $16,680）。");
      }
    }

    const w = $("#r-warn");
    w.hidden = !warn.length;
    w.textContent = warn.join(" ");

    renderTable();

    const shareText = `【香港年金對比懶人包】把父母積蓄變成終身月薪，兼顧防騙鎖本與退休保障（附試算器、退保價值及 4 大關鍵差異）：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(shareText);
  };

  const sync = (key) => {
    $$(`[data-for="${key}"] button`).forEach((b) => b.classList.toggle("sel", String(state[key]) === b.dataset.v));
  };

  $$(".chips").forEach((box) => {
    const key = box.dataset.for;
    box.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      state[key] = key === "sex" ? b.dataset.v : num(b.dataset.v);
      if (key === "age") $("#age").value = b.dataset.v;
      if (key === "amt") $("#amt").value = b.dataset.v;
      if (key === "sex" && state.tsex !== "both") {
        state.tsex = b.dataset.v;
        $$(".tab").forEach((t) => {
          const on = t.dataset.tsex === state.tsex;
          t.classList.toggle("on", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
      }
      sync(key);
      render();
    }));
  });

  ["age", "amt"].forEach((k) => {
    $("#" + k).addEventListener("input", (e) => {
      state[k] = num(e.target.value);
      sync(k);
      render();
    });
  });

  $$(".tab").forEach((t) => t.addEventListener("click", () => {
    state.tsex = t.dataset.tsex;
    $$(".tab").forEach((x) => {
      const on = x === t;
      x.classList.toggle("on", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderTable();
  }));

  render();
})();
