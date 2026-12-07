// 香港年金計劃：每 HK$1,000,000 整付保費嘅保證每月年金（男, 女），按投保年齡
// 來源：https://www.hkmca.hk/chi/files/LAS60_Example_of_Guaranteed_Monthly_Annuity_Payment_Table_Chi.pdf
window.HKMC_ANNUITY = {
  source: "https://www.hkmca.hk/chi/files/LAS60_Example_of_Guaranteed_Monthly_Annuity_Payment_Table_Chi.pdf",
  minAge: 60,
  maxAge: 85,
  minPremium: 50000,
  maxPremium: 5000000,
  hotline: "2512 5000",
  perMillion: {
    60: [5100, 4700], 61: [5240, 4820], 62: [5380, 4940], 63: [5520, 5060], 64: [5660, 5180],
    65: [5800, 5300], 66: [5950, 5400], 67: [6100, 5510], 68: [6250, 5620], 69: [6400, 5730],
    70: [6560, 5840], 71: [6720, 5950], 72: [6880, 6060], 73: [7040, 6180], 74: [7200, 6300],
    75: [7360, 6420], 76: [7520, 6540], 77: [7680, 6660], 78: [7840, 6780], 79: [8000, 6900],
    80: [8160, 7030], 81: [8320, 7160], 82: [8480, 7290], 83: [8640, 7420], 84: [8800, 7550],
    85: [8960, 7680],
  },
};
