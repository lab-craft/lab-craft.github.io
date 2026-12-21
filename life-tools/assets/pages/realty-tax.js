/* 부동산 중개보수(복비) · 주택 취득세 계산기 페이지 스크립트 */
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
  function setHidden(id, hidden) {
    var el = document.getElementById(id);
    if (el) el.hidden = !!hidden;
  }

  function compute() {
    var dealType = radioVal("dealType", "sale");
    var price = MT.parseNum(MT.val("price")) * 10000;
    var deposit = MT.parseNum(MT.val("deposit")) * 10000;
    var monthlyRent = MT.parseNum(MT.val("monthlyRent")) * 10000;

    // 표시 전환
    setHidden("price-field", dealType === "monthly");
    setHidden("monthly-fields", dealType !== "monthly");
    setHidden("sale-fields", dealType !== "sale");
    setHidden("tax-section", dealType !== "sale");
    var priceLabel = document.getElementById("price-label-text");
    if (priceLabel) {
      priceLabel.textContent = dealType === "sale" ? "매매가" : "전세 보증금";
    }
    var priceUnitHint = document.getElementById("price-hint");
    if (priceUnitHint) {
      if (dealType === "sale") priceUnitHint.innerHTML = "예: 6억 원이면 <strong>60,000</strong>을 입력하세요. 취득세와 중개보수가 함께 계산돼요.";
      else if (dealType === "jeonse") priceUnitHint.innerHTML = "예: 전세 3억 원이면 <strong>30,000</strong>을 입력하세요.";
      else priceUnitHint.innerHTML = "월세는 아래 ‘월세 보증금’과 ‘월세’에 입력하세요. 거래금액은 보증금 + 월세×100(5천만 원 미만이면 ×70)으로 계산돼요.";
    }

    /* ── 중개보수 ── */
    var b = C.calcBrokerage({
      dealType: dealType,
      price: dealType === "monthly" ? deposit : price,
      deposit: deposit,
      monthlyRent: monthlyRent
    });
    var vatOn = MT.checked("vatIncluded");
    var mainFee = vatOn ? b.total : b.fee;

    MT.setText("out-broker-main", MT.won(mainFee));
    MT.setText("out-broker-total", MT.won(b.total));
    MT.setText("out-broker-fee", MT.won(b.fee));
    MT.setText("out-broker-vat", MT.won(b.vat));
    MT.setText("out-broker-rate", fmtPct(b.ratePct));
    MT.setText("out-broker-trade", MT.won(b.tradeAmount));
    MT.setText("out-broker-both", MT.won(b.bothTotal));
    MT.setText("out-broker-kind", dealType === "sale" ? "매매" : (dealType === "jeonse" ? "전세" : "월세"));
    MT.setText("out-broker-cap-note", b.capApplied ? "한도액 " + MT.won(b.cap) + " 적용" : "한도액 없음");

    var brokerBadge = document.getElementById("out-broker-badge");
    if (brokerBadge) {
      brokerBadge.textContent = "상한요율 " + fmtPct(b.ratePct) + (b.capApplied ? " · 한도 적용" : "");
    }
    var brokerSub = document.getElementById("out-broker-sub");
    if (brokerSub) {
      brokerSub.innerHTML = "거래금액 " + MT.won(b.tradeAmount) + " × " + fmtPct(b.ratePct) +
        (b.capApplied ? " → 한도 " + MT.won(b.cap) + " 적용" : "") + " · 부가세 " + MT.won(b.vat);
    }

    var tbody = document.getElementById("broker-breakdown");
    if (tbody) {
      var rows = [];
      if (dealType === "monthly") {
        rows.push(["거래금액 계산", "보증금 " + MT.won(deposit) + " + 월세 " + MT.won(monthlyRent) + "×" + b.monthlyFactor]);
      }
      rows.push(["거래금액", MT.won(b.tradeAmount)]);
      rows.push(["상한요율", fmtPct(b.ratePct)]);
      rows.push(["중개보수 상한 (한쪽, 부가세 별도)", MT.won(b.fee)]);
      rows.push(["부가세 10% (일반과세자)", MT.won(b.vat)]);
      rows.push(["한쪽 부담 합계 (부가세 포함)", MT.won(b.total)]);
      rows.push(["양쪽 합계 (집주인 + 세입자 / 매도인 + 매수인)", MT.won(b.bothTotal)]);
      var html = "";
      for (var i = 0; i < rows.length; i++) {
        html += "<tr><td>" + rows[i][0] + "</td><td class=\"num\">" + rows[i][1] + "</td></tr>";
      }
      tbody.innerHTML = html;
    }

    /* ── 취득세 (매매만) ── */
    if (dealType === "sale") {
      var householdCount = Number(MT.val("householdCount") || 1);
      var regulated = radioVal("region", "nonreg") === "regulated";
      var reduction = MT.val("reduction") || "none";
      var areaOver85 = MT.checked("areaOver85");

      var t = C.calcAcquisitionTax({
        price: price,
        householdCount: householdCount,
        regulated: regulated,
        reduction: reduction,
        areaOver85: areaOver85
      });

      MT.setText("out-tax-main", MT.won(t.totalTax));
      MT.setText("out-tax-rate", fmtPct(t.ratePct));
      MT.setText("out-tax-rate-kind", t.rateKind);
      MT.setText("out-tax-acq", MT.won(t.acquisitionTaxAfter));
      MT.setText("out-tax-edu", MT.won(t.educationTaxAfter));
      MT.setText("out-tax-rural", MT.won(t.ruralTax));
      MT.setText("out-tax-reduction", t.reductionAmount > 0 ? "-" + MT.won(t.reductionAmount) : "0원");
      MT.setText("out-tax-before", MT.won(t.totalBeforeReduction));

      var taxBadge = document.getElementById("out-tax-badge");
      if (taxBadge) {
        taxBadge.textContent = "취득세율 " + fmtPct(t.ratePct);
        taxBadge.className = "badge " + (t.ratePct >= 8 ? "badge--red" : (t.ratePct <= 1 ? "badge--green" : "badge--orange"));
      }

      var taxNote = document.getElementById("out-tax-note");
      if (taxNote) {
        if (!t.valid) {
          taxNote.textContent = "매매가를 입력해 주세요.";
        } else if (reduction !== "none" && !t.reductionEligible) {
          taxNote.textContent = "감면 적용 불가: " + t.reductionReason + " (감면을 뺀 금액으로 계산했어요)";
        } else if (reduction !== "none" && t.fullExemption) {
          taxNote.textContent = t.reductionLabel + " 감면으로 취득세가 전액 면제돼요. 지방교육세도 함께 면제됩니다.";
        } else if (reduction !== "none") {
          taxNote.textContent = t.reductionLabel + " 감면 " + MT.won(t.reductionAmount) + "이 적용됐어요. 감면액의 20%는 농어촌특별세로 따로 붙을 수 있어요(85㎡ 초과).";
        } else {
          taxNote.textContent = "감면을 선택하면 생애최초·출산양육 감면을 반영해 드려요. 감면은 한 가지 큰 것만 적용돼요.";
        }
      }

      var taxTbody = document.getElementById("tax-breakdown");
      if (taxTbody) {
        var taxRows = [
          ["취득 당시 가액", MT.won(t.price)],
          ["적용 세율 (" + t.rateKind + ")", fmtPct(t.ratePct)],
          ["취득세 (감면 전)", MT.won(t.acquisitionTax)],
          [t.reductionLabel + " 감면", t.reductionAmount > 0 ? "-" + MT.won(t.reductionAmount) : "0원"],
          ["취득세 (감면 후)", MT.won(t.acquisitionTaxAfter)],
          ["지방교육세 (" + fmtPct(t.eduRatePct) + ")", MT.won(t.educationTaxAfter)],
          ["농어촌특별세" + (t.areaOver85 ? " (" + fmtPct(t.ruralRatePct) + (t.ruralTaxReductionAdd > 0 ? " + 감면액 20%" : "") + ")" : " (85㎡ 이하 비과세)"), MT.won(t.ruralTax)],
          ["총 납부 세액", MT.won(t.totalTax)]
        ];
        var thtml = "";
        for (var j = 0; j < taxRows.length; j++) {
          thtml += "<tr><td>" + taxRows[j][0] + "</td><td class=\"num\">" + taxRows[j][1] + "</td></tr>";
        }
        taxTbody.innerHTML = thtml;
      }
    }
  }

  MT.bindForm(form, compute);
})();
