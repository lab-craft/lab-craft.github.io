/* 육아휴직 급여 · 6+6 부모육아휴직제 월별·총액 계산기 페이지 스크립트 */
(function () {
  "use strict";
  var C = window.CalcCore;
  var MT = window.MT;
  var form = document.getElementById("calc-form");
  if (!C || !MT || !form) return;

  function wonPretty(n) {
    n = Math.round(Number(n) || 0);
    if (n !== 0 && n % 10000 === 0) return MT.fmt(n / 10000) + "만원";
    return MT.won(n);
  }
  function setHidden(id, hidden) {
    var el = document.getElementById(id);
    if (el) el.hidden = !!hidden;
  }
  function renderRows(tbodyId, rows) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    var html = "";
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      html +=
        "<tr>" +
          "<td>" + row.month + "개월</td>" +
          "<td>" + row.kind + " · " + Math.round(row.rate * 100) + "% (상한 " + MT.fmt(row.cap) + "원)</td>" +
          "<td class=\"num\"><strong>" + MT.fmt(row.amount) + "원</strong></td>" +
        "</tr>";
    }
    if (!rows.length) {
      html = '<tr><td colspan="3" style="text-align:center;color:#8b95a1">배우자 육아휴직 기간을 입력하면 월별 금액이 표시돼요</td></tr>';
    }
    tbody.innerHTML = html;
  }

  function compute() {
    var sixSix = MT.checked("sixSix");
    var singleParent = MT.checked("singleParent");
    setHidden("spouse-fields", !sixSix || singleParent);
    setHidden("spouse-section", !sixSix || singleParent);

    var r = C.calcParentalLeave({
      myWage: MT.parseNum(MT.val("myWage")) * 10000,
      myMonths: Number(MT.val("myMonths") || 12),
      sixSix: sixSix,
      spouseWage: MT.parseNum(MT.val("spouseWage")) * 10000,
      spouseMonths: Number(MT.val("spouseMonths") || 0),
      singleParent: singleParent
    });

    MT.setText("out-my-total", wonPretty(r.myTotal));
    MT.setText("out-my-total-2", wonPretty(r.myTotal));
    MT.setText("out-spouse-total", r.sixSixApplied ? wonPretty(r.spouseTotal) : "-");
    MT.setText("out-couple-total", r.sixSixApplied ? wonPretty(r.coupleTotal) : wonPretty(r.myTotal));
    MT.setText("out-common-months", r.sixSixApplied ? r.commonMonths + "개월" : "-");
    MT.setText("out-my-months", r.myMonths + "개월");
    MT.setText("out-spouse-months", r.sixSixApplied ? r.spouseMonths + "개월" : "-");

    var badge = document.getElementById("out-mode-badge");
    if (badge) {
      if (r.sixSixApplied) {
        badge.textContent = "6+6 부모육아휴직제 · 공통 " + r.commonMonths + "개월";
        badge.className = "badge badge--blue";
      } else if (singleParent) {
        badge.textContent = "한부모 특례 (첫 3개월 상한 300만 원)";
        badge.className = "badge badge--orange";
      } else if (sixSix) {
        badge.textContent = "6+6 공통 기간 없음 · 일반 육아휴직";
        badge.className = "badge";
      } else {
        badge.textContent = "일반 육아휴직";
        badge.className = "badge";
      }
    }

    var sub = document.getElementById("out-my-sub");
    if (sub) {
      if (r.sixSixApplied) {
        sub.innerHTML = "배우자 <strong>" + wonPretty(r.spouseTotal) + "</strong> · 부부 합계 <strong>" + wonPretty(r.coupleTotal) + "</strong>";
      } else {
        sub.innerHTML = "월 통상임금 " + wonPretty(r.myWage) + " · " + r.myMonths + "개월 기준 (세전)";
      }
    }

    var summary = document.getElementById("out-summary");
    if (summary) {
      if (r.myWage <= 0) {
        summary.textContent = "월 통상임금을 입력하면 월별 급여와 총액을 계산해 드려요.";
      } else if (r.sixSixApplied) {
        summary.innerHTML =
          "부모가 공통으로 쓴 <strong>" + r.commonMonths + "개월</strong>은 두 사람 모두 6+6 특례 상한(월 250·250·300·350·400·450만 원)이 적용돼요. " +
          "공통 기간을 넘으면 일반 기준(1~3개월 250만 · 4~6개월 200만 · 7개월부터 80% 최대 160만 원)이 적용돼요. " +
          "월 하한은 70만 원이고, 2025년 1월 1일 이후 사후지급금 없이 휴직 중 전액 받아요.";
      } else if (singleParent) {
        summary.innerHTML = "한부모 근로자는 첫 3개월 상한이 월 300만 원으로 높아요. 4~6개월은 200만 원, 7개월부터는 통상임금의 80%(최대 160만 원), 월 하한은 70만 원이에요.";
      } else {
        summary.innerHTML = "1~3개월은 통상임금 100%(최대 250만 원), 4~6개월은 100%(최대 200만 원), 7개월부터는 80%(최대 160만 원)예요. 월 하한은 70만 원이고, 2025년 1월 1일 이후 사후지급금 없이 휴직 중 전액 받아요.";
      }
    }

    renderRows("out-my-rows", r.myRows);
    renderRows("out-spouse-rows", r.spouseRows);

    var spouseTitle = document.getElementById("out-spouse-table-title");
    if (spouseTitle) {
      spouseTitle.textContent = r.sixSixApplied ? "배우자 월별 육아휴직 급여" : "배우자 월별 육아휴직 급여";
    }
  }

  MT.bindForm(form, compute);
})();
