# 라이프툴즈 — 부동산·출산·육아 무료 계산기 6종

> **배포 주소**: https://lab-craft.github.io/life-tools/ (GitHub Pages · `lab-craft/lab-craft.github.io` 저장소의 `life-tools/` 경로)

2026년 기준 한국 부동산·출산·육아 계산기를 모은 정적(static) 웹사이트입니다. 빌드 도구 없이 HTML/CSS/JS 파일만으로 돌아가서 GitHub Pages, Cloudflare Pages, Netlify, 일반 웹호스팅 어디에나 폴더째 올리면 바로 동작합니다. 생활·금융 계산기 1호기 **머니툴즈**(https://lab-craft.github.io/money-tools/)와 상호 링크로 연결돼 있습니다.

## 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 허브(랜딩) 페이지 — 계산기 6종 카드, FAQ, 머니툴즈 링크 |
| `rent.html` | 전월세 전환율 · 적정 월세 & 전세자금대출 이자 손익 비교 (법정 상한 5.25%) |
| `realty-tax.html` | 부동산 중개보수(복비) · 주택 취득세 (매매/전세/월세, 생애최초·출산양육 감면) |
| `dsr.html` | DSR · 주담대 예상 한도 (연소득·기존대출·2026년 하반기 스트레스 DSR) |
| `newborn-loan.html` | 신생아 특례대출(디딤돌·버팀목) 자격·특례금리·한도 (2026.11.26 고시) |
| `child-benefit.html` | 부모급여 · 아동수당 · 첫만남이용권 총 수령액 (월령·자녀 수·가정양육/어린이집) |
| `parental-leave.html` | 육아휴직 급여 · 6+6 부모육아휴직제 월별·총액 (일반·한부모·6+6) |
| `config.js` | **중앙 설정** — 애드센스 ID, 계산기별 CPA 제휴 링크, 사이트 주소 |
| `assets/calc-core.js` | 계산 엔진 (순수 함수 모음) |
| `assets/common.js` | 공통 UI — 광고 슬롯·제휴 CTA 박스 렌더링, 숫자 콤마 입력 |
| `assets/style.css` | 공통 스타일 (모바일 우선, 외부 폰트/라이브러리 없음) |
| `assets/pages/*.js` | 계산기별 페이지 스크립트 |
| `sitemap.xml`, `robots.txt` | 검색엔진 색인용 |
| `assets/og-image.png` | OpenGraph 미리보기 이미지 (1200×630) |

## 애드센스·제휴 링크 넣기 (`config.js`)

- `adsense.client` / `adsense.slots.top·bottom` 에 ID를 넣고 `showPlaceholders`를 `false`로 바꾸면 상·하단 광고가 자동 표시됩니다.
- `cpa` 아래 카테고리(`rent`, `realty-tax`, `dsr`, `newborn-loan`, `child-benefit`, `parental-leave`)의 `url`만 채우면 해당 페이지 CTA 버튼이 활성화됩니다.
- `site.url`을 바꿀 때는 HTML의 `canonical` / `og:url` / `sitemap.xml` / `robots.txt`도 함께 바꿔 주세요.

## 계산 기준 (2026년 12월 확인)

- **전월세 전환율**: 한국은행 기준금리 3.25%(2026.11.26) + 2%p = 법정 상한 5.25% (연 10%와 비교해 낮은 쪽). 전세자금대출 금리 기본값은 2026년 10월 예금은행 가중평균 4.63%.
- **중개보수**: 공인중개사법 시행규칙 별표 1(매매 0.4~0.7%, 임대차 0.3~0.6%, 소액 한도액). 월세 거래금액 = 보증금 + 월세×100(5천만 원 미만이면 ×70).
- **취득세**: 1주택 6억 이하 1% · 6~9억 (가액×2÷3억−3)% · 9억 초과 3%, 조정대상지역 2주택 8%, 3주택 이상·4주택 이상 8~12%. 생애최초 감면 200만 원(일부 300만 원), 출산·양육 감면 500만 원(중복 불가, 큰 것 하나).
- **DSR**: 2026년 하반기 스트레스 금리 — 수도권·규제지역 주담대 변동형 3.0%p, 지방 비규제 0.75%p, 신용대출 등 1.5%p. 은행권 DSR 40%, 제2금융권 50%.
- **신생아 특례대출**: 2026.11.26 고시 — 디딤돌 연 1.80~4.50%(최대 4억 원), 버팀목 연 1.30~4.30%(최대 2.4억 원). 소득 1.3억(맞벌이 2억), 순자산 디딤돌 5.11억·버팀목 3.45억.
- **부모급여·아동수당·첫만남이용권**: 부모급여 0세 월 100만·1세 월 50만 원(어린이집 0세반 차액 41.6만 원), 아동수당 월 10만 원+지역 추가 0.5~2만 원(2026년 9세 미만, 2017년 이후 출생아는 13세까지), 첫만남이용권 첫째 200만·둘째 이후 300만 원.
- **육아휴직 급여**: 1~3개월 통상임금 100%·최대 250만 원(한부모 300만), 4~6개월 100%·최대 200만 원, 7개월부터 80%·최대 160만 원, 월 하한 70만 원. 6+6 부모육아휴직제 상한 월 250·250·300·350·400·450만 원.

> 세법·요율·금리는 바뀔 수 있습니다. `assets/calc-core.js` 상단의 상수(`RENT_RULES`, `BROKER_TABLE`, `DSR_RULES`, `NEWBORN_RULES`, `CHILD_RULES`, `LEAVE_RULES`)만 고치면 전체 페이지에 반영됩니다.

## 로컬에서 확인하기

```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```

### 자동 검증 (선택)

```bash
pip install quickjs lxml            # 계산 엔진 + HTML 정적 점검
python3 life-tools/tests/verify.py  # 계산 로직·페이지 스크립트·SEO·링크 점검

pip install playwright && python3 -m playwright install chromium-headless-shell
# 로컬 서버(8765)를 켠 상태에서:
BASE_URL=http://127.0.0.1:8765 python3 life-tools/tests/browser_check.py
```

모든 계산은 브라우저에서만 실행되며 입력값을 서버로 보내지 않습니다.
