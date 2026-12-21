/**
 * 라이프툴즈 계산 엔진 (calc-core.js)
 * - 모든 계산은 브라우저 안에서만 실행됩니다. (서버 전송 없음)
 * - 각 함수는 입력 객체를 받아 결과 객체를 돌려주는 순수 함수입니다.
 * - 기준: 2026년 12월 (부동산 제도·출산·육아 지원 제도)
 */
(function (global, factory) {
  var core = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = core;
  }
  if (global) {
    global.CalcCore = core;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  /* ───────────────────────── 공통 유틸 ───────────────────────── */
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function clamp(v, lo, hi) {
    return Math.min(Math.max(v, lo), hi);
  }
  function floor10(v) {
    return Math.floor((v + 1e-7) / 10) * 10;
  }
  function floorUnit(v, unit) {
    return Math.floor((v + 1e-7) / unit) * unit;
  }
  function round4(v) {
    return Math.round(v * 10000) / 10000;
  }
  /** 원리금균등 월 상환액 */
  function annuityPayment(principal, annualRatePct, months) {
    principal = Math.max(0, num(principal));
    annualRatePct = Math.max(0, num(annualRatePct));
    months = Math.max(1, Math.round(num(months)));
    var r = annualRatePct / 100 / 12;
    if (r === 0) return principal / months;
    var f = Math.pow(1 + r, months);
    return (principal * r * f) / (f - 1);
  }
  /** 원리금균등 월 상환액(monthly) 기준 원금 현재가치 */
  function annuityPV(payment, annualRatePct, months) {
    payment = Math.max(0, num(payment));
    annualRatePct = Math.max(0, num(annualRatePct));
    months = Math.max(1, Math.round(num(months)));
    var r = annualRatePct / 100 / 12;
    if (r === 0) return payment * months;
    return (payment * (1 - Math.pow(1 + r, -months))) / r;
  }
  /** 원금균등: 첫 1년(최대 12개월) 동안 원금 대비 갚는 비율(원금+이자) */
  function equalPrincipalYearFactor(annualRatePct, months) {
    annualRatePct = Math.max(0, num(annualRatePct));
    months = Math.max(1, Math.round(num(months)));
    var r = annualRatePct / 100 / 12;
    var m = Math.min(12, months);
    var sumBal = 0;
    for (var k = 0; k < m; k++) sumBal += 1 - k / months;
    return m / months + r * sumBal;
  }

  /* ═════════════════════════ 1. 전월세 전환율·월세·전세대출 손익 ═════════════════════════ */

  var RENT_RULES = {
    asOf: "2026-11-26",
    baseRate: 3.25,       // 한국은행 기준금리 (2026.11.26 인상)
    premium: 2.0,         // 주택임대차보호법 시행령 제9조
    maxRate: 10.0,        // 법 제7조의2 제1호 (연 10%와 비교해 낮은 쪽)
    avgJeonseLoanRate: 4.63 // 2026.10 예금은행 전세자금대출 가중평균
  };

  function legalConversionCap(baseRate) {
    return Math.min(RENT_RULES.maxRate, num(baseRate) + RENT_RULES.premium);
  }

  function calcRent(opts) {
    opts = opts || {};
    var jeonseDeposit = Math.max(0, num(opts.jeonseDeposit));
    var monthlyDeposit = Math.max(0, num(opts.monthlyDeposit));
    var monthlyRent = Math.max(0, num(opts.monthlyRent));
    var loanAmount = Math.max(0, num(opts.loanAmount));
    var loanRate = Math.max(0, num(opts.loanRate));
    var baseRate = opts.baseRate === undefined ? RENT_RULES.baseRate : Math.max(0, num(opts.baseRate));

    var convertedDeposit = Math.max(0, jeonseDeposit - monthlyDeposit);
    var legalCap = round4(legalConversionCap(baseRate));
    var valid = convertedDeposit > 0 && monthlyRent > 0;

    var conversionRate = convertedDeposit > 0 ? round4((monthlyRent * 12 / convertedDeposit) * 100) : 0;
    var fairMonthly = Math.round((convertedDeposit * legalCap / 100) / 12);
    var overLimit = valid && monthlyRent > fairMonthly + 1;
    var excessMonthly = overLimit ? Math.round(monthlyRent - fairMonthly) : 0;
    var excessRatePp = valid && conversionRate > legalCap ? round4(conversionRate - legalCap) : 0;
    var gapToFair = valid ? Math.round(monthlyRent - fairMonthly) : 0;

    var rentYear = monthlyRent * 12;
    var loanInterestYear = Math.round(loanAmount * loanRate / 100);
    var loanInterestMonth = Math.round(loanInterestYear / 12);
    // 월세 연 부담 - 전세대출 연 이자 (양수면 전세대출이 유리)
    var annualDiff = Math.round(rentYear - loanInterestYear);
    // 대출금액 대비 월세 부담률(%) — 전세대출 금리와 비교하는 손익분기 지표
    var burdenRate = loanAmount > 0 ? round4((rentYear / loanAmount) * 100) : 0;

    var status, verdict;
    if (!valid) {
      status = "input";
      verdict = "전세보증금·월세보증금·월세를 입력해 주세요.";
    } else if (overLimit) {
      status = "over";
      verdict = "법정 전환율 상한(" + legalCap + "%)을 넘어요";
    } else {
      status = "ok";
      verdict = "법정 전환율 상한(" + legalCap + "%) 이내예요";
    }

    var loanCheaper;
    if (loanAmount <= 0) {
      loanCheaper = "none";
    } else if (annualDiff > 0) {
      loanCheaper = "loan";   // 전세대출 이자가 월세보다 적음
    } else if (annualDiff < 0) {
      loanCheaper = "rent";
    } else {
      loanCheaper = "same";
    }

    return {
      jeonseDeposit: jeonseDeposit,
      monthlyDeposit: monthlyDeposit,
      monthlyRent: monthlyRent,
      convertedDeposit: convertedDeposit,
      baseRate: baseRate,
      legalCap: legalCap,
      valid: valid,
      conversionRate: conversionRate,
      fairMonthly: fairMonthly,
      overLimit: overLimit,
      excessMonthly: excessMonthly,
      excessRatePp: excessRatePp,
      gapToFair: gapToFair,
      status: status,
      verdict: verdict,
      loanAmount: loanAmount,
      loanRate: loanRate,
      rentYear: rentYear,
      loanInterestYear: loanInterestYear,
      loanInterestMonth: loanInterestMonth,
      annualDiff: annualDiff,
      burdenRate: burdenRate,
      loanCheaper: loanCheaper
    };
  }

  /* ═════════════════════════ 2-1. 부동산 중개보수(복비) ═════════════════════════ */

  // 공인중개사법 시행규칙 별표 1 (2021.10.19 신설, 2026.8.28 시행본 동일)
  var BROKER_TABLE = {
    sale: [
      { under: 50000000, rate: 0.006, cap: 250000 },
      { under: 200000000, rate: 0.005, cap: 800000 },
      { under: 900000000, rate: 0.004, cap: null },
      { under: 1200000000, rate: 0.005, cap: null },
      { under: 1500000000, rate: 0.006, cap: null },
      { under: Infinity, rate: 0.007, cap: null }
    ],
    lease: [
      { under: 50000000, rate: 0.005, cap: 200000 },
      { under: 100000000, rate: 0.004, cap: 300000 },
      { under: 600000000, rate: 0.003, cap: null },
      { under: 1200000000, rate: 0.004, cap: null },
      { under: 1500000000, rate: 0.005, cap: null },
      { under: Infinity, rate: 0.006, cap: null }
    ]
  };

  function calcBrokerage(opts) {
    opts = opts || {};
    var dealType = opts.dealType === "sale" ? "sale" : (opts.dealType === "monthly" ? "monthly" : "jeonse");
    var price = Math.max(0, num(opts.price));
    var deposit = Math.max(0, num(opts.deposit));
    var monthlyRent = Math.max(0, num(opts.monthlyRent));

    var tradeAmount, monthlyFactor = 0;
    if (dealType === "sale") {
      tradeAmount = price;
    } else if (dealType === "jeonse") {
      tradeAmount = price;
    } else {
      // 월세: 보증금 + 월세×100, 합이 5천만 원 미만이면 보증금 + 월세×70
      var gross = deposit + monthlyRent * 100;
      if (gross < 50000000) {
        monthlyFactor = 70;
        tradeAmount = deposit + monthlyRent * 70;
      } else {
        monthlyFactor = 100;
        tradeAmount = gross;
      }
    }

    var table = dealType === "sale" ? BROKER_TABLE.sale : BROKER_TABLE.lease;
    var row = table[table.length - 1];
    for (var i = 0; i < table.length; i++) {
      if (tradeAmount < table[i].under) { row = table[i]; break; }
    }
    var rawFee = tradeAmount * row.rate;
    var fee = row.cap !== null ? Math.min(rawFee, row.cap) : rawFee;
    fee = Math.floor(fee + 1e-7);
    var vat = Math.floor(fee * 0.1 + 1e-7);
    var total = fee + vat;

    return {
      dealType: dealType,
      tradeAmount: Math.round(tradeAmount),
      monthlyFactor: monthlyFactor,
      ratePct: round4(row.rate * 100),
      cap: row.cap,
      capApplied: row.cap !== null && rawFee > row.cap,
      fee: fee,
      vat: vat,
      total: total,
      bothTotal: total * 2,
      valid: tradeAmount > 0
    };
  }

  /* ═════════════════════════ 2-2. 주택 취득세 ═════════════════════════ */

  function baseAcqRatePct(price) {
    if (price <= 600000000) return 1;
    if (price <= 900000000) {
      // 지방세법 제11조 제1항 제8호 나목: (취득가액 × 2 ÷ 3억원 − 3)%
      // 세율(소수)을 소수점 다섯째 자리에서 반올림 → 퍼센트로 소수 둘째 자리까지 (예: 7억 1.67%)
      return Math.round((price * 2 / 300000000 - 3) * 100) / 100;
    }
    return 3;
  }

  function calcAcquisitionTax(opts) {
    opts = opts || {};
    var price = Math.max(0, num(opts.price));
    var householdCount = clamp(Math.round(num(opts.householdCount) || 1), 1, 4); // 4 = 4주택 이상
    var regulated = !!opts.regulated;
    var reduction = opts.reduction || "none"; // none | first200 | first300 | birth500
    var areaOver85 = !!opts.areaOver85;

    var baseRate = baseAcqRatePct(price);
    var ratePct, rateKind;
    if (householdCount === 1) {
      ratePct = baseRate;
      rateKind = "1주택 기본세율";
    } else if (householdCount === 2) {
      if (regulated) { ratePct = 8; rateKind = "조정대상지역 2주택 중과"; }
      else { ratePct = baseRate; rateKind = "비조정지역 2주택 기본세율"; }
    } else if (householdCount === 3) {
      if (regulated) { ratePct = 12; rateKind = "조정대상지역 3주택 중과"; }
      else { ratePct = 8; rateKind = "비조정지역 3주택 중과"; }
    } else {
      ratePct = 12;
      rateKind = "4주택 이상 중과";
    }

    var acquisitionTax = floor10(price * ratePct / 100);
    // 지방교육세: 1~3% 구간은 취득세율의 10%, 8%·12% 중과는 0.4% 고정
    var eduRatePct = ratePct <= 3 ? round4(ratePct * 0.1) : 0.4;
    var educationTax = floor10(price * eduRatePct / 100);
    // 농어촌특별세: 전용 85㎡ 이하 비과세, 85㎡ 초과 시 기본 0.2% (8% 중과 0.6%, 12% 중과 1.0%)
    var ruralRatePct = 0;
    if (areaOver85) {
      ruralRatePct = ratePct === 12 ? 1.0 : (ratePct === 8 ? 0.6 : 0.2);
    }
    var ruralTaxBase = floor10(price * ruralRatePct / 100);

    // 감면 (생애최초 / 출산·양육 — 중복 불가, 하나만 적용)
    var reductionEligible = false;
    var reductionReason = "";
    var reductionLimit = 0;
    var reductionLabel = "없음";
    if (reduction === "first200" || reduction === "first300") {
      reductionLabel = "생애최초";
      reductionLimit = reduction === "first300" ? 3000000 : 2000000;
      if (householdCount !== 1) reductionReason = "생애최초 감면은 1가구 1주택만 받을 수 있어요.";
      else if (price > 1200000000) reductionReason = "취득가액 12억 원 이하만 받을 수 있어요.";
      else reductionEligible = true;
    } else if (reduction === "birth500") {
      reductionLabel = "출산·양육";
      reductionLimit = 5000000;
      if (householdCount !== 1) reductionReason = "출산·양육 감면은 1가구 1주택만 받을 수 있어요.";
      else if (price > 1200000000) reductionReason = "취득가액 12억 원 이하만 받을 수 있어요.";
      else reductionEligible = true;
    }

    var reductionAmount = 0;
    var acquisitionTaxAfter = acquisitionTax;
    var educationTaxAfter = educationTax;
    var fullExemption = false;
    if (reductionEligible && reductionLimit > 0) {
      reductionAmount = Math.min(acquisitionTax, reductionLimit);
      if (acquisitionTax <= reductionLimit) {
        // 산출세액 이하 → 취득세 전액 면제 + 지방교육세도 함께 면제
        acquisitionTaxAfter = 0;
        educationTaxAfter = 0;
        fullExemption = true;
      } else {
        acquisitionTaxAfter = acquisitionTax - reductionAmount;
        // 정액 공제는 지방교육세에 반영되지 않음
      }
    }

    // 85㎡ 초과 + 감면 시: 감면세액의 20%가 농어촌특별세로 부과
    var ruralTaxReductionAdd = (reductionAmount > 0 && areaOver85) ? floor10(reductionAmount * 0.2) : 0;
    var ruralTax = ruralTaxBase + ruralTaxReductionAdd;

    var totalTax = acquisitionTaxAfter + educationTaxAfter + ruralTax;
    var totalBeforeReduction = acquisitionTax + educationTax + ruralTaxBase;

    return {
      price: price,
      householdCount: householdCount,
      regulated: regulated,
      ratePct: ratePct,
      rateKind: rateKind,
      baseRatePct: baseRate,
      acquisitionTax: acquisitionTax,
      eduRatePct: eduRatePct,
      educationTax: educationTax,
      ruralRatePct: ruralRatePct,
      ruralTaxBase: ruralTaxBase,
      areaOver85: areaOver85,
      reduction: reduction,
      reductionLabel: reductionLabel,
      reductionLimit: reductionLimit,
      reductionEligible: reductionEligible,
      reductionReason: reductionReason,
      reductionAmount: reductionAmount,
      fullExemption: fullExemption,
      acquisitionTaxAfter: acquisitionTaxAfter,
      educationTaxAfter: educationTaxAfter,
      ruralTaxReductionAdd: ruralTaxReductionAdd,
      ruralTax: ruralTax,
      totalTax: totalTax,
      totalBeforeReduction: totalBeforeReduction,
      valid: price > 0
    };
  }

  /* ═════════════════════════ 3. DSR · 주담대 한도 ═════════════════════════ */

  // 2026년 하반기(2026.7.1~12.31) 스트레스 금리 (%p) — 은행연합회 공시·금융위 행정지도
  var DSR_RULES = {
    asOf: "2026-12-31",
    limits: { bank: 0.40, nonbank: 0.50 },
    stress: {
      capital: { variable: 3.00, mixed5: 2.40, mixed9: 1.80, mixed15: 1.20, periodic5: 1.20, periodic9: 0.90, periodic15: 0.60, fixed: 0 },
      local: { variable: 0.75, mixed5: 0.45, mixed9: 0.30, mixed15: 0.15, periodic5: 0.23, periodic9: 0.15, periodic15: 0.08, fixed: 0 }
    },
    rateTypeLabels: {
      variable: "변동형 · 고정 5년 미만",
      mixed5: "혼합형 · 고정 5~9년",
      mixed9: "혼합형 · 고정 9~15년",
      mixed15: "혼합형 · 고정 15~21년",
      periodic5: "주기형 · 주기 5~9년",
      periodic9: "주기형 · 주기 9~15년",
      periodic15: "주기형 · 주기 15~21년",
      fixed: "고정금리 21년 이상 (미적용)"
    }
  };

  function annualRepaymentFor(principal, ratePct, months, method) {
    principal = Math.max(0, num(principal));
    months = Math.max(1, Math.round(num(months)));
    if (method === "equalPrincipal") {
      return principal * equalPrincipalYearFactor(ratePct, months);
    }
    if (method === "bullet") {
      return principal * (Math.max(0, num(ratePct)) / 100);
    }
    return annuityPayment(principal, ratePct, months) * 12;
  }

  function calcDsr(opts) {
    opts = opts || {};
    var annualIncome = Math.max(0, num(opts.annualIncome));
    var existingAnnual = Math.max(0, num(opts.existingAnnual));
    var loanRate = Math.max(0, num(opts.loanRate));
    var termYears = clamp(num(opts.termYears) || 30, 1, 50);
    var months = Math.round(termYears * 12);
    var method = opts.method === "equalPrincipal" ? "equalPrincipal" : (opts.method === "bullet" ? "bullet" : "equalPayment");
    var region = opts.region === "local" ? "local" : "capital";
    var rateType = DSR_RULES.stress[region][opts.rateType] !== undefined ? opts.rateType : "variable";
    var limitKey = opts.limit === "nonbank" ? "nonbank" : "bank";
    var dsrLimit = DSR_RULES.limits[limitKey];
    var desiredLoan = Math.max(0, num(opts.desiredLoan));

    var stressRate = DSR_RULES.stress[region][rateType];
    var appliedRate = round4(loanRate + stressRate);
    var annualBudget = Math.max(0, annualIncome * dsrLimit - existingAnnual);

    var maxLoanNoStress = 0;
    var maxLoan = 0;
    if (annualBudget > 0) {
      if (method === "equalPrincipal") {
        maxLoanNoStress = annualBudget / equalPrincipalYearFactor(loanRate, months);
        maxLoan = annualBudget / equalPrincipalYearFactor(appliedRate, months);
      } else if (method === "bullet") {
        maxLoanNoStress = loanRate > 0 ? annualBudget / (loanRate / 100) : Infinity;
        maxLoan = appliedRate > 0 ? annualBudget / (appliedRate / 100) : Infinity;
      } else {
        maxLoanNoStress = annuityPV(annualBudget / 12, loanRate, months);
        maxLoan = annuityPV(annualBudget / 12, appliedRate, months);
      }
      if (!isFinite(maxLoan)) maxLoan = 0;
      if (!isFinite(maxLoanNoStress)) maxLoanNoStress = 0;
    }

    var desiredAnnualStress = annualRepaymentFor(desiredLoan, appliedRate, months, method);
    var desiredAnnualBase = annualRepaymentFor(desiredLoan, loanRate, months, method);
    var dsrStress = annualIncome > 0 ? round4(((desiredAnnualStress + existingAnnual) / annualIncome) * 100) : 0;
    var dsrBase = annualIncome > 0 ? round4(((desiredAnnualBase + existingAnnual) / annualIncome) * 100) : 0;

    var monthlyAtMax;
    if (method === "equalPrincipal") {
      var mRate = appliedRate / 100 / 12;
      monthlyAtMax = maxLoan / months + maxLoan * mRate;
    } else if (method === "bullet") {
      monthlyAtMax = maxLoan * appliedRate / 100 / 12;
    } else {
      monthlyAtMax = annualBudget / 12;
    }

    var status, verdict;
    if (annualIncome <= 0) {
      status = "input"; verdict = "연소득을 입력해 주세요.";
    } else if (desiredLoan > 0) {
      if (dsrStress <= dsrLimit * 100) { status = "pass"; verdict = "DSR 기준 이내예요"; }
      else { status = "fail"; verdict = "DSR 기준을 넘어요"; }
    } else {
      status = "limit"; verdict = "DSR 기준 예상 한도";
    }

    return {
      annualIncome: annualIncome,
      existingAnnual: existingAnnual,
      loanRate: loanRate,
      termYears: termYears,
      months: months,
      method: method,
      region: region,
      rateType: rateType,
      rateTypeLabel: DSR_RULES.rateTypeLabels[rateType],
      limitKey: limitKey,
      dsrLimitPct: round4(dsrLimit * 100),
      stressRate: stressRate,
      appliedRate: appliedRate,
      annualBudget: Math.round(annualBudget),
      maxLoan: Math.floor(maxLoan),
      maxLoanNoStress: Math.floor(maxLoanNoStress),
      maxLoanRound: floorUnit(maxLoan, 10000),
      maxLoanNoStressRound: floorUnit(maxLoanNoStress, 10000),
      monthlyAtMax: Math.round(monthlyAtMax),
      desiredLoan: desiredLoan,
      desiredAnnualStress: Math.round(desiredAnnualStress),
      desiredAnnualBase: Math.round(desiredAnnualBase),
      dsrStress: dsrStress,
      dsrBase: dsrBase,
      remainingBudget: Math.round(annualBudget),
      status: status,
      verdict: verdict
    };
  }

  /* ═════════════════════════ 4. 신생아 특례대출 ═════════════════════════ */

  var NEWBORN_RULES = {
    asOf: "2026-11-26",
    didimdol: {
      maxLoan: 400000000,      // 2025.6.27 이후 계약 — 4억 원
      prevMaxLoan: 500000000,  // 2025.6.27 이전 계약 — 5억 원
      assetLimit: 511000000,   // 2026년 순자산 5.11억 원
      priceLimit: 900000000,
      areaLimit: 85,
      baseYears: 5,
      addYears: 5,
      maxSpecialYears: 20,
      incomeBrackets: [20000000, 40000000, 60000000, 85000000, 100000000, 130000000, 150000000, 170000000, 200000000],
      rates: [
        [1.80, 1.90, 2.00, 2.05],
        [2.15, 2.25, 2.35, 2.40],
        [2.40, 2.50, 2.60, 2.65],
        [2.65, 2.75, 2.85, 2.90],
        [2.90, 3.00, 3.10, 3.20],
        [3.20, 3.30, 3.40, 3.50],
        [3.50, 3.60, 3.70, 3.80],
        [3.85, 3.95, 4.05, 4.15],
        [4.20, 4.30, 4.40, 4.50]
      ]
    },
    beotimok: {
      maxLoan: 240000000,
      prevMaxLoan: 300000000,
      assetLimit: 345000000,   // 2026년 순자산 3.45억 원
      depositLimitCapital: 500000000,
      depositLimitLocal: 400000000,
      areaLimit: 85,
      baseYears: 4,
      addYears: 4,
      maxSpecialYears: 16,
      incomeBrackets: [20000000, 40000000, 60000000, 75000000, 100000000, 130000000, 150000000, 170000000, 200000000],
      rates: [
        [1.30, 1.40, 1.50, 1.60],
        [1.60, 1.70, 1.80, 1.90],
        [1.90, 2.00, 2.10, 2.20],
        [2.20, 2.30, 2.40, 2.50],
        [2.55, 2.65, 2.75, 2.85],
        [2.90, 3.00, 3.10, 3.20],
        [3.25, 3.35, 3.45, 3.55],
        [3.60, 3.70, 3.80, 3.90],
        [4.00, 4.10, 4.20, 4.30]
      ]
    }
  };

  function incomeBracketIndex(brackets, income) {
    for (var i = 0; i < brackets.length; i++) {
      if (income <= brackets[i]) return i;
    }
    return -1;
  }

  function calcNewbornLoan(opts) {
    opts = opts || {};
    var product = opts.product === "beotimok" ? "beotimok" : "didimdol";
    var R = NEWBORN_RULES[product];
    var income = Math.max(0, num(opts.income));
    var dualIncome = !!opts.dualIncome;
    var netAssets = Math.max(0, num(opts.netAssets));
    var price = Math.max(0, num(opts.price));
    var area = Math.max(0, num(opts.area));
    var region = opts.region === "local" ? "local" : "capital";
    var firstTime = !!opts.firstTime;
    var termIdx = product === "didimdol" ? ({ 10: 0, 15: 1, 20: 2, 30: 3 }[Number(opts.termYears)] === undefined ? 3 : ({ 10: 0, 15: 1, 20: 2, 30: 3 }[Number(opts.termYears)])) : 3;
    var termYears = product === "didimdol" ? [10, 15, 20, 30][termIdx] : 30;
    var extraBirths = clamp(Math.round(num(opts.extraBirths)), 0, 4);
    var birthOk = opts.birthOk === undefined ? true : !!opts.birthOk;
    var oneHouseRefi = !!opts.oneHouseRefi;

    var reasons = [];
    if (income <= 0) reasons.push("부부합산 연소득을 입력해 주세요.");
    if (!birthOk) reasons.push("대출 접수일 기준 2년 내 출산·입양 요건이 필요해요.");
    if (income > 0) {
      if (product === "didimdol" && oneHouseRefi) {
        if (income > 130000000) reasons.push("1주택자 대환은 부부합산 연소득 1억 3,000만 원 이하만 가능해요.");
      } else if (income <= 130000000) {
        // ok (외벌이·맞벌이 모두 가능)
      } else if (dualIncome && income <= 200000000) {
        // 맞벌이: 부부 각 1.3억 원 이하 조건 (입력으로는 합산만 확인)
      } else {
        reasons.push("부부합산 연소득 기준(1억 3,000만 원, 맞벌이 2억 원)을 넘어요.");
      }
    }
    if (netAssets > R.assetLimit) {
      reasons.push("부부합산 순자산 기준(" + (product === "didimdol" ? "5억 1,100만 원" : "3억 4,500만 원") + ")을 넘어요.");
    }
    if (area > 85) {
      reasons.push("전용면적이 85㎡를 넘어요. (수도권 외 읍·면 지역은 100㎡까지)");
    }
    if (product === "didimdol") {
      if (price > R.priceLimit) reasons.push("담보주택 평가액이 9억 원을 넘어요.");
      if (oneHouseRefi && firstTime) { /* 해당 없음 */ }
    } else {
      var depLimit = region === "capital" ? R.depositLimitCapital : R.depositLimitLocal;
      if (price > depLimit) reasons.push("임차보증금이 " + (region === "capital" ? "수도권 5억 원" : "수도권 외 4억 원") + "을 넘어요.");
      if (oneHouseRefi) reasons.push("신생아 특례 버팀목(전세)은 무주택 세대주만 이용할 수 있어요.");
    }

    var idx = incomeBracketIndex(R.incomeBrackets, income);
    if (idx < 0) idx = R.rates.length - 1;
    if (income > 130000000 && (!dualIncome || oneHouseRefi)) {
      // 소득 기준 초과 — 금리 표시는 최고 구간 기준
      idx = 5;
    }

    var rowIdx = idx;
    var colIdx = 0;
    if (product === "didimdol") {
      colIdx = termIdx;
    } else {
      if (price <= 50000000) colIdx = 0;
      else if (price <= 100000000) colIdx = 1;
      else if (price <= 150000000) colIdx = 2;
      else colIdx = 3;
    }
    var baseRate = R.rates[Math.min(rowIdx, R.rates.length - 1)][colIdx];
    var rate = round4(baseRate - (region === "local" ? 0.2 : 0));

    // 한도
    var ltv = product === "didimdol" ? (firstTime && region !== "capital" ? 0.80 : 0.70) : 0.80;
    var ltvLimit = Math.floor(price * ltv);
    var dtiLimit = null;
    var limit;
    if (product === "didimdol") {
      // DTI 60%: 연간 원리금 상환액이 연소득의 60% 이내
      dtiLimit = Math.floor(annuityPV((income * 0.6) / 12, rate, termYears * 12));
      limit = Math.min(R.maxLoan, price, ltvLimit, dtiLimit);
    } else {
      limit = Math.min(R.maxLoan, price * 0.8);
    }
    limit = Math.max(0, floorUnit(limit, 10000));

    var monthlyPayment, totalInterest;
    if (product === "didimdol") {
      monthlyPayment = Math.round(annuityPayment(limit, rate, termYears * 12));
      totalInterest = Math.round(monthlyPayment * termYears * 12 - limit);
    } else {
      monthlyPayment = Math.round(limit * rate / 100 / 12); // 이자만 납부(만기일시) 기준
      totalInterest = null;
    }

    var specialYears = Math.min(R.maxSpecialYears, R.baseYears + R.addYears * extraBirths);
    var postAdd = product === "didimdol" ? (income <= 85000000 ? 0.75 : 0) : (income <= 75000000 ? 0.60 : 0);

    var incomeLabel;
    if (income <= 20000000) incomeLabel = "2,000만 원 이하";
    else if (income <= 40000000) incomeLabel = "2,000만 초과~4,000만 원 이하";
    else if (income <= 60000000) incomeLabel = "4,000만 초과~6,000만 원 이하";
    else if (income <= (product === "didimdol" ? 85000000 : 75000000)) incomeLabel = "6,000만 초과~" + (product === "didimdol" ? "8,500만" : "7,500만") + " 원 이하";
    else if (income <= 100000000) incomeLabel = (product === "didimdol" ? "8,500만" : "7,500만") + " 초과~1억 원 이하";
    else if (income <= 130000000) incomeLabel = "1억 초과~1억 3,000만 원 이하";
    else if (income <= 150000000) incomeLabel = "맞벌이 1억 3,000만 초과~1억 5,000만 원 이하";
    else if (income <= 170000000) incomeLabel = "맞벌이 1억 5,000만 초과~1억 7,000만 원 이하";
    else incomeLabel = "맞벌이 1억 7,000만 초과~2억 원 이하";

    return {
      product: product,
      income: income,
      dualIncome: dualIncome,
      netAssets: netAssets,
      price: price,
      area: area,
      region: region,
      firstTime: firstTime,
      termYears: termYears,
      extraBirths: extraBirths,
      birthOk: birthOk,
      oneHouseRefi: oneHouseRefi,
      eligible: reasons.length === 0,
      reasons: reasons,
      incomeLabel: incomeLabel,
      baseRate: baseRate,
      rate: rate,
      localDiscount: region === "local" ? 0.2 : 0,
      ltv: ltv,
      ltvLimit: ltvLimit,
      dtiLimit: dtiLimit,
      limit: limit,
      monthlyPayment: monthlyPayment,
      totalInterest: totalInterest,
      specialYears: specialYears,
      postAdd: postAdd,
      postAddRule: product === "didimdol" ? "소득 8,500만 원 이하" : "소득 7,500만 원 이하",
      maxLoan: R.maxLoan,
      assetLimit: R.assetLimit,
      priceLimit: product === "didimdol" ? R.priceLimit : (region === "capital" ? R.depositLimitCapital : R.depositLimitLocal)
    };
  }

  /* ═════════════════════════ 5. 부모급여·아동수당·첫만남이용권 ═════════════════════════ */

  var CHILD_RULES = {
    asOf: "2026-09-10",
    parentBenefit: { age0: 1000000, age1: 500000 },
    daycareFee: { age0: 584000, age1: 515000 },
    allowanceBase: 100000,
    allowanceAdd: { capital: 0, noncapital: 5000, reduce: 10000, special: 20000 },
    allowanceMonths: 156, // 13세 생일 전달까지 (2026년 개정: 2017년 이후 출생아)
    voucherFirst: 2000000,
    voucherLater: 3000000
  };

  function calcChildBenefit(opts) {
    opts = opts || {};
    var ageMonths = clamp(Math.round(num(opts.ageMonths)), 0, 23);
    var birthOrder = Math.round(num(opts.birthOrder)) === 1 ? 1 : 2; // 1=첫째, 2=둘째 이상
    var childCount = clamp(Math.round(num(opts.childCount) || 1), 1, 4);
    var care = opts.care === "daycare" ? "daycare" : "home";
    var region = CHILD_RULES.allowanceAdd[opts.region] !== undefined ? opts.region : "capital";

    var rate0 = care === "home" ? CHILD_RULES.parentBenefit.age0 : Math.max(0, CHILD_RULES.parentBenefit.age0 - CHILD_RULES.daycareFee.age0);
    var rate1 = care === "home" ? CHILD_RULES.parentBenefit.age1 : Math.max(0, CHILD_RULES.parentBenefit.age1 - CHILD_RULES.daycareFee.age1);
    var monthlyParentOne = ageMonths <= 11 ? rate0 : rate1;
    var monthlyParent = monthlyParentOne * childCount;

    var allowanceAdd = CHILD_RULES.allowanceAdd[region];
    var monthlyAllowanceOne = CHILD_RULES.allowanceBase + allowanceAdd;
    var monthlyAllowance = monthlyAllowanceOne * childCount;

    var months0 = Math.max(0, 12 - ageMonths);
    var months1 = Math.max(0, 24 - Math.max(ageMonths, 12));
    var parentRemainingOne = months0 * rate0 + months1 * rate1;
    var parentRemainingTotal = parentRemainingOne * childCount;

    var allowanceRemainingMonths = CHILD_RULES.allowanceMonths - ageMonths;
    var allowanceRemainingTotal = allowanceRemainingMonths * monthlyAllowanceOne * childCount;
    var allowanceTo24 = (24 - ageMonths) * monthlyAllowanceOne * childCount;

    var voucherOne = birthOrder === 1 ? CHILD_RULES.voucherFirst : CHILD_RULES.voucherLater;
    var voucherTotal;
    if (birthOrder === 1) {
      voucherTotal = CHILD_RULES.voucherFirst + (childCount - 1) * CHILD_RULES.voucherLater;
    } else {
      voucherTotal = CHILD_RULES.voucherLater * childCount;
    }

    var daycareFeeMonthly = (ageMonths <= 11 ? CHILD_RULES.daycareFee.age0 : CHILD_RULES.daycareFee.age1) * childCount;

    return {
      ageMonths: ageMonths,
      birthOrder: birthOrder,
      childCount: childCount,
      care: care,
      region: region,
      rate0: rate0,
      rate1: rate1,
      monthlyParentOne: monthlyParentOne,
      monthlyParent: monthlyParent,
      monthlyAllowanceOne: monthlyAllowanceOne,
      monthlyAllowance: monthlyAllowance,
      currentMonthlyCash: monthlyParent + monthlyAllowance,
      months0: months0,
      months1: months1,
      parentRemainingOne: parentRemainingOne,
      parentRemainingTotal: parentRemainingTotal,
      allowanceRemainingMonths: allowanceRemainingMonths,
      allowanceRemainingTotal: allowanceRemainingTotal,
      allowanceTo24: allowanceTo24,
      voucherOne: voucherOne,
      voucherTotal: voucherTotal,
      daycareFeeMonthly: daycareFeeMonthly,
      totalTo24: voucherTotal + parentRemainingTotal + allowanceTo24,
      totalRemaining: voucherTotal + parentRemainingTotal + allowanceRemainingTotal
    };
  }

  /* ═════════════════════════ 6. 육아휴직 급여 · 6+6 부모육아휴직제 ═════════════════════════ */

  var LEAVE_RULES = {
    asOf: "2026",
    floor: 700000,
    general: [
      { maxMonth: 3, rate: 1.0, cap: 2500000 },
      { maxMonth: 6, rate: 1.0, cap: 2000000 },
      { maxMonth: 999, rate: 0.8, cap: 1600000 }
    ],
    singleCapFirst3: 3000000,
    sixSixCaps: [2500000, 2500000, 3000000, 3500000, 4000000, 4500000],
    sixSixMonths: 6
  };

  function leaveMonthAmount(wage, rate, cap) {
    if (wage <= 0) return 0;
    var amt = Math.min(Math.floor(wage * rate), cap);
    return Math.max(LEAVE_RULES.floor, amt);
  }

  function buildLeaveRows(wage, months, commonMonths, singleParent) {
    var rows = [];
    for (var m = 1; m <= months; m++) {
      var useSixSix = commonMonths > 0 && m <= commonMonths;
      var rate, cap, kind;
      if (useSixSix) {
        rate = 1.0;
        cap = LEAVE_RULES.sixSixCaps[Math.min(m, 6) - 1];
        kind = "6+6 특례";
      } else {
        var rule = LEAVE_RULES.general[LEAVE_RULES.general.length - 1];
        for (var i = 0; i < LEAVE_RULES.general.length; i++) {
          if (m <= LEAVE_RULES.general[i].maxMonth) { rule = LEAVE_RULES.general[i]; break; }
        }
        rate = rule.rate;
        cap = rule.cap;
        if (singleParent && m <= 3) cap = LEAVE_RULES.singleCapFirst3;
        kind = "일반";
      }
      var amount = leaveMonthAmount(wage, rate, cap);
      rows.push({ month: m, kind: kind, rate: rate, cap: cap, amount: amount, wage: wage });
    }
    return rows;
  }

  function sumRows(rows) {
    var t = 0;
    for (var i = 0; i < rows.length; i++) t += rows[i].amount;
    return t;
  }

  function calcParentalLeave(opts) {
    opts = opts || {};
    var myWage = Math.max(0, num(opts.myWage));
    var myMonths = clamp(Math.round(num(opts.myMonths) || 12), 1, 18);
    var spouseWage = Math.max(0, num(opts.spouseWage));
    var spouseMonths = clamp(Math.round(num(opts.spouseMonths) || 0), 0, 18);
    var singleParent = !!opts.singleParent;
    var sixSix = !!opts.sixSix && !singleParent;

    var commonMonths = 0;
    if (sixSix) {
      commonMonths = Math.min(myMonths, spouseMonths, LEAVE_RULES.sixSixMonths);
    }

    var myRows = buildLeaveRows(myWage, myMonths, commonMonths, singleParent);
    var spouseRows = [];
    if (sixSix && spouseMonths > 0) {
      spouseRows = buildLeaveRows(spouseWage, spouseMonths, commonMonths, false);
    }

    var myTotal = sumRows(myRows);
    var spouseTotal = sumRows(spouseRows);

    // 6+6 공통 적용 여부
    var sixSixApplied = sixSix && commonMonths > 0;

    return {
      myWage: myWage,
      myMonths: myMonths,
      spouseWage: spouseWage,
      spouseMonths: spouseMonths,
      singleParent: singleParent,
      sixSix: sixSix,
      sixSixApplied: sixSixApplied,
      commonMonths: commonMonths,
      myRows: myRows,
      spouseRows: spouseRows,
      myTotal: myTotal,
      spouseTotal: spouseTotal,
      coupleTotal: myTotal + spouseTotal,
      floor: LEAVE_RULES.floor
    };
  }

  return {
    // 규칙/상수
    RENT_RULES: RENT_RULES,
    BROKER_TABLE: BROKER_TABLE,
    DSR_RULES: DSR_RULES,
    NEWBORN_RULES: NEWBORN_RULES,
    CHILD_RULES: CHILD_RULES,
    LEAVE_RULES: LEAVE_RULES,
    // 계산 함수
    calcRent: calcRent,
    calcBrokerage: calcBrokerage,
    calcAcquisitionTax: calcAcquisitionTax,
    calcDsr: calcDsr,
    calcNewbornLoan: calcNewbornLoan,
    calcChildBenefit: calcChildBenefit,
    calcParentalLeave: calcParentalLeave,
    // 유틸
    helpers: {
      annuityPayment: annuityPayment,
      annuityPV: annuityPV,
      equalPrincipalYearFactor: equalPrincipalYearFactor,
      floor10: floor10,
      floorUnit: floorUnit,
      round4: round4,
      legalConversionCap: legalConversionCap
    }
  };
});
