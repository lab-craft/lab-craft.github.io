/* 부모급여 · 아동수당 · 첫만남이용권 총 수령액 계산기 페이지 스크립트 */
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
  function wonPretty(n) {
    n = Math.round(Number(n) || 0);
    if (n !== 0 && n % 10000 === 0) return MT.fmt(n / 10000) + "만원";
    return MT.won(n);
  }
  var REGION_LABEL = {
    capital: "수도권 (아동수당 월 10만 원)",
    noncapital: "비수도권 (아동수당 월 10.5만 원)",
    reduce: "인구감소지역 우대 (월 11만 원)",
    special: "인구감소지역 특별 (월 12만 원)"
  };

  function compute() {
    var ageMonths = Math.max(0, Math.min(23, Math.round(MT.parseNum(MT.val("ageMonths")))));
    var totalChildren = Number(MT.val("childCount") || 1);
    var birthOrder = totalChildren <= 1 ? 1 : 2;
    var childCount = Number(MT.val("childCountSame") || 1);
    var care = radioVal("care", "home");
    var region = MT.val("region") || "capital";

    var r = C.calcChildBenefit({
      ageMonths: ageMonths,
      birthOrder: birthOrder,
      childCount: childCount,
      care: care,
      region: region
    });

    var careLabel = care === "home" ? "가정양육" : ("어린이집 " + (ageMonths <= 11 ? "0세반" : "1세반"));
    MT.setText("out-total-all", wonPretty(r.totalRemaining));
    MT.setText("out-total-24", wonPretty(r.totalTo24));
    MT.setText("out-current-monthly", MT.won(r.currentMonthlyCash));
    MT.setText("out-parent-month", MT.won(r.monthlyParent));
    MT.setText("out-allowance-month", MT.won(r.monthlyAllowance));
    MT.setText("out-age-label", ageMonths + "개월 (만 " + Math.floor(ageMonths / 12) + "세)");
    MT.setText("out-care-label", careLabel);
    MT.setText("out-region-label", REGION_LABEL[region] || REGION_LABEL.capital);
    MT.setText("out-parent-total", wonPretty(r.parentRemainingTotal));
    MT.setText("out-allowance-total", wonPretty(r.allowanceRemainingTotal));
    MT.setText("out-voucher", wonPretty(r.voucherTotal));
    MT.setText("out-children-label", (r.birthOrder === 1 ? "첫째" : "둘째 이후") + " · 같은 월령 " + r.childCount + "명");

    var note = document.getElementById("out-daycare-note");
    if (note) {
      if (care === "daycare") {
        note.textContent = (ageMonths <= 11
          ? "0세반 보육료 월 58만 4천 원은 어린이집으로 따로 지원돼요. 부모급여는 차액 월 41만 6천 원만 현금으로 들어와요."
          : "1세반 보육료 월 51만 5천 원은 어린이집으로 지원돼요. 보육료가 부모급여(월 50만 원)보다 커서 부모급여 현금 차액은 없어요.");
      } else {
        note.textContent = "가정양육 기준이에요. 어린이집에 다니면 영유아보육료를 뺀 차액만 부모급여로 현금 지급돼요.";
      }
    }

    var sub = document.getElementById("out-total-sub");
    if (sub) {
      MT.setText("out-total-24", wonPretty(r.totalTo24));
      MT.setText("out-current-monthly-inline", MT.won(r.currentMonthlyCash));
    }

    var tbody = document.getElementById("benefit-breakdown");
    if (tbody) {
      var rows = [
        ["첫만남이용권 (" + (r.birthOrder === 1 ? "첫째 200만 원" : "둘째 이후 300만 원") + (r.childCount > 1 ? " · " + r.childCount + "명" : "") + ")", wonPretty(r.voucherTotal)],
        ["부모급여 (지금부터 23개월까지 · 0세 " + r.months0 + "개월 + 1세 " + r.months1 + "개월)", wonPretty(r.parentRemainingTotal)],
        ["아동수당 (24개월까지)", wonPretty(r.allowanceTo24)],
        ["아동수당 (지금부터 13세 생일 전달까지 " + r.allowanceRemainingMonths + "개월)", wonPretty(r.allowanceRemainingTotal)],
        ["두 돌까지 합계 (첫만남 + 부모급여 + 아동수당 24개월)", wonPretty(r.totalTo24)],
        ["13세까지 총 수령액 (첫만남 + 남은 부모급여 + 남은 아동수당)", wonPretty(r.totalRemaining)]
      ];
      var html = "";
      for (var i = 0; i < rows.length; i++) {
        html += "<tr><td>" + rows[i][0] + "</td><td class=\"num\">" + rows[i][1] + "</td></tr>";
      }
      tbody.innerHTML = html;
    }

    var monthlyTbody = document.getElementById("benefit-monthly");
    if (monthlyTbody) {
      var mrows = [
        ["부모급여 (현재 월령 기준 · " + (ageMonths <= 11 ? "만 0세" : "만 1세") + ")", MT.won(r.monthlyParentOne) + (r.childCount > 1 ? " × " + r.childCount + "명 = " + MT.won(r.monthlyParent) : "")],
        ["아동수당 (" + (region === "capital" ? "수도권" : (region === "noncapital" ? "비수도권 +0.5만" : (region === "reduce" ? "인구감소 우대 +1만" : "인구감소 특별 +2만"))) + ")", MT.won(r.monthlyAllowanceOne) + (r.childCount > 1 ? " × " + r.childCount + "명 = " + MT.won(r.monthlyAllowance) : "")],
        ["매달 현금 합계", MT.won(r.currentMonthlyCash)],
        ["어린이집 보육료 (별도 지원)" + (care === "daycare" ? "" : " · 참고"), MT.won(r.daycareFeeMonthly)]
      ];
      var mhtml = "";
      for (var j = 0; j < mrows.length; j++) {
        mhtml += "<tr><td>" + mrows[j][0] + "</td><td class=\"num\">" + mrows[j][1] + "</td></tr>";
      }
      monthlyTbody.innerHTML = mhtml;
    }
  }

  MT.bindForm(form, compute);
})();
