// 平衡測試的計算公式（瀏覽器與 Node 共用；金額單位為港元，income／spend／premium 為每月）
(function (root) {
  const CAP_RATE = 0.1; // 在職人士保費上限：每月實收收入的 10%（經驗法則）

  // status: "work" 在職（停工期間沒有收入）／"retired" 退休（收入維持）
  // premium、deductible、limit、ci 可為 null，代表用戶不知道；limit 為 null 時當作帳單全數受保，其餘當作 0
  // insured 為 false 代表沒有醫保，假設入住公立醫院，不計算醫療費用
  // 醫療自付沿用決策模型：min(自付費, 帳單) + max(0, 帳單 − 自付費 − 賠償上限)
  function balance(input, opt = {}) {
    const { status, income, spend, cash, insured = true } = input;
    const { months = 12, floorMonths = 6, people = 1, premiumTimes = 1, bill = 750000 } = opt;
    const premium = (input.premium ?? 0) * premiumTimes;
    const ded = input.deductible ?? 0;
    const deductible = insured ? Math.min(ded, bill) * people : 0;
    const excess = insured && input.limit != null ? Math.max(0, bill - ded - input.limit) * people : 0;
    const pressure = (premium * 12) / spend; // 全年保費相當於多少個月的生活費
    const ci = input.ci ?? 0;

    const surplus = income - spend; // 未支付保費前的每月淨剩
    const drain = surplus <= 0;
    const cap = drain ? 0 : status === "work" ? Math.min(income * CAP_RATE, surplus) : surplus;
    const over = premium - cap;
    const load =
      drain ? "drain"
      : input.premium == null ? "unknown"
      : over > 0 ? "over"
      : "ok";

    const incomeAfter = status === "work" ? 0 : income;
    const flow = months * (incomeAfter - spend - premium);
    const remain = cash + ci - deductible - excess + flow;
    const floor = floorMonths * spend;
    const gap = Math.max(0, floor - remain);

    const net = surplus - premium; // 支付保費後的每月淨剩
    const saveMonths = gap > 0 && net > 0 ? Math.ceil(gap / net) : null;

    return { premium, deductible, excess, pressure, bill, ci, surplus, cap, over, load, flow, remain, floor, gap, net, saveMonths, months, floorMonths };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { balance, CAP_RATE };
  else root.BALANCE = { balance, CAP_RATE };
})(typeof window !== "undefined" ? window : globalThis);
