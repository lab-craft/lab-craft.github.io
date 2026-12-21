/* 신생아 특례대출(디딤돌·버팀목) 자격·금리·한도 계산기 페이지 스크립트 */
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
    return Number(v).toFixed(2) + "%";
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
  function setHidden(id, hidden) {
    var el = document.getElementById(id);
    if (el) el.hidden = !!hidden;
  }

  function compute() {
    var product = radioVal("product", "didimdol");
    var isDidimdol = product === "didimdol";
    setHidden("term-wrap", !isDidimdol);
    setHidden("firsttime-wrap", !isDidimdol);
    setHidden("refi-wrap", !isDidimdol);

    var priceLabel = document.getElementById("price-label-text");
    if (priceLabel) priceLabel.textContent = isDidimdol ? "매매가·분양가 (담보주택 평가액)" : "전세 보증금 (임차보증금)";

    var r = C.calcNewbornLoan({
      product: product,
      income: MT.parseNum(MT.val("income")) * 10000,
      dualIncome: MT.checked("dualIncome"),
      netAssets: MT.parseNum(MT.val("netAssets")) * 10000,
      price: MT.parseNum(MT.val("price")) * 10000,
      area: MT.parseNum(MT.val("area")),
      region: radioVal("region", "capital"),
      firstTime: MT.checked("firstTime"),
      termYears: Number(MT.val("termYears") || 30),
      extraBirths: Number(MT.val("extraBirths") || 0),
      birthOk: MT.checked("birthOk"),
      oneHouseRefi: isDidimdol && MT.checked("oneHouseRefi")
    });

    MT.setText("out-rate", fmtPct(r.rate));
    MT.setText("out-rate-base", fmtPct(r.baseRate));
    MT.setText("out-local-discount", r.localDiscount > 0 ? "-" + r.localDiscount.toFixed(1) + "%p (지방)" : "없음 (수도권)");
    MT.setText("out-income-label", r.incomeLabel);
    MT.setText("out-limit", wonShort(r.limit));
    MT.setText("out-monthly", MT.won(r.monthlyPayment));
    MT.setText("out-monthly-label", isDidimdol ? "원리금균등 월 상환액 (" + r.termYears + "년)" : "월 이자 (만기일시 기준)");
    MT.setText("out-total-interest", r.totalInterest !== null ? MT.won(r.totalInterest) : "만기 일시 상환 (원금은 만기)");
    MT.setText("out-special-years", r.specialYears + "년");
    MT.setText("out-extra-births", r.extraBirths + "명");
    MT.setText("out-post-add", r.postAdd > 0 ? "+" + r.postAdd.toFixed(2) + "%p (" + r.postAddRule + ")" : "해당 없음 (소득 기준 초과)");
    MT.setText("out-ltv", Math.round(r.ltv * 100) + "%");
    MT.setText("out-ltv-limit", wonShort(r.ltvLimit));
    MT.setText("out-dti-limit", r.dtiLimit !== null ? wonShort(Math.floor(r.dtiLimit / 10000) * 10000) : "-");
    MT.setText("out-max-cap", wonShort(r.maxLoan));
    MT.setText("out-price-limit", wonShort(r.priceLimit));

    var eb = document.getElementById("out-eligible-badge");
    if (eb) {
      eb.textContent = r.eligible ? "신청 요건 충족" : "요건 확인 필요";
      eb.className = "badge " + (r.eligible ? "badge--green" : "badge--red");
    }
    var rb = document.getElementById("out-rate-badge");
    if (rb) {
      rb.textContent = "특례금리 기본 " + (isDidimdol ? "5년" : "4년") + " · 최장 " + r.specialYears + "년";
    }

    var note = document.getElementById("out-eligible-note");
    if (note) {
      if (r.eligible) {
        note.innerHTML = "<strong>소득·자산·주택 요건을 모두 충족해요.</strong> 실제 한도·금리는 은행 심사와 자산심사 결과에 따라 달라질 수 있어요.";
      } else {
        note.innerHTML = "<strong>아래 항목을 확인해 주세요.</strong><br>· " + r.reasons.join("<br>· ");
      }
    }

    var summary = document.getElementById("out-loan-summary");
    if (summary) {
      if (r.limit <= 0) {
        summary.textContent = "입력값을 확인하면 예상 한도와 월 상환액을 계산해 드려요.";
      } else if (isDidimdol) {
        summary.innerHTML = "최대 <strong>" + wonShort(r.maxLoan) + "</strong> 한도 안에서 ① LTV " + Math.round(r.ltv * 100) + "%(" + wonShort(r.ltvLimit) + ") ② DTI 60%(" + wonShort(Math.floor((r.dtiLimit || 0) / 10000) * 10000) + ") ③ 매매가 " + wonShort(r.price) + " 중 가장 작은 금액이 <strong>" + wonShort(r.limit) + "</strong>이에요.";
      } else {
        summary.innerHTML = "최대 <strong>" + wonShort(r.maxLoan) + "</strong> 한도와 전세보증금의 80%(" + wonShort(Math.floor(r.price * 0.8 / 10000) * 10000) + ") 중 작은 금액이 <strong>" + wonShort(r.limit) + "</strong>이에요. 2년 단위로 기한을 연장해 최장 12년까지 이용할 수 있어요(미성년 자녀가 있으면 최장 20년).";
      }
    }

    var tbody = document.getElementById("loan-breakdown");
    if (tbody) {
      var rateRow = isDidimdol
        ? ["적용 금리 (소득 " + r.incomeLabel + " · " + r.termYears + "년)", fmtPct(r.rate)]
        : ["적용 금리 (소득 " + r.incomeLabel + " · 보증금 구간)", fmtPct(r.rate)];
      var rows = [
        rateRow,
        ["지방 소재 0.2%p 인하", r.localDiscount > 0 ? "반영 (-0.2%p)" : "해당 없음"],
        ["LTV 한도", Math.round(r.ltv * 100) + "% · " + wonShort(r.ltvLimit)],
        ["DTI 60% 한도" + (isDidimdol ? "" : " (전세는 미적용)"), r.dtiLimit !== null ? wonShort(Math.floor(r.dtiLimit / 10000) * 10000) : "-"],
        ["상품 최대 한도", wonShort(r.maxLoan)],
        [isDidimdol ? "담보주택 평가액 상한 9억 원" : "임차보증금 상한", wonShort(r.priceLimit)],
        ["예상 대출 한도", wonShort(r.limit)],
        ["특례금리 적용 기간", r.specialYears + "년 (기본 " + (isDidimdol ? "5" : "4") + "년 + 추가 출산 1명당 " + (isDidimdol ? "5" : "4") + "년)"],
        ["특례 종료 후 가산", r.postAdd > 0 ? "+" + r.postAdd.toFixed(2) + "%p (" + r.postAddRule + ")" : "해당 없음"]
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
