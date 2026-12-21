/**
 * 라이프툴즈 중앙 설정 파일 (config.js)
 * ------------------------------------------------------------
 * 여기 값만 바꾸면 사이트 전체(모든 계산기 페이지)에 반영됩니다.
 *  - 애드센스 승인 후: adsense.client / slots 에 ID만 넣으면 상·하단 광고가 자동 표시
 *  - CPA 제휴 링크: cpa[카테고리].url 에 링크만 넣으면 CTA 박스 버튼이 활성화
 *  - 도메인 변경: site.url 을 실제 배포 주소로 바꾸고, HTML의 canonical/og:url도 같이 교체
 */
window.CALC_CONFIG = {
  site: {
    name: "라이프툴즈",
    tagline: "부동산·출산·육아 무료 계산기",
    // 실제 배포 주소 (끝에 / 없이)
    url: "https://lab-craft.github.io/life-tools",
    updated: "2026.12",
    contact: ""
  },

  // ── Google AdSense ──────────────────────────────────────────
  adsense: {
    client: "ca-pub-8457647219544588", // Google AdSense 게시자 ID
    slots: {
      top: "8148210337",    // 계산기 상단 반응형
      bottom: "2831983675"  // 계산기 하단 반응형
    },
    // ID를 넣기 전 미리보기용 회색 '광고 영역' 박스 표시 여부.
    // 실제 광고를 붙인 뒤에는 false로 바꾸면 여백이 사라집니다.
    showPlaceholders: false
  },

  // ── 제휴(CPA) CTA 박스 ──────────────────────────────────────
  // 카테고리 키: rent, realty-tax, dsr, newborn-loan, child-benefit, parental-leave
  // url 이 비어 있으면 '제휴 링크 연결 예정' 상태로 표시됩니다.
  cpa: {
    rent: {
      eyebrow: "제휴 · 전세대출 비교",
      title: "전세대출 금리, 은행·보증기관별로 한 번에 비교해 보세요",
      description: "같은 전세보증금도 은행과 보증 방식에 따라 금리·보증료가 달라요. 내 조건에 맞는 전세자금대출을 무료로 비교해 볼 수 있어요.",
      button: "전세대출 금리 비교하기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    },
    "realty-tax": {
      eyebrow: "제휴 · 부동산 세금·등기 상담",
      title: "취득세·중개보수, 계약 전에 전문가에게 한 번 확인해 보세요",
      description: "주택 수와 지역에 따라 세율이 크게 달라져요. 계약 전 세무·법무 상담으로 예상 비용을 점검해 볼 수 있어요.",
      button: "부동산 세금 상담 받아보기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    },
    dsr: {
      eyebrow: "제휴 · 주택담보대출 비교",
      title: "내 소득으로 갈아탈 수 있는 주택담보대출 금리 비교",
      description: "은행마다 금리와 한도 심사가 달라요. 내 조건에 맞는 주담대·대환 상품을 무료로 비교해 보세요.",
      button: "주담대 금리 비교하기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    },
    "newborn-loan": {
      eyebrow: "제휴 · 출산가구 주거 지원",
      title: "출산가구가 받을 수 있는 주거·금융 지원 한눈에 보기",
      description: "신생아 특례대출 외에도 아이 키우며 쓸 수 있는 정책대출·지원금을 무료로 확인해 보세요.",
      button: "출산가구 지원 확인하기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    },
    "child-benefit": {
      eyebrow: "제휴 · 태아·어린이보험 비교",
      title: "아이 태어나기 전, 태아보험·어린이보험 무료로 비교해 보세요",
      description: "출생 전 가입 시기가 중요한 보험도 한눈에 비교하고 내 아이에게 맞는 보장을 골라볼 수 있어요.",
      button: "어린이보험 비교하기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    },
    "parental-leave": {
      eyebrow: "제휴 · 육아기 생활비·보험",
      title: "육아휴직 중 줄어든 소득, 생활비 대비를 미리 점검해 보세요",
      description: "육아휴직 기간에 쓸 수 있는 생활비 대출·보험 상품을 무료로 비교해 볼 수 있어요.",
      button: "육아기 금융 상품 보기",
      url: "",
      disclosure: "이 영역은 제휴 마케팅 링크로, 이용 시 일정 수수료를 받을 수 있습니다."
    }
  },

  // 선택: Google Analytics 4 측정 ID (예: "G-XXXXXXXXXX"), 비어 있으면 미설치
  analytics: {
    ga4: ""
  }
};
