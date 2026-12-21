/* 전월세 전환율 · 적정 월세 · 전세대출 손익 계산기 페이지 스크립트 */
(function () {
  "use strict";
  var C = window.CalcCore;
  var MT = window.MT;
  var form = document.getElementById("calc-form");
  if (!C || !MT || !form) return;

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

  function fmtPct(v) {
    return (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1") + "%";
  }

  function compute() {
    var jeonseDeposit = MT.parseNum(MT.val("jeonseDeposit")) * 10000;
    var monthlyDeposit = MT.parseNum(MT.val("monthlyDeposit")) * 10000;
    var monthlyRent = MT.parseNum(MT.val("monthlyRent")) * 10000;
    var loanAmount = MT.parseNum(MT.val("loanAmount")) * 10000;
    var loanRate = MT.parseNum(MT.val("loanRate"));

    var r = C.calcRent({
      jeonseDeposit: jeonseDeposit,
      monthlyDeposit: monthlyDeposit,
      monthlyRent: monthlyRent,
      loanAmount: loanAmount,
      loanRate: loanRate
    });

    MT.setText("out-rate", fmtPct(r.conversionRate));
    MT.setText("out-verdict", r.verdict);
    MT.setText("out-cap", fmtPct(r.legalCap));
    MT.setText("out-base-rate", fmtPct(r.baseRate));
    MT.setText("out-deposit-diff", wonShort(r.convertedDeposit));
    MT.setText("out-fair-monthly", MT.won(r.fairMonthly));
    MT.setText("out-gap", r.gapToFair > 0 ? "월 " + MT.won(r.gapToFair) + " 많아요" : (r.gapToFair < 0 ? "월 " + MT.won(-r.gapToFair) + " 적어요" : "차이 없음"));
    MT.setText("out-excess", r.overLimit ? "월 " + MT.won(r.excessMonthly) + " 초과 (" + r.excessRatePp + "%p)" : "없음");

    var badge = document.getElementById("out-rate-badge");
    if (badge) {
      badge.textContent = r.status === "over" ? "법정 상한 초과" : (r.status === "ok" ? "법정 상한 이내" : "입력 대기");
      badge.className = "badge " + (r.status === "over" ? "badge--red" : (r.status === "ok" ? "badge--green" : ""));
    }

    MT.setText("out-loan-month", MT.won(r.loanInterestMonth));
    MT.setText("out-loan-year", MT.won(r.loanInterestYear));
    MT.setText("out-rent-month", MT.won(r.monthlyRent));
    MT.setText("out-rent-year", MT.won(r.rentYear));
    MT.setText("out-loan-rate", fmtPct(r.loanRate));
    MT.setText("out-burden-rate", fmtPct(r.burdenRate));

    // 연간 차이 안내
    var diffEl = document.getElementById("out-annual-diff");
    if (diffEl) {
      if (!r.valid || r.loanAmount <= 0) {
        diffEl.textContent = "대출금액·금리를 입력하면 월세와 이자를 비교해 드려요.";
      } else if (r.loanCheaper === "loan") {
        diffEl.innerHTML = "연 <strong>" + MT.won(r.annualDiff) + "</strong> 만큼 전세대출 이자가 월세보다 적어요. (월 " + MT.won(Math.round(r.annualDiff / 12)) + ")";
      } else if (r.loanCheaper === "rent") {
        diffEl.innerHTML = "연 <strong>" + MT.won(-r.annualDiff) + "</strong> 만큼 월세가 전세대출 이자보다 적어요. (월 " + MT.won(Math.round(-r.annualDiff / 12)) + ")";
      } else {
        diffEl.textContent = "월세와 전세대출 이자가 같아요.";
      }
    }

    var verdictEl = document.getElementById("out-cheaper-verdict");
    if (verdictEl) {
      if (!r.valid || r.loanAmount <= 0) {
        verdictEl.textContent = "전세대출 금액과 금리를 입력하면 손익을 바로 비교해 드려요.";
      } else if (r.burdenRate > r.loanRate + 0.0001) {
        verdictEl.innerHTML = "월세 부담률이 <strong>" + fmtPct(r.burdenRate) + "</strong>로 전세대출 금리 <strong>" + fmtPct(r.loanRate) + "</strong>보다 높아요. 이 조건이라면 전세대출을 받는 쪽이 이자 부담이 적어요.";
      } else if (r.burdenRate < r.loanRate - 0.0001) {
        verdictEl.innerHTML = "월세 부담률이 <strong>" + fmtPct(r.burdenRate) + "</strong>로 전세대출 금리 <strong>" + fmtPct(r.loanRate) + "</strong>보다 낮아요. 이 조건이라면 월세 쪽 부담이 적어요.";
      } else {
        verdictEl.textContent = "월세 부담률과 전세대출 금리가 같아요.";
      }
    }

    // 표 내역
    var tbody = document.getElementById("rent-breakdown");
    if (tbody) {
      var rows = [
        ["전세보증금", wonShort(r.jeonseDeposit)],
        ["월세보증금", wonShort(r.monthlyDeposit)],
        ["전환 대상 보증금 (전세 − 월세보증금)", wonShort(r.convertedDeposit)],
        ["내 계약의 전월세 전환율", r.valid ? fmtPct(r.conversionRate) : "-"],
        ["법정 전환율 상한 (기준금리 " + fmtPct(r.baseRate) + " + 2%p)", fmtPct(r.legalCap)],
        ["법정 상한 기준 적정 월세", MT.won(r.fairMonthly)],
        ["내 월세", MT.won(r.monthlyRent)],
        ["적정 월세와 차이", r.gapToFair >= 0 ? "+" + MT.won(r.gapToFair) : "-" + MT.won(-r.gapToFair)]
      ];
      var html = "";
      for (var i = 0; i < rows.length; i++) {
        html += "<tr><td>" + rows[i][0] + "</td><td class=\"num\">" + rows[i][1] + "</td></tr>";
      }
      tbody.innerHTML = html;
    }

    // 전세대출 vs 월세 비교 표
    var compareBody = document.getElementById("rent-compare");
    if (compareBody) {
      compareBody.innerHTML =
        "<div class=\"compare-card is-primary\">" +
          "<div class=\"compare-head\"><strong>전세대출 이자</strong><span class=\"badge badge--blue\">연 금리 " + fmtPct(r.loanRate) + "</span></div>" +
          "<p class=\"compare-monthly\"><strong>" + MT.won(r.loanInterestMonth) + "</strong><br>월 이자 (연 " + MT.won(r.loanInterestYear) + ")</p>" +
          "<ul>" +
            "<li><span>대출금액</span><b>" + wonShort(r.loanAmount) + "</b></li>" +
            "<li><span>연 이자</span><b>" + MT.won(r.loanInterestYear) + "</b></li>" +
            "<li><span>보증금 차액 대비</span><b>" + (r.convertedDeposit > 0 ? Math.round(r.loanAmount / r.convertedDeposit * 100) + "%" : "-") + "</b></li>" +
          "</ul>" +
        "</div>" +
        "<div class=\"compare-card\">" +
          "<div class=\"compare-head\"><strong>월세</strong><span class=\"badge\">보증금 " + wonShort(r.monthlyDeposit) + "</span></div>" +
          "<p class=\"compare-monthly\"><strong>" + MT.won(r.monthlyRent) + "</strong><br>월세 (연 " + MT.won(r.rentYear) + ")</p>" +
          "<ul>" +
            "<li><span>월세 부담률 (대출금 대비)</span><b>" + (r.loanAmount > 0 ? fmtPct(r.burdenRate) : "-") + "</b></li>" +
            "<li><span>전세대출 금리</span><b>" + fmtPct(r.loanRate) + "</b></li>" +
            "<li><span>손익분기</span><b>부담률 " + (r.loanAmount > 0 ? fmtPct(r.burdenRate) : "-") + " vs 금리 " + fmtPct(r.loanRate) + "</b></li>" +
          "</ul>" +
        "</div>";
    }
  }

  MT.bindForm(form, compute);
})();
