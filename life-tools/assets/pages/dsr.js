/* DSR · 주담대 예상 한도 계산기 페이지 스크립트 */
(function () {
  "use strict";
  var C = window.CalcCore;
  var MT = window.MT;
  var form = document.getElementById("calc-form");
  if (!C || !MT || !form) return;

  function radioVal(name, fallback) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function fmtPct(v) {
    return (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1") + "%";
  }
  function wonShort(n) {
    n = Math.round(Number(n) || 0);
    var man = Math.floor(n / 10000);
    if (man >= 10000) {
      var eok = Math.floor(man / 10000);
      var rest = man % 10000;
      return eok + "억" + (rest > 0 ? " " + MT.fmt(rest) + "만" : "") + "원";
    }
    return MT.fmt(man) + "만원";
  }
  function methodLabel(m) {
    if (m === "equalPrincipal") return "원금균등";
    if (m === "bullet") return "만기일시";
    return "원리금균등";
  }

  function compute() {
    var annualIncome = MT.parseNum(MT.val("annualIncome")) * 10000;
    var existingAnnual = MT.parseNum(MT.val("existingAnnual")) * 10000;
    var loanRate = MT.parseNum(MT.val("loanRate"));
    var termYears = Number(MT.val("termYears") || 30);
    var method = radioVal("method", "equalPayment");
    var region = radioVal("region", "capital");
    var rateType = MT.val("rateType") || "variable";
    var limit = radioVal("limit", "bank");
    var desiredLoan = MT.parseNum(MT.val("desiredLoan")) * 10000;

    var r = C.calcDsr({
      annualIncome: annualIncome,
      existingAnnual: existingAnnual,
      loanRate: loanRate,
      termYears: termYears,
      method: method,
      region: region,
      rateType: rateType,
      limit: limit,
      desiredLoan: desiredLoan
    });

    MT.setText("out-max-loan", wonShort(r.maxLoanRound));
    MT.setText("out-max-no-stress", wonShort(r.maxLoanNoStressRound));
    MT.setText("out-applied-rate", fmtPct(r.appliedRate));
    MT.setText("out-base-rate", fmtPct(r.loanRate));
    MT.setText("out-stress-rate", (r.stressRate >= 0 ? "+" : "") + r.stressRate.toFixed(2) + "%p");
    MT.setText("out-dsr-limit", r.dsrLimitPct + "%");
    MT.setText("out-budget", MT.won(r.annualBudget));
    MT.setText("out-monthly-max", MT.won(r.monthlyAtMax));
    MT.setText("out-region-label", (r.region === "capital" ? "수도권·규제지역" : "지방 비규제지역") + " · " + r.rateTypeLabel);
    MT.setText("out-limit-label", r.limitKey === "bank" ? "은행권 DSR 40%" : "2금융권 DSR 50%");
    MT.setText("out-method-label", methodLabel(r.method) + " · " + r.termYears + "년");

    MT.setText("out-dsr-base", r.annualIncome > 0 ? r.dsrBase.toFixed(2) + "%" : "-");
    MT.setText("out-dsr-stress", r.annualIncome > 0 ? r.dsrStress.toFixed(2) + "%" : "-");
    MT.setText("out-desired-annual", MT.won(r.desiredAnnualStress));
    MT.setText("out-desired-loan", wonShort(r.desiredLoan));
    MT.setText("out-max-diff", wonShort(Math.max(0, r.maxLoanNoStressRound - r.maxLoanRound)));

    var badge = document.getElementById("out-dsr-badge");
    if (badge) {
      if (r.annualIncome <= 0) {
        badge.textContent = "연소득 입력";
        badge.className = "badge";
      } else if (desiredLoan <= 0) {
        badge.textContent = "DSR 한도 계산";
        badge.className = "badge badge--blue";
      } else if (r.status === "pass") {
        badge.textContent = "DSR " + r.dsrStress.toFixed(1) + "% · 기준 이내";
        badge.className = "badge badge--green";
      } else {
        badge.textContent = "DSR " + r.dsrStress.toFixed(1) + "% · 기준 초과";
        badge.className = "badge badge--red";
      }
    }

    var verdict = document.getElementById("out-verdict");
    if (verdict) {
      if (r.annualIncome <= 0) {
        verdict.textContent = "연소득을 입력하면 DSR 기준으로 빌릴 수 있는 주담대 한도를 계산해 드려요.";
      } else if (desiredLoan <= 0) {
        verdict.innerHTML = "연소득의 <strong>" + r.dsrLimitPct + "%</strong> 안에서 기존 대출을 빼고 연 <strong>" + MT.won(r.annualBudget) + "</strong>까지 원리금을 갚을 수 있어요. 스트레스 금리 <strong>" + r.stressRate.toFixed(2) + "%p</strong>를 더한 <strong>" + fmtPct(r.appliedRate) + "</strong> 기준이에요.";
      } else if (r.status === "pass") {
        verdict.innerHTML = "희망 대출 <strong>" + wonShort(r.desiredLoan) + "</strong>의 스트레스 DSR은 <strong>" + r.dsrStress.toFixed(2) + "%</strong>로 기준(" + r.dsrLimitPct + "%) 이내예요. 스트레스 미적용 DSR은 " + r.dsrBase.toFixed(2) + "%예요.";
      } else {
        verdict.innerHTML = "희망 대출 <strong>" + wonShort(r.desiredLoan) + "</strong>의 스트레스 DSR은 <strong>" + r.dsrStress.toFixed(2) + "%</strong>로 기준(" + r.dsrLimitPct + "%)을 넘어요. 기준 안의 최대 한도는 <strong>" + wonShort(r.maxLoanRound) + "</strong>이에요.";
      }
    }

    var tbody = document.getElementById("dsr-breakdown");
    if (tbody) {
      var rows = [
        ["연소득", MT.won(r.annualIncome)],
        ["DSR 규제 비율", r.dsrLimitPct + "% (" + (r.limitKey === "bank" ? "은행권" : "2금융권") + ")"],
        ["연간 원리금 상환 가능액", MT.won(r.annualBudget)],
        ["실제 적용 금리", fmtPct(r.loanRate)],
        ["스트레스 금리 반영", (r.stressRate >= 0 ? "+" : "") + r.stressRate.toFixed(2) + "%p"],
        ["DSR 산정 금리", fmtPct(r.appliedRate)],
        ["DSR 기준 최대 한도 (스트레스 적용)", wonShort(r.maxLoanRound)],
        ["스트레스 미적용 참고 한도", wonShort(r.maxLoanNoStressRound)],
        ["한도 소진 시 월 상환액 (첫 달 기준)", MT.won(r.monthlyAtMax)],
        ["기존 대출 연간 원리금", MT.won(r.existingAnnual)]
      ];
      var html = "";
      for (var i = 0; i < rows.length; i++) {
        html += "<tr><td>" + rows[i][0] + "</td><td class=\"num\">" + rows[i][1] + "</td></tr>";
      }
      tbody.innerHTML = html;
    }
  }

  MT.bindForm(form, compute);
})();
