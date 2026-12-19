/* 레트로ON — 90년대 올드폰·필름 감성 카메라
   모든 사진 처리는 이 브라우저 안(Canvas)에서만 이루어지고 서버로 보내지 않는다. */
(() => {
  'use strict';

  /* ════════════════════════════ 상수 ════════════════════════════ */
  const SAMPLES = [
    { id: 'latte',  name: '카페 라떼', nameEn: 'Cafe Latte', nameJa: 'カフェラテ', src: 'assets/samples/cafe-latte.jpg',  alt: '햇살 드는 창가 카페의 라떼와 필름카메라' },
    { id: 'seoul',  name: '서울 야경', nameEn: 'Seoul Night', nameJa: 'ソウルの夜景', src: 'assets/samples/seoul-night.jpg', alt: '비 내리는 서울 골목의 밤 풍경' },
    { id: 'sunset', name: '바다 노을', nameEn: 'Sunset Beach', nameJa: '夕焼けの海', src: 'assets/samples/sunset-beach.jpg', alt: '노을 지는 바닷가' },
    { id: 'daily',  name: '햇살 산책', nameEn: 'Sunny Walk', nameJa: '日差しの散歩', src: 'assets/samples/daily-walk.jpg',    alt: '햇살 좋은 골목을 걷는 사람' },
  ];

  /* 타임머신 — 그 시절 교복·옛날 버스 창가·다방 화보 6장 (모두 오리지널 생성 이미지)
     PRO AI 타임머신(준비 중) 티저 갤러리의 원본 화보로만 쓴다. 얼굴 합성·오버레이는 없다. */
  const TM_SCENES = [
    { id: 'uniform_70s_m', name: '70s 남자 교복', nameEn: '70s Boy Uniform', nameJa: '70s 男子制服', src: 'assets/timemachine/uniform_70s_m.jpg', alt: '1970년대 남자 검은 교복 차림의 청년' },
    { id: 'uniform_70s_f', name: '70s 여자 교복', nameEn: '70s Girl Uniform', nameJa: '70s 女子制服', src: 'assets/timemachine/uniform_70s_f.jpg', alt: '1970년대 여자 교복 차림의 청춘' },
    { id: 'uniform_90s_m', name: '90s 남자 교복', nameEn: '90s Boy Uniform', nameJa: '90s 男子制服', src: 'assets/timemachine/uniform_90s_m.jpg', alt: '1990년대 남자 교복 차림의 학생' },
    { id: 'uniform_90s_f', name: '90s 여자 교복', nameEn: '90s Girl Uniform', nameJa: '90s 女子制服', src: 'assets/timemachine/uniform_90s_f.jpg', alt: '1990년대 여자 교복 차림의 학생' },
    { id: 'bus_80s_window', name: '80s 시내버스', nameEn: '80s City Bus', nameJa: '80s 市内バス', src: 'assets/timemachine/bus_80s_window.jpg', alt: '1980년대 시내버스 창가에 앉은 청년' },
    { id: 'dabang_90s', name: '90s 다방 창가', nameEn: '90s Dabang', nameJa: '90s 喫茶店', src: 'assets/timemachine/dabang_90s.jpg', alt: '1990년대 다방 창가에 앉은 여성' },
  ];

  /* 필름 10종 — 모두 오리지널 네이밍. g: 컬러 그레이드, fx: 기본 효과값 */
  const FILTERS = [
    {
      id: 'd98', name: '98 디카', nameEn: '98 Digicam', nameJa: '98 デジカメ', pro: false,
      sw: ['#dbe6c8', '#c9b278', '#3d4a39'],
      g: { sat: 0.94, exp: 0.1, con: -14, temp: 6, tint: 8, fade: 20, gam: [1.07, 1.1, 1.0], gain: [1.0, 1.0, 0.98], sh: [-0.3, 0.72, 0.5], hi: [0.55, 0.22, 0.0], mat: [1.02, 0.04, 0, 0.02, 1.0, 0.02, 0, 0.04, 0.95] },
      fx: { grain: 44, leak: 'none', vignette: 30, bloom: 26, halation: 28 },
    },
    {
      id: 'seoul', name: '서울 필름', nameEn: 'Seoul Film', nameJa: 'ソウルフィルム', pro: false,
      sw: ['#f2b45f', '#3f7f86', '#12242a'],
      g: { sat: 1.04, exp: 0.0, con: 16, temp: 4, tint: -4, fade: 10, gam: [1.03, 1.02, 1.03], gain: [1.0, 0.99, 1.0], sh: [-0.55, 0.55, 1.0], hi: [1.0, 0.42, -0.35], mat: null },
      fx: { grain: 34, leak: 'none', vignette: 24, bloom: 18, halation: 40 },
    },
    {
      id: 'dispo800', name: '일회용 800', nameEn: 'Disposable 800', nameJa: '使い捨て 800', pro: false,
      sw: ['#fff0d2', '#dc8a5c', '#1f1b24'],
      g: { sat: 1.18, exp: 0.14, con: 24, temp: -2, tint: -2, fade: 5, gam: [1.02, 1.0, 1.02], gain: [1.02, 1.0, 1.02], sh: [-0.1, 0.05, 0.45], hi: [0.55, 0.4, 0.35], mat: null },
      fx: { grain: 58, leak: 'none', vignette: 44, bloom: 14, halation: 54 },
    },
    {
      id: 'cafe400', name: '카페 400', nameEn: 'Cafe 400', nameJa: 'カフェ 400', pro: false,
      sw: ['#f8dcab', '#c88f5d', '#402b1f'],
      g: { sat: 0.86, exp: 0.16, con: -8, temp: 15, tint: 4, fade: 17, gam: [1.06, 1.03, 0.94], gain: [1.0, 0.99, 0.95], sh: [0.45, 0.3, 0.05], hi: [0.95, 0.62, 0.2], mat: null },
      fx: { grain: 30, leak: 'none', vignette: 16, bloom: 32, halation: 36 },
    },
    {
      id: 'bw400', name: '흑백 400', nameEn: 'B&W 400', nameJa: 'モノクロ 400', pro: false,
      sw: ['#ececec', '#8a8a8a', '#121212'],
      g: { sat: 0, exp: -0.02, con: 34, temp: 0, tint: 0, fade: 5, gam: [1.0, 1.0, 1.0], gain: [1.0, 1.0, 1.0], sh: [-0.1, 0.0, 0.2], hi: [0.2, 0.2, 0.25], mat: null },
      fx: { grain: 56, leak: 'none', vignette: 32, bloom: 8, halation: 20 },
    },
    {
      id: 'cream', name: '크림 웨딩', nameEn: 'Cream Wedding', nameJa: 'クリームウェディング', pro: true,
      sw: ['#fff7ec', '#f4cbc4', '#a89390'],
      g: { sat: 0.82, exp: 0.42, con: -12, temp: 10, tint: -4, fade: 26, gam: [1.13, 1.09, 1.07], gain: [1.03, 1.0, 0.98], sh: [0.5, 0.3, 0.6], hi: [0.55, 0.45, 0.45], mat: null },
      fx: { grain: 20, leak: 'none', vignette: 8, bloom: 52, halation: 46 },
    },
    {
      id: 'hongdae', name: '홍대 밤', nameEn: 'Hongdae Night', nameJa: '弘大の夜', pro: true,
      sw: ['#ff5fb6', '#5b4bff', '#0d0b28'],
      g: { sat: 1.26, exp: -0.18, con: 30, temp: -24, tint: -6, fade: 0, gam: [0.96, 0.98, 1.12], gain: [0.98, 0.96, 1.06], sh: [-0.7, 0.05, 1.0], hi: [1.0, 0.15, 0.95], mat: null },
      fx: { grain: 42, leak: 'none', vignette: 44, bloom: 36, halation: 56 },
    },
    {
      id: 'summer', name: '여름 바닷가', nameEn: 'Summer Beach', nameJa: '夏の海辺', pro: true,
      sw: ['#c4f4ec', '#22bcc8', '#075c7c'],
      g: { sat: 1.3, exp: 0.3, con: 12, temp: 4, tint: 10, fade: 4, gam: [1.02, 1.09, 1.09], gain: [0.98, 1.01, 1.04], sh: [-0.55, 0.9, 0.95], hi: [0.75, 0.7, 0.15], mat: null },
      fx: { grain: 28, leak: 'none', vignette: 14, bloom: 26, halation: 30 },
    },
    {
      id: 'europe', name: '유럽 200', nameEn: 'Europe 200', nameJa: 'ヨーロッパ 200', pro: true,
      sw: ['#ebdcae', '#8e9c62', '#35321f'],
      g: { sat: 0.92, exp: 0.06, con: 4, temp: 10, tint: 8, fade: 18, gam: [1.04, 1.05, 0.94], gain: [1.0, 1.0, 0.93], sh: [-0.25, 0.55, 0.05], hi: [0.75, 0.52, 0.12], mat: null },
      fx: { grain: 36, leak: 'none', vignette: 24, bloom: 14, halation: 28 },
    },
    {
      id: 'sunset160', name: '노을 160', nameEn: 'Sunset 160', nameJa: '夕焼け 160', pro: true,
      sw: ['#ffd57e', '#ff7a2f', '#5c1e30'],
      g: { sat: 1.22, exp: 0.1, con: 14, temp: 36, tint: -2, fade: 10, gam: [1.09, 0.98, 0.9], gain: [1.05, 0.98, 0.9], sh: [0.65, -0.05, 0.45], hi: [1.0, 0.55, 0.0], mat: null },
      fx: { grain: 38, leak: 'none', vignette: 30, bloom: 56, halation: 62 },
    },
  ];

  const SPECIAL_FRAMES = { newspaper: true, bromide: true, magazine: true, cassette: true, cinema: true, cd: true };
  const BASE_DIMS = { '3:4': [1080, 1440], '1:1': [1080, 1080], '9:16': [1080, 1920], 'polaroid': [1200, 1400], 'newspaper': [1080, 1440], 'bromide': [1080, 1440], 'magazine': [1080, 1440], 'cassette': [1080, 1440], 'cinema': [1080, 1440], 'cd': [1080, 1080] };
  const POL_MARGIN = 60;   // 폴라로이드 여백(1080 기준)
  const POL_PHOTO = 1080;
  const PREVIEW_SCALE = 0.5;
  const LIVE_SCALE = 0.34;
  const MAX_ROLL = 24;
  const LS_PREFS = 'retroon_prefs_v1';
  const LS_TASTE = 'retroon_pro_taste_v1';
  const LS_LOGO_TASTE = 'retroon_pro_logo_v1';
  const LEAK_LABEL = { none: '없음', left: '왼쪽', right: '오른쪽', top: '상단', diag: '대각선', random: '랜덤' };
  const LEAK_SIDES = ['left', 'right', 'top', 'diag'];
  function randomLeakSide(exclude) {
    const pool = LEAK_SIDES.filter((s) => s !== exclude);
    return pool[Math.floor(Math.random() * pool.length)] || 'left';
  }
  const STAMP_LABEL = { '98': "'98 12 19", '26': "'26 12 19", today: '오늘 날짜', off: '끄기' };

  /* ════════════════════════════ 다국어 (KO / EN / JA) ════════════════════════════ */
  const LANGS = ['ko', 'en', 'ja'];
  const LS_LANG = 'retroon_lang';
  let lang = 'ko';

  const I18N = {
    ko: {
      'meta.title': '레트로ON — 감성 필름 카메라',
      'meta.desc': '90년대 올드폰·필름 감성 사진 필터 10종. 그레인·빛샘·날짜 스탬프·폴라로이드 프레임까지 — 사진은 브라우저에서만 보정되고 서버로 전송되지 않아요.',
      'meta.ogDesc': '90년대 올드폰·필름 감성 필터 10종과 날짜 스탬프·폴라로이드 프레임',
      'lang.aria': '언어 바꾸기 (한국어 → English → 日本語)',
      'lang.title': '언어',
      'format.aria': '저장 형식 바꾸기 (JPG / PNG)',
      'format.title': '저장 형식',
      'rollBtn.aria': '내 필름롤 열기',
      'sound.ariaOff': '셔터음 끄기', 'sound.ariaOn': '셔터음 켜기', 'sound.titleOn': '셔터음 켜짐', 'sound.titleOff': '셔터음 꺼짐',
      'stage.aria': '미리보기',
      'preview.aria': '필터가 적용된 사진 미리보기',
      'compare.aria': '원본 비교 (누르거나 꾹 누르기)',
      'compare.label': '원본',
      'liveClose.aria': '카메라 끄기',
      'stripWrap.aria': '필름 필터 고르기',
      'strip.aria': '필름 필터',
      'tools.aria': '세부 조정',
      'tool.fx': '효과', 'tool.grade': '보정', 'tool.stamp': '날짜', 'tool.frame': '프레임', 'tool.eraser': '지우개',
      'dock.aria': '촬영과 저장',
      'album.aria': '앨범에서 사진 불러오기', 'album': '앨범',
      'shutter.aria': '사진 저장', 'shutter.captureAria': '사진 찍기', 'shutter.label': '저장',
      'camera.aria': '카메라로 찍기', 'camera.label': '카메라', 'camera.flip': '전환', 'camera.flipAria': '전면·후면 카메라 바꾸기',
      'localNote': '사진은 이 브라우저에서만 처리돼요 · 서버 전송 0',
      'sheet.close': '닫기',
      'sheet.tabs.aria': '조정 종류',
      'tab.fx': '효과', 'tab.grade': '보정', 'tab.stamp': '날짜', 'tab.frame': '프레임',
      'sheet.fx': '효과', 'sheet.grade': '보정', 'sheet.stamp': '날짜 스탬프', 'sheet.frame': '프레임', 'sheet.default': '조정',
      'fx.grain': '그레인', 'fx.leak': '빛샘', 'fx.leak.none': '없음', 'fx.leak.left': '왼쪽', 'fx.leak.right': '오른쪽', 'fx.leak.top': '상단', 'fx.leak.diag': '대각선', 'fx.leak.random': '랜덤', 'fx.halation': '할레이션', 'fx.vignette': '비네트', 'fx.bloom': '번짐',
      'grade.youth': '동안 보정',
      'grade.youthHint': '피부결 정돈 · 화사한 톤업 · 생기 글로우 · 미세 윤곽 선명도 (로컬 처리)',
      'grade.exposure': '노출', 'grade.contrast': '대비', 'grade.saturation': '채도', 'grade.temperature': '색온도', 'grade.reset': '보정 초기화',
      'tap.btn': '톡톡 보정', 'tap.desc': '얼굴에 퍼프를 톡톡 두드리듯 밝고 매끈하게', 'tap.aria': '톡톡 보정 시작 (퍼프 브러쉬)',
      'tap.title': '톡톡 보정', 'tap.lead': '보정할 곳을 <b>톡톡</b> 두드리거나 문지르세요. 핀치로 확대하면 더 정밀하게!',
      'tap.brush': '퍼프 크기', 'tap.strength': '강도', 'tap.undo': '되돌리기', 'tap.reset': '초기화', 'tap.done': '적용', 'tap.close': '닫기',
      'tap.note': '얼굴·피부 톡톡 보정 · 저장본에 그대로 반영 · 서버 전송 0',
      'zoom.aria': '편집 화면 확대 (핀치 줌 1×~3×)', 'zoom.to': (n) => n + '배로 확대', 'zoom.reset': '1×로 되돌리기',
      'toast.tapApplied': '톡톡 보정을 적용했어요.', 'toast.tapUndo': '톡톡 보정을 되돌렸어요.', 'toast.tapReset': '톡톡 보정을 초기화했어요.', 'toast.tapNoUndo': '되돌릴 톡톡 기록이 없어요.',
      'toast.tapLive': '카메라 화면에서는 톡톡 보정을 쓸 수 없어요.', 'toast.tapBlocked': '이 프레임에서는 톡톡 보정을 쓸 수 없어요. 일반 프레임에서 먼저 톡톡 해 주세요.', 'toast.tapNoPhoto': '사진을 아직 불러오지 못했어요.',
      'stamp.hint': '사진 오른쪽 아래에 오렌지 LCD 도트로 날짜가 새겨져요.',
      'stamp.aria': '날짜 스탬프',
      'stamp.sub.98': '1998 디카 감성', 'stamp.sub.26': '2026 요즘 감성', 'stamp.sub.today': '오늘 날짜 자동', 'stamp.sub.off': '스탬프 끄기',
      'wm.head': '워터마크', 'wm.headSub': '서명 · 로고 각인 · 위치 QR',
      'wm.sig.title': '나만의 서명', 'wm.sig.toggleAria': '서명 워터마크 켜기·끄기',
      'wm.sig.label': '서명 문구', 'wm.sig.ph': '예: @myid · 짧은 시그니처',
      'wm.sig.style': '스타일', 'wm.sig.style.typewriter': '타자기체', 'wm.sig.style.script': '손글씨', 'wm.sig.style.stamp': '오렌지 도장',
      'wm.sig.pos': '위치', 'wm.pos.bl': '좌하', 'wm.pos.br': '우하', 'wm.pos.tl': '좌상', 'wm.pos.tr': '우상',
      'wm.sig.size': '크기', 'wm.sig.opacity': '투명도',
      'wm.sig.hint': '비워 두면 사진에 새겨지지 않아요. 입력한 서명은 이 기기에만 저장돼요.',
      'wm.logo.title': '앱 로고 각인', 'wm.logo.off': '로고 각인 끄기', 'wm.logo.toggleAria': '로고 각인 끄기 (PRO)',
      'wm.logo.desc': "'98 필름 카메라 각인처럼 작고 세련되게 모서리에 새겨져요.",
      'wm.logo.try': '끄기는 PRO 혜택 · 지금은 맛보기로 1장까지 끌 수 있어요.',
      'wm.logo.used': '맛보기 1장을 썼어요 · PRO에서 제한 없이 끌 수 있어요.',
      'wm.qr.title': '위치 QR 워터마크', 'wm.qr.toggleAria': '위치 QR 워터마크 켜기·끄기',
      'wm.qr.notice': '기본은 꺼져 있어요. 카페·여행지에서만 켜 주세요.',
      'wm.qr.place': '장소명', 'wm.qr.placePh': '예: 연남동 카페', 'wm.qr.coord': '좌표 (선택)',
      'wm.qr.gps': '현재 위치(GPS)로 켜기', 'wm.qr.map': '지도 앱',
      'wm.qr.map.google': '구글맵', 'wm.qr.map.kakao': '카카오맵', 'wm.qr.map.naver': '네이버지도',
      'wm.qr.hint': '켠 동안에만 사진에 새겨지고 위치 정보는 저장되지 않아요 · 서버 전송 0',
      'ftabs.aria': '프레임 종류',
      'ftab.basic': '일반', 'ftab.edition': '에디션', 'ftab.collage': '분할', 'ftab.timemachine': '타임머신', 'ftab.timemachine.aria': '타임머신 (PRO · 곧 오픈)',
      'ratio.aria': '사진 비율', 'ratio.polaroid': '폴라로이드',
      'memo.label': '폴라로이드 한 줄 메모', 'memo.ph': '예: 2026 겨울, 우리 동네', 'memo.hint': '흰 여백 아래쪽에 손글씨로 새겨져요.',
      'edition.aria': '에디션 프레임',
      'ed.newspaper': '신문', 'ed.bromide': '브로마이드', 'ed.magazine': '잡지', 'ed.cassette': '카세트', 'ed.cinema': '극장 포스터', 'ed.cd': 'CD 라벨',
      'news.styleLbl': '신문 스타일', 'news.styleAria': '신문 스타일 5종',
      'news.style.classic': '정통 조간', 'news.style.sports': '스포츠·연예 특종', 'news.style.extra': '긴급 호외 특보', 'news.style.weekend': '90s 컬러 주말판', 'news.style.tabloid': '복고 타블로이드',
      'news.decade': '시대 프리셋', 'decade.1970': '1970년대', 'decade.1980': '1980년대', 'decade.1990': '1990년대',
      'news.print': '인쇄 방식', 'news.print.mono': '흑백 망점', 'news.print.color': '컬러 인쇄',
      'news.masthead': '신문 제호', 'news.masthead.ph': '예: 추억일보',
      'news.headline': '1면 대제목', 'news.headline.ph': '예: 드디어 해냈다!',
      'news.chips.aria': '대제목 추천', 'news.chip.1': '대박 예고', 'news.chip.2': '생일 특집', 'news.chip.3': '오늘의 1면',
      'news.caption': '사진 캡션 한 줄', 'news.caption.ph': '예: 오늘의 주인공, 카메라 앞에 서다',
      'news.hint': '제목·제호·캡션을 바꾸면 신문 1면에 바로 반영돼요.',
      'bromide.style': '브로마이드 스타일', 'bromide.styleAria': '브로마이드 스타일 5종', 'bromide.teen': '90s 하이틴', 'bromide.idol': '80s 아이돌', 'bromide.cinema': '청춘 영화', 'bromide.concert': '콘서트 기념', 'bromide.mono': '흑백 화보',
      'bromide.title': '포스터 대제목', 'bromide.title.ph': '예: 오늘의 주인공',
      'bromide.sub': '영문 서브타이틀', 'bromide.sub.ph': '예: SPECIAL ISSUE',
      'bromide.hint': '벽에 붙인 옛 포스터처럼 접힌 자국·모퉁이 테이프가 들어가요.',
      'mag.style': '잡지 스타일', 'mag.styleAria': '잡지 스타일 5종', 'mag.fashion': '패션 모던', 'mag.interview': '인물 인터뷰', 'mag.cinema': '시네마 룩', 'mag.street': '스트릿 매거진', 'mag.travel': '여행 에세이',
      'mag.masthead': '잡지 제호', 'mag.masthead.ph': '예: RETRO',
      'mag.title': '커버 특집 제목', 'mag.title.ph': '예: 올해의 인물',
      'mag.chips.aria': '특집 제목 추천', 'mag.chip.1': '올해의 인물', 'mag.chip.2': '겨울 특집', 'mag.chip.3': '단독 인터뷰',
      'mag.hint': 'VOL.12 · 바코드 · 커버 카피가 자동으로 들어가요.',
      'cassette.style': '카세트 스타일', 'cassette.styleAria': '카세트 스타일 5종', 'cassette.gayo': '90s 가요', 'cassette.drive': '밤 드라이브', 'cassette.indie': '인디 테이프', 'cassette.citypop': '네온 시티팝', 'cassette.ballad': '크림 발라드',
      'cassette.title': '앨범 제목', 'cassette.title.ph': '예: 우리의 겨울',
      'cassette.artist': '아티스트 / 한 줄 부제', 'cassette.artist.ph': '예: 오늘의 주인공',
      'cassette.hint': 'J-카드 줄노트에 트랙리스트와 SPEC 배지가 함께 인쇄돼요.',
      'cinema.styleLbl': '극장 포스터 스타일', 'cinema.styleAria': '극장 포스터 스타일 5종',
      'cinema.style.classic': '대개봉 클래식', 'cinema.style.romance': '청춘 멜로', 'cinema.style.noir': '누아르 스릴러', 'cinema.style.action': '액션 블록버스터', 'cinema.style.indie': '독립영화제',
      'cinema.title': '영화 제목', 'cinema.title.ph': '예: 겨울의 기적',
      'cinema.cast': '주연 / 감독', 'cinema.cast.ph': '예: 주연 오늘의 주인공',
      'cinema.copy': '상영 한 줄 카피', 'cinema.copy.ph': '예: 웃음과 감동의 초대작!',
      'cinema.hint': '바랜 전단지 질감 위에 빨간 도장·별 배지가 찍혀요.',
      'cd.styleLbl': 'CD 라벨 스타일', 'cd.styleAria': 'CD 라벨 스타일 5종',
      'cd.style.winter': '겨울 믹스테이프', 'cd.style.holo': 'Y2K 홀로그램', 'cd.style.crystal': '투명 크리스탈', 'cd.style.mono': '흑백 데모CD', 'cd.style.gold': '골드 베스트',
      'cd.title': '앨범 제목', 'cd.title.ph': '예: 겨울 믹스테이프',
      'cd.line': '한 줄 문구 / 날짜', 'cd.line.ph': '예: 2026.12 · 나만의 선곡',
      'cd.hint': '둥근 CD 라벨 위에 제목이 호를 그리며 인쇄돼요.',
      'collage.layout': '분할 레이아웃', 'collage.aria': '분할 레이아웃',
      'collage.hint': '사진 칸을 탭하면 그 칸의 사진을 앨범에서 바꿀 수 있어요. 필름·그레인·날짜 스탬프도 통째로 적용돼요.',
      'collage.gap': '테두리 두께', 'collage.border': '테두리 색상', 'collage.radius': '모서리 둥글기',
      'border.white': '화이트', 'border.black': '블랙', 'border.cream': '크림', 'border.gold': '골드', 'border.gold.val': '레트로 골드',
      'tm.head': '그 시절 추억 화보 미리보기', 'tm.badge': 'PRO · 곧 오픈',
      'tm.grid.aria': '타임머신 추억 화보 6종 미리보기', 'tm.card.aria': 'AI 타임머신 업데이트 예정 안내',
      'tm.card.title': 'AI 타임머신 · 업데이트 예정',
      'tm.card.desc': '내 사진 한 장으로 머리·피부톤·조명까지 그 시절 한 사람처럼 자연스럽게 변신시켜 드릴 예정이에요. (서버 AI 연결 준비 중)',
      'tm.soonAria': (n) => n + ' — AI 타임머신 준비 중',
      'comic.head': 'AI 만화·웹툰 변환 미리보기', 'comic.badge': 'PRO · 곧 오픈',
      'comic.title': '청춘 웹툰 · 감성 일러스트풍',
      'comic.desc': '내 사진 한 장이 따뜻한 만화·웹툰 한 컷으로 바뀌는 감성 변환. (서버 AI 연결 준비 중)',
      'comic.aria': 'AI 만화·웹툰 변환 곧 오픈 안내',
      'pro.close': '닫기',
      'pro.title': 'PRO 필름 5종을<br>제한 없이 저장하세요',
      'pro.titleLogo': '로고 각인 끄기부터<br>PRO 필름까지 제한 없이',
      'pro.desc': '미리보기는 무료예요. 저장할 때만 이용권이 필요해요.',
      'pro.plan.monthly': '월 구독', 'pro.plan.monthlySub': 'PRO 필름 5종 무제한 저장', 'pro.price.monthly': '2,500<span>원 / 월</span>',
      'pro.plan.lifetime': '평생 소장', 'pro.plan.lifetimeSub': '한 번 결제로 평생 사용', 'pro.plan.lifetimePrice': '1회 결제',
      'pro.foot': '다온소프트 · 결제와 이용권은 앱스토어 정식 출시와 함께 열려요.',
      'pro.later': '무료 필름으로 계속하기',
      'pro.try': 'PRO 필름 맛보기 저장 1회를 이미 썼어요.',
      'pro.perks': 'PRO 필름 5종 무제한 저장 · 로고 각인 끄기',
      'pro.logoNote': '로고 각인 끄기는 PRO 혜택이에요. 맛보기 1장을 이미 썼어요.',
      'roll.title': '내 필름롤',
      'roll.total': (n) => n + '장',
      'roll.empty': '아직 필름롤이 비어 있어요.<br>마음에 드는 샷을 <b>저장</b>하면 여기에 담겨요.',
      'roll.note': '사진은 이 기기의 브라우저에만 보관돼요.',
      'roll.itemAria': (n) => n + ' 사진 보기',
      'viewer.aria': '필름롤 사진', 'viewerImg.alt': '필름롤에 저장한 사진',
      'viewer.download': '기기에 저장', 'viewer.delete': '삭제', 'viewer.deleteArmed': '한 번 더 누르면 삭제', 'viewer.close': '닫기',
      'viewerRatio.polaroid': '폴라로이드', 'viewerRatio.newspaper': '신문 1면', 'viewerRatio.bromide': '브로마이드', 'viewerRatio.magazine': '잡지 표지', 'viewerRatio.cassette': '카세트 자켓', 'viewerRatio.cinema': '극장 포스터', 'viewerRatio.cd': 'CD 라벨', 'viewerRatio.timemachine': '타임머신',
      'eraser.title': '간편 지우개',
      'eraser.lead': '지울 곳을 사진 위에 손가락으로 문질러 칠하고 <b>적용</b>을 누르세요.',
      'eraser.brush': '브러쉬 크기', 'eraser.small': '작게', 'eraser.medium': '중간', 'eraser.large': '크게',
      'eraser.undo': '되돌리기', 'eraser.reset': '초기화', 'eraser.apply': '적용', 'eraser.close': '닫기',
      'eraser.note': '단순 배경·잡티·작은 물체용 로컬 지우개 · 서버 전송 0',
      'brush.fmt': (l, v) => l + ' · ' + v,
      'saved.badge': '저장 완료', 'saved.title': '사진을 저장했어요',
      'saved.desc': '파일이 안 열리면 아래 사진을 <b>길게 눌러 “이미지 저장”</b>을 누르거나 <b>공유하기</b>를 눌러 주세요.',
      'saved.imgAlt': '저장한 사진 미리보기', 'saved.download': '기기에 다시 저장', 'saved.share': '공유하기',
      'saved.note': '사진은 이 브라우저에서 만들어져요 · 서버 전송 0',
      'source.sample': (i, n, name) => `샘플 ${i}/${n} · ${name}`,
      'source.nextAria': '다음 샘플 사진 보기', 'source.backAria': '샘플 사진으로 돌아가기',
      'source.album': '앨범에서 고른 사진', 'source.captured': '방금 찍은 사진',
      'filter.aria': (name, pro) => name + (pro ? ' (PRO 필름)' : ''),
      'layout.full': '1칸', 'layout.col2': '세로 2분할', 'layout.row2': '가로 2분할', 'layout.diag2': '사선 2분할',
      'layout.top2bot1': '상 2 + 하 1', 'layout.top1bot2': '상 1 + 하 2', 'layout.left1right2': '좌 1 + 우 2', 'layout.left2right1': '좌 2 + 우 1',
      'layout.rows3': '가로 3단', 'layout.cols3': '세로 3단', 'layout.lambda3': '사선 3분할 (Λ)',
      'layout.rows4': '가로 4단', 'layout.cols4': '세로 4단', 'layout.left3right1': '좌 3 + 우 1', 'layout.top3bot1': '상 3 + 하 1',
      'toast.erasePaintFirst': '지울 곳을 먼저 사진 위에 칠해 주세요.',
      'toast.eraseLive': '카메라 화면에서는 지우개를 쓸 수 없어요.',
      'toast.photoNotLoaded': '사진을 아직 불러오지 못했어요.',
      'toast.erasing': '지우는 중…',
      'toast.eraseTooSmall': '지울 영역이 너무 작아요. 조금 더 크게 칠해 주세요.',
      'toast.erased': (n) => `지웠어요 · ${n}픽셀 메움 · 되돌리기로 되살릴 수 있어요`,
      'toast.eraseFailed': '지우기에 실패했어요. 다시 한 번 시도해 주세요.',
      'toast.eraseNoUndo': '되돌릴 지우개 기록이 없어요.',
      'toast.undone': '되돌렸어요.',
      'toast.eraseLiveFirst': '카메라 화면에서는 지우개를 쓸 수 없어요. 먼저 사진을 찍어 주세요.',
      'toast.eraseFrameBlocked': '이 프레임에서는 지우개를 쓸 수 없어요. 일반(3:4 등) 프레임에서 지운 뒤 다시 골라 주세요.',
      'toast.eraseReset': '지우개를 초기화했어요.',
      'toast.tmSoon': 'AI 타임머신은 곧 업데이트됩니다!',
      'toast.comicSoon': 'AI 만화 변환은 곧 업데이트됩니다!',
      'toast.onlyImages': '사진 파일만 불러올 수 있어요.',
      'toast.collageReplaced': (i) => `${i}번 칸 사진을 바꿨어요.`,
      'toast.openFailed': '이 사진은 열지 못했어요. 다른 사진을 골라 보세요.',
      'toast.sampleChanged': '샘플 사진을 바꿨어요.',
      'toast.albumLoaded': '앨범 사진을 불러왔어요. 필름을 골라 보세요.',
      'toast.cameraUnsupported': '이 브라우저에서는 카메라를 열 수 없어요. 앨범이나 샘플로 즐겨 보세요.',
      'toast.cameraDenied': '카메라 권한이 없어요. 앨범이나 샘플로 계속 체험해 보세요.',
      'toast.cameraFailed': '카메라를 열 수 없어요. 앨범이나 샘플로 계속 체험해 보세요.',
      'toast.cameraNotReady': '카메라 화면이 아직 준비되지 않았어요.',
      'toast.captured': '찍었어요! 마음에 들면 저장을 눌러 남겨요.',
      'toast.cameraOff': '카메라를 껐어요.',
      'toast.savedAgain': '기기에 다시 저장했어요 · 안 열리면 사진을 길게 눌러 저장해 주세요.',
      'toast.shareTitle': '레트로ON 사진',
      'toast.shareOpened': '공유 창을 열었어요. 갤러리·메신저로 저장할 수 있어요.',
      'toast.shareUnsupported': '이 브라우저는 공유하기를 지원하지 않아요. 사진을 길게 눌러 “이미지 저장”을 눌러 주세요.',
      'toast.shareFailed': '공유 창을 열지 못했어요. 사진을 길게 눌러 저장해 주세요.',
      'toast.saveFailed': '저장 파일을 만들지 못했어요. 다시 시도해 주세요.',
      'toast.proTaste': (fmt, dims) => `PRO 맛보기 저장 완료 · ${fmt} ${dims} · 다음 저장부터는 이용권이 필요해요`,
      'toast.saved': (fmt, dims) => `저장했어요 · ${fmt} ${dims} · 필름롤에 담김`,
      'toast.soundOn': '셔터음을 켰어요.', 'toast.soundOff': '셔터음을 껐어요.',
      'toast.formatChanged': (f) => `저장 형식을 ${f}로 바꿨어요.`,
      'toast.photoSavedDevice': '사진을 기기에 저장했어요.',
      'toast.cannotResave': '이 사진은 다시 저장할 수 없어요.',
      'toast.rollRemoved': '필름롤에서 지웠어요.',
      'toast.sigEmpty': '서명 문구를 입력하면 사진에 새겨져요.',
      'toast.sigOn': '서명 워터마크를 켰어요.', 'toast.sigOff': '서명 워터마크를 껐어요.',
      'toast.logoTaste': 'PRO 맛보기 · 이번 한 장은 로고 각인 없이 저장돼요.',
      'toast.logoSavedTaste': (fmt, dims) => `로고 각인 끄기 맛보기 저장 완료 · ${fmt} ${dims} · 다음 저장부터는 기본 각인이 들어가요`,
      'toast.logoPro': '로고 각인 끄기는 PRO 혜택이에요.',
      'toast.qrOn': (map) => `위치 QR 워터마크를 켰어요 · ${map}`,
      'toast.qrOff': '위치 QR 워터마크를 껐어요.',
      'toast.qrNeed': '장소명이나 좌표를 입력하거나 현재 위치(GPS)를 눌러 주세요.',
      'toast.qrBadCoord': '좌표는 35.1905, 126.8240 형식으로 입력해 주세요.',
      'toast.qrGpsOn': '현재 위치로 위치 QR 워터마크를 켰어요.',
      'toast.qrGpsDenied': '위치 권한이 없어 GPS를 쓸 수 없어요. 장소명이나 좌표를 직접 입력해 주세요.',
      'toast.qrGpsFail': '현재 위치를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.',
      'toast.qrGpsUnsupported': '이 브라우저에서는 GPS를 쓸 수 없어요.',
    },
    en: {
      'meta.title': 'RetroON — Retro Film Camera',
      'meta.desc': '10 retro film filters with a 90s digicam vibe. Grain, light leaks, date stamp, and Polaroid frames — photos are edited only in your browser and never sent to a server.',
      'meta.ogDesc': '10 retro film filters with date stamps and Polaroid frames',
      'lang.aria': 'Change language: English → Japanese → Korean',
      'lang.title': 'Language',
      'format.aria': 'Change save format (JPG / PNG)',
      'format.title': 'Save format',
      'rollBtn.aria': 'Open my film roll',
      'sound.ariaOff': 'Mute shutter sound', 'sound.ariaOn': 'Unmute shutter sound', 'sound.titleOn': 'Shutter sound on', 'sound.titleOff': 'Shutter sound off',
      'stage.aria': 'Preview',
      'preview.aria': 'Photo preview with filter applied',
      'compare.aria': 'Compare with original (tap or press and hold)',
      'compare.label': 'Original',
      'liveClose.aria': 'Turn off camera',
      'stripWrap.aria': 'Choose a film filter',
      'strip.aria': 'Film filters',
      'tools.aria': 'Fine adjustments',
      'tool.fx': 'Effects', 'tool.grade': 'Adjust', 'tool.stamp': 'Date', 'tool.frame': 'Frame', 'tool.eraser': 'Eraser',
      'dock.aria': 'Capture and save',
      'album.aria': 'Load a photo from your album', 'album': 'Album',
      'shutter.aria': 'Save photo', 'shutter.captureAria': 'Capture photo', 'shutter.label': 'Save',
      'camera.aria': 'Take a photo with the camera', 'camera.label': 'Camera', 'camera.flip': 'Flip', 'camera.flipAria': 'Switch between front and back camera',
      'localNote': 'Processed locally on your device · Zero uploads',
      'sheet.close': 'Close',
      'sheet.tabs.aria': 'Adjustment type',
      'tab.fx': 'Effects', 'tab.grade': 'Adjust', 'tab.stamp': 'Date', 'tab.frame': 'Frame',
      'sheet.fx': 'Effects', 'sheet.grade': 'Adjust', 'sheet.stamp': 'Date Stamp', 'sheet.frame': 'Frame', 'sheet.default': 'Adjust',
      'fx.grain': 'Grain', 'fx.leak': 'Light Leak', 'fx.leak.none': 'None', 'fx.leak.left': 'Left', 'fx.leak.right': 'Right', 'fx.leak.top': 'Top', 'fx.leak.diag': 'Diag', 'fx.leak.random': 'Random', 'fx.halation': 'Halation', 'fx.vignette': 'Vignette', 'fx.bloom': 'Bloom',
      'grade.youth': 'Youth Glow',
      'grade.youthHint': 'Smoothed skin · bright tone-up · healthy glow · subtle definition (on-device)',
      'grade.exposure': 'Exposure', 'grade.contrast': 'Contrast', 'grade.saturation': 'Saturation', 'grade.temperature': 'Warmth', 'grade.reset': 'Reset Adjustments',
      'tap.btn': 'Tap Glow', 'tap.desc': 'Dab a puff brush to brighten and smooth your face', 'tap.aria': 'Start Tap Glow (puff brush)',
      'tap.title': 'Tap Glow', 'tap.lead': 'Tap or rub <b>tap-tap</b> where you want a soft glow. Pinch to zoom for precision!',
      'tap.brush': 'Puff Size', 'tap.strength': 'Strength', 'tap.undo': 'Undo', 'tap.reset': 'Reset', 'tap.done': 'Apply', 'tap.close': 'Close',
      'tap.note': 'Tap Glow for face & skin · baked into the saved photo · Zero uploads',
      'zoom.aria': 'Zoom editing view (pinch 1× to 3×)', 'zoom.to': (n) => 'Zoom ' + n + '×', 'zoom.reset': 'Back to 1×',
      'toast.tapApplied': 'Tap Glow applied.', 'toast.tapUndo': 'Tap Glow undone.', 'toast.tapReset': 'Tap Glow reset.', 'toast.tapNoUndo': 'Nothing to undo.',
      'toast.tapLive': 'Tap Glow can’t be used on the live camera view.', 'toast.tapBlocked': 'Tap Glow isn’t available in this frame. Try it in a Classic frame first.', 'toast.tapNoPhoto': 'The photo hasn’t loaded yet.',
      'stamp.hint': 'The date is stamped at the bottom right in orange LCD dots.',
      'stamp.aria': 'Date stamp',
      'stamp.sub.98': '1998 Digicam Vibe', 'stamp.sub.26': '2026 Modern Vibe', 'stamp.sub.today': 'Today’s Date (Auto)', 'stamp.sub.off': 'Turn Stamp Off',
      'wm.head': 'Watermark', 'wm.headSub': 'Signature · Logo Engraving · Location QR',
      'wm.sig.title': 'My Signature', 'wm.sig.toggleAria': 'Toggle signature watermark',
      'wm.sig.label': 'Signature text', 'wm.sig.ph': 'e.g. @myid · short signature',
      'wm.sig.style': 'Style', 'wm.sig.style.typewriter': 'Typewriter', 'wm.sig.style.script': 'Handwriting', 'wm.sig.style.stamp': 'Orange Stamp',
      'wm.sig.pos': 'Position', 'wm.pos.bl': 'Bottom Left', 'wm.pos.br': 'Bottom Right', 'wm.pos.tl': 'Top Left', 'wm.pos.tr': 'Top Right',
      'wm.sig.size': 'Size', 'wm.sig.opacity': 'Opacity',
      'wm.sig.hint': 'Leave it blank and nothing is added. Your signature is saved only on this device.',
      'wm.logo.title': 'Logo Engraving', 'wm.logo.off': 'Turn Off Logo', 'wm.logo.toggleAria': 'Turn off logo engraving (PRO)',
      'wm.logo.desc': 'A tiny, classy ’98 film-camera style engraving sits in the corner.',
      'wm.logo.try': 'Turning it off is a PRO perk · one free trial photo for now.',
      'wm.logo.used': 'Trial photo used · turn it off freely with PRO.',
      'wm.qr.title': 'Location QR Watermark', 'wm.qr.toggleAria': 'Toggle location QR watermark',
      'wm.qr.notice': 'Off by default. Turn it on only at a café or travel spot.',
      'wm.qr.place': 'Place name', 'wm.qr.placePh': 'e.g. Yeonnam-dong cafe', 'wm.qr.coord': 'Coordinates (optional)',
      'wm.qr.gps': 'Turn On with Current Location (GPS)', 'wm.qr.map': 'Map app',
      'wm.qr.map.google': 'Google Maps', 'wm.qr.map.kakao': 'Kakao Maps', 'wm.qr.map.naver': 'Naver Map',
      'wm.qr.hint': 'Only added while on — your location is never saved · Zero uploads',
      'ftabs.aria': 'Frame type',
      'ftab.basic': 'Classic', 'ftab.edition': 'Edition', 'ftab.collage': 'Collage', 'ftab.timemachine': 'Time Machine', 'ftab.timemachine.aria': 'Time Machine (PRO · Coming Soon)',
      'ratio.aria': 'Photo ratio', 'ratio.polaroid': 'Polaroid',
      'memo.label': 'Polaroid Caption', 'memo.ph': 'e.g. Winter 2026, Memories', 'memo.hint': 'Written in handwriting on the white bottom margin.',
      'edition.aria': 'Edition frames',
      'ed.newspaper': 'Newspaper', 'ed.bromide': 'Bromide', 'ed.magazine': 'Magazine', 'ed.cassette': 'Cassette', 'ed.cinema': 'Cinema Poster', 'ed.cd': 'CD Label',
      'news.styleLbl': 'Newspaper Style', 'news.styleAria': '5 newspaper styles',
      'news.style.classic': 'Classic Broadsheet', 'news.style.sports': 'Sports Scoop', 'news.style.extra': 'Extra Edition', 'news.style.weekend': '90s Weekend Color', 'news.style.tabloid': 'Retro Tabloid',
      'news.decade': 'Era Preset', 'decade.1970': '1970s', 'decade.1980': '1980s', 'decade.1990': '1990s',
      'news.print': 'Print Style', 'news.print.mono': 'B&W Halftone', 'news.print.color': 'Color Print',
      'news.masthead': 'Masthead', 'news.masthead.ph': 'e.g. DAILY RETRO',
      'news.headline': 'Front Page Headline', 'news.headline.ph': 'e.g. WHAT A DAY!',
      'news.chips.aria': 'Headline suggestions', 'news.chip.1': 'Big News', 'news.chip.2': 'Birthday', 'news.chip.3': 'Front Page',
      'news.caption': 'Photo Caption', 'news.caption.ph': 'e.g. Today’s star in the spotlight',
      'news.hint': 'Headline, masthead, and caption update the front page instantly.',
      'bromide.style': 'Bromide Style', 'bromide.styleAria': '5 bromide styles', 'bromide.teen': '90s Teen', 'bromide.idol': '80s Idol', 'bromide.cinema': 'Youth Romance', 'bromide.concert': 'Concert Special', 'bromide.mono': 'B&W Portrait',
      'bromide.title': 'Poster Title', 'bromide.title.ph': 'e.g. STAR OF TODAY',
      'bromide.sub': 'Subtitle', 'bromide.sub.ph': 'e.g. SPECIAL ISSUE',
      'bromide.hint': 'Folded creases and corner tape, just like an old poster on the wall.',
      'mag.style': 'Magazine Style', 'mag.styleAria': '5 magazine styles', 'mag.fashion': 'Fashion Modern', 'mag.interview': 'Interview', 'mag.cinema': 'Cinema Look', 'mag.street': 'Street Mag', 'mag.travel': 'Travel Essay',
      'mag.masthead': 'Magazine Masthead', 'mag.masthead.ph': 'e.g. RETRO',
      'mag.title': 'Cover Story Title', 'mag.title.ph': 'e.g. PERSON OF THE YEAR',
      'mag.chips.aria': 'Cover story suggestions', 'mag.chip.1': 'PERSON OF THE YEAR', 'mag.chip.2': 'Winter Special', 'mag.chip.3': 'Exclusive Interview',
      'mag.hint': 'VOL.12, barcode, and cover copy are added automatically.',
      'cassette.style': 'Cassette Style', 'cassette.styleAria': '5 cassette styles', 'cassette.gayo': '90s Pop', 'cassette.drive': 'Night Drive', 'cassette.indie': 'Indie Tape', 'cassette.citypop': 'Neon City Pop', 'cassette.ballad': 'Cream Ballad',
      'cassette.title': 'Album Title', 'cassette.title.ph': 'e.g. OUR WINTER',
      'cassette.artist': 'Artist / Tagline', 'cassette.artist.ph': 'e.g. Star of Today',
      'cassette.hint': 'The track list and SPEC badges are printed on the lined J-card.',
      'cinema.styleLbl': 'Cinema Poster Style', 'cinema.styleAria': '5 cinema poster styles',
      'cinema.style.classic': 'Big Release Classic', 'cinema.style.romance': 'Youth Melodrama', 'cinema.style.noir': 'Noir Thriller', 'cinema.style.action': 'Action Blockbuster', 'cinema.style.indie': 'Indie Film Fest',
      'cinema.title': 'Movie Title', 'cinema.title.ph': 'e.g. WINTER MIRACLE',
      'cinema.cast': 'Starring / Director', 'cinema.cast.ph': 'e.g. Starring Today’s Star',
      'cinema.copy': 'Tagline', 'cinema.copy.ph': 'e.g. A heartwarming holiday hit!',
      'cinema.hint': 'Red stamps and star badges on a faded flyer texture.',
      'cd.styleLbl': 'CD Label Style', 'cd.styleAria': '5 CD label styles',
      'cd.style.winter': 'Winter Mixtape', 'cd.style.holo': 'Y2K Hologram', 'cd.style.crystal': 'Clear Crystal', 'cd.style.mono': 'B&W Demo CD', 'cd.style.gold': 'Gold Best',
      'cd.title': 'Album Title', 'cd.title.ph': 'e.g. WINTER MIXTAPE',
      'cd.line': 'Tagline / Date', 'cd.line.ph': 'e.g. 2026.12 · My Winter Picks',
      'cd.hint': 'The title prints along an arc on the round CD label.',
      'collage.layout': 'Collage Layout', 'collage.aria': 'Collage layout',
      'collage.hint': 'Tap a cell to swap its photo from your album. Film, grain, and date stamp apply to the whole collage.',
      'collage.gap': 'Border Width', 'collage.border': 'Border Color', 'collage.radius': 'Corner Roundness',
      'border.white': 'White', 'border.black': 'Black', 'border.cream': 'Cream', 'border.gold': 'Gold', 'border.gold.val': 'Retro Gold',
      'tm.head': 'A glimpse of the throwback photo shoots', 'tm.badge': 'PRO · Coming Soon',
      'tm.grid.aria': 'Time Machine preview: 6 throwback photo shoots', 'tm.card.aria': 'AI Time Machine upcoming update notice',
      'tm.card.title': 'AI Time Machine · Coming Soon',
      'tm.card.desc': 'One photo of you will become a natural portrait from that era — hair, skin tone, and lighting included. (Server AI integration in progress)',
      'tm.soonAria': (n) => n + ' — AI Time Machine coming soon',
      'comic.head': 'AI Comic & Webtoon Preview', 'comic.badge': 'PRO · Coming Soon',
      'comic.title': '3D Storybook · Cinema Anime',
      'comic.desc': 'Turn one photo into a warm comic or webtoon panel. (Server AI integration in progress)',
      'comic.aria': 'AI Comic & Anime coming soon notice',
      'pro.close': 'Close',
      'pro.title': 'Save all 5 PRO films<br>without limits',
      'pro.titleLogo': 'From turning off the logo<br>to all 5 PRO films',
      'pro.desc': 'Previewing is free. A pass is only needed when you save.',
      'pro.plan.monthly': 'Monthly Plan', 'pro.plan.monthlySub': 'Unlimited saves with 5 PRO films', 'pro.price.monthly': '₩2,500<span> / month</span>',
      'pro.plan.lifetime': 'Lifetime Ownership', 'pro.plan.lifetimeSub': 'One-time payment, yours forever', 'pro.plan.lifetimePrice': 'One-time',
      'pro.foot': 'DaonSoft · Payments and passes open with the official app store release.',
      'pro.later': 'Continue with Free Films',
      'pro.try': 'You’ve already used your one-time PRO film trial save.',
      'pro.perks': 'Unlimited saves with 5 PRO films · Turn off logo engraving',
      'pro.logoNote': 'Turning off the logo engraving is a PRO perk. You’ve already used the one-time trial photo.',
      'roll.title': 'My Film Roll',
      'roll.total': (n) => n + (n === 1 ? ' photo' : ' photos'),
      'roll.empty': 'Your film roll is still empty.<br>Tap <b>Save</b> on a shot you like and it will land here.',
      'roll.note': 'Photos are kept only in this browser on this device.',
      'roll.itemAria': (n) => 'View ' + n + ' photo',
      'viewer.aria': 'Film roll photo', 'viewerImg.alt': 'Photo saved in the film roll',
      'viewer.download': 'Save to Device', 'viewer.delete': 'Delete', 'viewer.deleteArmed': 'Tap Again to Delete', 'viewer.close': 'Close',
      'viewerRatio.polaroid': 'Polaroid', 'viewerRatio.newspaper': 'Newspaper Front Page', 'viewerRatio.bromide': 'Bromide', 'viewerRatio.magazine': 'Magazine Cover', 'viewerRatio.cassette': 'Cassette Jacket', 'viewerRatio.cinema': 'Cinema Poster', 'viewerRatio.cd': 'CD Label', 'viewerRatio.timemachine': 'Time Machine',
      'eraser.title': 'Simple Eraser',
      'eraser.lead': 'Rub your finger over what you want to erase, then tap <b>Apply</b>.',
      'eraser.brush': 'Brush Size', 'eraser.small': 'Small', 'eraser.medium': 'Medium', 'eraser.large': 'Large',
      'eraser.undo': 'Undo', 'eraser.reset': 'Reset', 'eraser.apply': 'Apply', 'eraser.close': 'Close',
      'eraser.note': 'Local eraser for simple backgrounds, blemishes, and small objects · Zero uploads',
      'brush.fmt': (l, v) => l + ' · ' + v,
      'saved.badge': 'Saved', 'saved.title': 'Photo Saved',
      'saved.desc': 'If the file won’t open, <b>press and hold</b> the photo below and choose <b>“Save Image”</b>, or tap <b>Share</b>.',
      'saved.imgAlt': 'Saved photo preview', 'saved.download': 'Save to Device Again', 'saved.share': 'Share',
      'saved.note': 'Made right in this browser · Zero uploads',
      'source.sample': (i, n, name) => `Sample ${i}/${n} · ${name}`,
      'source.nextAria': 'Show next sample photo', 'source.backAria': 'Back to sample photos',
      'source.album': 'Photo from Album', 'source.captured': 'Just Captured',
      'filter.aria': (name, pro) => name + (pro ? ' (PRO film)' : ''),
      'layout.full': 'Single', 'layout.col2': '2 Columns', 'layout.row2': '2 Rows', 'layout.diag2': 'Diagonal 2',
      'layout.top2bot1': 'Top 2 + Bottom 1', 'layout.top1bot2': 'Top 1 + Bottom 2', 'layout.left1right2': 'Left 1 + Right 2', 'layout.left2right1': 'Left 2 + Right 1',
      'layout.rows3': '3 Rows', 'layout.cols3': '3 Columns', 'layout.lambda3': 'Diagonal 3 (Λ)',
      'layout.rows4': '4 Rows', 'layout.cols4': '4 Columns', 'layout.left3right1': 'Left 3 + Right 1', 'layout.top3bot1': 'Top 3 + Bottom 1',
      'toast.erasePaintFirst': 'Paint over the area you want to erase first.',
      'toast.eraseLive': 'The eraser can’t be used on the live camera view.',
      'toast.photoNotLoaded': 'The photo hasn’t loaded yet.',
      'toast.erasing': 'Erasing…',
      'toast.eraseTooSmall': 'The area to erase is too small. Paint a little wider.',
      'toast.erased': (n) => `Erased · ${n} pixels filled · tap Undo to bring it back`,
      'toast.eraseFailed': 'Erase failed. Please try again.',
      'toast.eraseNoUndo': 'Nothing to undo.',
      'toast.undone': 'Undone.',
      'toast.eraseLiveFirst': 'The eraser can’t be used on the live camera view. Take a photo first.',
      'toast.eraseFrameBlocked': 'The eraser isn’t available in this frame. Erase in a Classic frame (3:4, etc.), then pick this frame again.',
      'toast.eraseReset': 'Eraser reset.',
      'toast.tmSoon': 'AI Time Machine is coming soon!',
      'toast.comicSoon': 'AI Comic & Anime is coming soon!',
      'toast.onlyImages': 'Only image files can be loaded.',
      'toast.collageReplaced': (i) => `Replaced the photo in cell ${i}.`,
      'toast.openFailed': 'Couldn’t open this photo. Try another one.',
      'toast.sampleChanged': 'Sample photo changed.',
      'toast.albumLoaded': 'Album photo loaded. Now pick a film.',
      'toast.cameraUnsupported': 'This browser can’t open the camera. Try the album or samples instead.',
      'toast.cameraDenied': 'Camera permission was denied. Keep exploring with the album or samples.',
      'toast.cameraFailed': 'Couldn’t open the camera. Keep exploring with the album or samples.',
      'toast.cameraNotReady': 'The camera view isn’t ready yet.',
      'toast.captured': 'Captured! Tap Save to keep it if you like it.',
      'toast.cameraOff': 'Camera turned off.',
      'toast.savedAgain': 'Saved to your device again · if it won’t open, press and hold the photo to save.',
      'toast.shareTitle': 'RetroON photo',
      'toast.shareOpened': 'Share sheet opened — you can save to Gallery or Messenger.',
      'toast.shareUnsupported': 'This browser doesn’t support sharing. Press and hold the photo and choose “Save Image”.',
      'toast.shareFailed': 'Couldn’t open the share sheet. Press and hold the photo to save.',
      'toast.saveFailed': 'Couldn’t create the file. Please try again.',
      'toast.proTaste': (fmt, dims) => `PRO trial save complete · ${fmt} ${dims} · a pass is needed for your next save`,
      'toast.saved': (fmt, dims) => `Saved · ${fmt} ${dims} · added to Film Roll`,
      'toast.soundOn': 'Shutter sound on.', 'toast.soundOff': 'Shutter sound off.',
      'toast.formatChanged': (f) => `Save format set to ${f}.`,
      'toast.photoSavedDevice': 'Photo saved to your device.',
      'toast.cannotResave': 'This photo can’t be saved again.',
      'toast.rollRemoved': 'Removed from Film Roll.',
      'toast.sigEmpty': 'Type a signature and it will be stamped on your photo.',
      'toast.sigOn': 'Signature watermark on.', 'toast.sigOff': 'Signature watermark off.',
      'toast.logoTaste': 'PRO trial · this photo saves without the logo engraving.',
      'toast.logoSavedTaste': (fmt, dims) => `Logo-off trial save · ${fmt} ${dims} · engraving returns on your next save`,
      'toast.logoPro': 'Turning off the logo engraving is a PRO perk.',
      'toast.qrOn': (map) => `Location QR watermark on · ${map}`,
      'toast.qrOff': 'Location QR watermark off.',
      'toast.qrNeed': 'Enter a place name or coordinates, or tap Current Location (GPS).',
      'toast.qrBadCoord': 'Enter coordinates like 35.1905, 126.8240.',
      'toast.qrGpsOn': 'Location QR watermark turned on with your current location.',
      'toast.qrGpsDenied': 'Location permission is blocked. Enter a place name or coordinates instead.',
      'toast.qrGpsFail': 'Couldn’t get your current location. Please try again.',
      'toast.qrGpsUnsupported': 'GPS is not available in this browser.',
    },
    ja: {
      'meta.title': 'レトロON — エモいフィルムカメラ',
      'meta.desc': '90年代のガラケー・フィルム感を楽しめる写真フィルター10種。グレイン・光漏れ・日付スタンプ・ポラロイドフレームまで — 写真はこのブラウザ内だけで処理され、サーバーには送信されません。',
      'meta.ogDesc': '90年代のガラケー・フィルム感フィルター10種と日付スタンプ・ポラロイドフレーム',
      'lang.aria': '言語を切り替える：日本語 → 英語 → 韓国語',
      'lang.title': '言語',
      'format.aria': '保存形式を切り替える (JPG / PNG)',
      'format.title': '保存形式',
      'rollBtn.aria': 'マイフィルムロールを開く',
      'sound.ariaOff': 'シャッター音をオフ', 'sound.ariaOn': 'シャッター音をオン', 'sound.titleOn': 'シャッター音 オン', 'sound.titleOff': 'シャッター音 オフ',
      'stage.aria': 'プレビュー',
      'preview.aria': 'フィルターを適用した写真のプレビュー',
      'compare.aria': '元の写真と比較（タップまたは長押し）',
      'compare.label': 'オリジナル',
      'liveClose.aria': 'カメラをオフ',
      'stripWrap.aria': 'フィルムフィルターを選ぶ',
      'strip.aria': 'フィルムフィルター',
      'tools.aria': '詳細調整',
      'tool.fx': 'エフェクト', 'tool.grade': '補正', 'tool.stamp': '日付', 'tool.frame': 'フレーム', 'tool.eraser': '消しゴム',
      'dock.aria': '撮影と保存',
      'album.aria': 'アルバムから写真を読み込む', 'album': 'アルバム',
      'shutter.aria': '写真を保存', 'shutter.captureAria': '写真を撮る', 'shutter.label': '保存',
      'camera.aria': 'カメラで撮影', 'camera.label': 'カメラ', 'camera.flip': '切替', 'camera.flipAria': '前面・背面カメラを切り替える',
      'localNote': '写真はこのブラウザ内だけで処理されます · サーバー送信 0',
      'sheet.close': '閉じる',
      'sheet.tabs.aria': '調整の種類',
      'tab.fx': 'エフェクト', 'tab.grade': '補正', 'tab.stamp': '日付', 'tab.frame': 'フレーム',
      'sheet.fx': 'エフェクト', 'sheet.grade': '補正', 'sheet.stamp': '日付スタンプ', 'sheet.frame': 'フレーム', 'sheet.default': '調整',
      'fx.grain': 'グレイン', 'fx.leak': '光漏れ', 'fx.leak.none': 'なし', 'fx.leak.left': '左', 'fx.leak.right': '右', 'fx.leak.top': '上', 'fx.leak.diag': '斜め', 'fx.leak.random': 'ランダム', 'fx.halation': 'ハレーション', 'fx.vignette': 'ビネット', 'fx.bloom': 'にじみ',
      'grade.youth': '青春グロウ',
      'grade.youthHint': '肌のキメを整え · 明るくトーンアップ · 血色グロウ · 輪郭をほんのりシャープに（ローカル処理）',
      'grade.exposure': '露出', 'grade.contrast': 'コントラスト', 'grade.saturation': '彩度', 'grade.temperature': '色温度', 'grade.reset': '補正をリセット',
      'tap.btn': 'ポンポン補正', 'tap.desc': 'パフでポンポンと叩くように明るくなめらかに', 'tap.aria': 'ポンポン補正を開始（パフブラシ）',
      'tap.title': 'ポンポン補正', 'tap.lead': '明るくしたい所を<b>ポンポン</b>とタップかドラッグ。ピンチで拡大するとより精密に！',
      'tap.brush': 'パフの大きさ', 'tap.strength': '強さ', 'tap.undo': '元に戻す', 'tap.reset': 'リセット', 'tap.done': '適用', 'tap.close': '閉じる',
      'tap.note': '顔・肌のポンポン補正 · 保存写真にも反映 · サーバー送信 0',
      'zoom.aria': '編集画面のズーム（ピンチ 1×〜3×）', 'zoom.to': (n) => n + '倍に拡大', 'zoom.reset': '1×に戻す',
      'toast.tapApplied': 'ポンポン補正を適用しました。', 'toast.tapUndo': 'ポンポン補正を元に戻しました。', 'toast.tapReset': 'ポンポン補正をリセットしました。', 'toast.tapNoUndo': '戻せるポンポンの記録がありません。',
      'toast.tapLive': 'カメラ表示中はポンポン補正を使えません。', 'toast.tapBlocked': 'このフレームではポンポン補正を使えません。クラシックフレームで先に試してください。', 'toast.tapNoPhoto': '写真をまだ読み込めていません。',
      'stamp.hint': '写真の右下にオレンジのLCDドットで日付が焼き込まれます。',
      'stamp.aria': '日付スタンプ',
      'stamp.sub.98': '1998 デジカメ感', 'stamp.sub.26': '2026 いま風', 'stamp.sub.today': '今日の日付を自動で', 'stamp.sub.off': 'スタンプをオフ',
      'wm.head': 'ウォーターマーク', 'wm.headSub': 'サイン · ロゴ刻印 · 位置QR',
      'wm.sig.title': 'マイサイン', 'wm.sig.toggleAria': 'サインウォーターマークのオン・オフ',
      'wm.sig.label': 'サイン文字', 'wm.sig.ph': '例：@myid · ひとことサイン',
      'wm.sig.style': 'スタイル', 'wm.sig.style.typewriter': 'タイプライター', 'wm.sig.style.script': '手書き', 'wm.sig.style.stamp': 'オレンジ判子',
      'wm.sig.pos': '位置', 'wm.pos.bl': '左下', 'wm.pos.br': '右下', 'wm.pos.tl': '左上', 'wm.pos.tr': '右上',
      'wm.sig.size': 'サイズ', 'wm.sig.opacity': '不透明度',
      'wm.sig.hint': '空欄なら写真に入りません。入力したサインはこの端末にのみ保存されます。',
      'wm.logo.title': 'ロゴ刻印', 'wm.logo.off': 'ロゴ刻印オフ', 'wm.logo.toggleAria': 'ロゴ刻印をオフにする (PRO)',
      'wm.logo.desc': '’98フィルムカメラの刻印のように、小さく上品に隅へ入ります。',
      'wm.logo.try': 'オフはPRO特典 · 今はお試しで1枚だけ無料',
      'wm.logo.used': 'お試し1枚を使いました · PROなら無制限にオフできます',
      'wm.qr.title': '位置QRウォーターマーク', 'wm.qr.toggleAria': '位置QRウォーターマークのオン・オフ',
      'wm.qr.notice': '初期設定はオフです。カフェや旅先でだけオンにしてください。',
      'wm.qr.place': '場所名', 'wm.qr.placePh': '例：代官山カフェ', 'wm.qr.coord': '座標（任意）',
      'wm.qr.gps': '現在地(GPS)でオンにする', 'wm.qr.map': '地図アプリ',
      'wm.qr.map.google': 'Googleマップ', 'wm.qr.map.kakao': 'Kakaoマップ', 'wm.qr.map.naver': 'NAVERマップ',
      'wm.qr.hint': 'オンの間だけ写真に入り、位置情報は保存されません · サーバー送信 0',
      'ftabs.aria': 'フレームの種類',
      'ftab.basic': 'クラシック', 'ftab.edition': 'エディション', 'ftab.collage': 'コラージュ', 'ftab.timemachine': 'タイムマシン', 'ftab.timemachine.aria': 'タイムマシン（PRO · まもなく公開）',
      'ratio.aria': '写真の比率', 'ratio.polaroid': 'ポラロイド',
      'memo.label': 'ポラロイドのひとことメモ', 'memo.ph': '例：2026年 冬、私たちの街', 'memo.hint': '白い余白の下に手書き風に入ります。',
      'edition.aria': 'エディションフレーム',
      'ed.newspaper': '新聞', 'ed.bromide': 'ブロマイド', 'ed.magazine': '雑誌', 'ed.cassette': 'カセット', 'ed.cinema': '映画ポスター', 'ed.cd': 'CDラベル',
      'news.styleLbl': '新聞スタイル', 'news.styleAria': '新聞スタイル5種',
      'news.style.classic': '王道朝刊', 'news.style.sports': 'スポーツ特ダネ', 'news.style.extra': '緊急号外 特報', 'news.style.weekend': '90s 週末カラー版', 'news.style.tabloid': 'レトロタブロイド',
      'news.decade': '年代プリセット', 'decade.1970': '1970年代', 'decade.1980': '1980年代', 'decade.1990': '1990年代',
      'news.print': '印刷方式', 'news.print.mono': 'モノクロ網点', 'news.print.color': 'カラー印刷',
      'news.masthead': '新聞の題字', 'news.masthead.ph': '例：思い出日報',
      'news.headline': '1面トップ見出し', 'news.headline.ph': '例：ついにやった！',
      'news.chips.aria': '見出しの候補', 'news.chip.1': '大ニュース', 'news.chip.2': '誕生日', 'news.chip.3': '今日の1面',
      'news.caption': '写真キャプション', 'news.caption.ph': '例：今日の主役、カメラの前に立つ',
      'news.hint': '見出し・題字・キャプションを変えると、新聞1面にすぐ反映されます。',
      'bromide.style': 'ブロマイドのスタイル', 'bromide.styleAria': 'ブロマイドのスタイル5種', 'bromide.teen': '90s ティーン', 'bromide.idol': '80s アイドル', 'bromide.cinema': '青春ムービー', 'bromide.concert': 'コンサート記念', 'bromide.mono': 'モノクログラビア',
      'bromide.title': 'ポスターの大見出し', 'bromide.title.ph': '例：今日の主役',
      'bromide.sub': 'サブタイトル', 'bromide.sub.ph': '例：SPECIAL ISSUE',
      'bromide.hint': '壁に貼った昔のポスターのように、折り目と角のテープが入ります。',
      'mag.style': '雑誌のスタイル', 'mag.styleAria': '雑誌のスタイル5種', 'mag.fashion': 'ファッション・モダン', 'mag.interview': '人物インタビュー', 'mag.cinema': 'シネマ・ルック', 'mag.street': 'ストリート誌', 'mag.travel': '旅のエッセイ',
      'mag.masthead': '雑誌の題字', 'mag.masthead.ph': '例：RETRO',
      'mag.title': 'カバー特集タイトル', 'mag.title.ph': '例：今年の人',
      'mag.chips.aria': '特集タイトルの候補', 'mag.chip.1': '今年の人', 'mag.chip.2': '冬の特集', 'mag.chip.3': '独占インタビュー',
      'mag.hint': 'VOL.12・バーコード・カバーコピーが自動で入ります。',
      'cassette.style': 'カセットのスタイル', 'cassette.styleAria': 'カセットのスタイル5種', 'cassette.gayo': '90s 歌謡', 'cassette.drive': '夜のドライブ', 'cassette.indie': 'インディーズテープ', 'cassette.citypop': 'ネオン・シティポップ', 'cassette.ballad': 'クリーム・バラード',
      'cassette.title': 'アルバムタイトル', 'cassette.title.ph': '例：私たちの冬',
      'cassette.artist': 'アーティスト / ひとことサブタイトル', 'cassette.artist.ph': '例：今日の主役',
      'cassette.hint': 'Jカードの罫線ノートにトラックリストとSPECバッジがいっしょに印刷されます。',
      'cinema.styleLbl': '映画ポスターのスタイル', 'cinema.styleAria': '映画ポスターのスタイル5種',
      'cinema.style.classic': '大公開クラシック', 'cinema.style.romance': '青春メロドラマ', 'cinema.style.noir': 'ノワール・スリラー', 'cinema.style.action': 'アクション大作', 'cinema.style.indie': 'インディー映画祭',
      'cinema.title': '映画タイトル', 'cinema.title.ph': '例：冬の奇跡',
      'cinema.cast': '主演 / 監督', 'cinema.cast.ph': '例：主演 今日の主役',
      'cinema.copy': '上映ひとことコピー', 'cinema.copy.ph': '例：笑いと感動の話題作！',
      'cinema.hint': '色あせたチラシの質感に、赤いスタンプと星のバッジが押されます。',
      'cd.styleLbl': 'CDラベルのスタイル', 'cd.styleAria': 'CDラベルのスタイル5種',
      'cd.style.winter': '冬ミックステープ', 'cd.style.holo': 'Y2Kホログラム', 'cd.style.crystal': 'クリアクリスタル', 'cd.style.mono': 'モノクロデモCD', 'cd.style.gold': 'ゴールドベスト',
      'cd.title': 'アルバムタイトル', 'cd.title.ph': '例：冬ミックステープ',
      'cd.line': 'ひとことメモ / 日付', 'cd.line.ph': '例：2026.12 · わたしの選曲',
      'cd.hint': '丸いCDラベルの上に、タイトルが弧を描いて印刷されます。',
      'collage.layout': 'コラージュのレイアウト', 'collage.aria': 'コラージュのレイアウト',
      'collage.hint': '写真のマスをタップすると、そのマスの写真をアルバムから差し替えられます。フィルム・グレイン・日付スタンプもまとめて適用されます。',
      'collage.gap': '枠線の太さ', 'collage.border': '枠線の色', 'collage.radius': '角の丸み',
      'border.white': 'ホワイト', 'border.black': 'ブラック', 'border.cream': 'クリーム', 'border.gold': 'ゴールド', 'border.gold.val': 'レトロゴールド',
      'tm.head': 'あの頃の思い出グラビア プレビュー', 'tm.badge': 'PRO · まもなく公開',
      'tm.grid.aria': 'タイムマシン思い出グラビア6種のプレビュー', 'tm.card.aria': 'AIタイムマシンのアップデート予定のお知らせ',
      'tm.card.title': 'AIタイムマシン · アップデート予定',
      'tm.card.desc': 'あなたの写真1枚で、髪型・肌の色・光の当たり方まで、あの頃のひとりのように自然に変身させてくれる予定です。（サーバーAIとの接続を準備中）',
      'tm.soonAria': (n) => n + ' — AIタイムマシン準備中',
      'comic.head': 'AIマンガ・ウェブトゥーン変換プレビュー', 'comic.badge': 'PRO · まもなく公開',
      'comic.title': 'シネマアニメ風 · 光と夕焼け',
      'comic.desc': '写真1枚が温かいマンガ・ウェブトゥーンの1コマに変わる感性変換。（サーバーAIとの接続を準備中）',
      'comic.aria': 'AIマンガ・アニメ変換まもなく公開のお知らせ',
      'pro.close': '閉じる',
      'pro.title': 'PROフィルム5種を<br>制限なく保存できます',
      'pro.titleLogo': 'ロゴ刻印オフから<br>PROフィルムまで制限なく',
      'pro.desc': 'プレビューは無料です。保存するときだけ利用券が必要です。',
      'pro.plan.monthly': '月額プラン', 'pro.plan.monthlySub': 'PROフィルム5種を無制限に保存', 'pro.price.monthly': '₩2,500<span> / 月</span>',
      'pro.plan.lifetime': '買い切り', 'pro.plan.lifetimeSub': '一度の支払いでずっと使える', 'pro.plan.lifetimePrice': '1回払い',
      'pro.foot': 'ダオンソフト · 決済と利用券はアプリストアの正式リリースとともに開きます。',
      'pro.later': '無料フィルムで続ける',
      'pro.try': 'PROフィルムのお試し保存1回はすでに使いました。',
      'pro.perks': 'PROフィルム5種を無制限に保存 · ロゴ刻印オフ',
      'pro.logoNote': 'ロゴ刻印オフはPROの特典です。お試し1枚はすでに使いました。',
      'roll.title': 'マイフィルムロール',
      'roll.total': (n) => n + '枚',
      'roll.empty': 'まだフィルムロールは空です。<br>気に入ったショットを<b>保存</b>するとここにたまります。',
      'roll.note': '写真はこの端末のブラウザ内だけに保管されます。',
      'roll.itemAria': (n) => n + ' の写真を見る',
      'viewer.aria': 'フィルムロールの写真', 'viewerImg.alt': 'フィルムロールに保存した写真',
      'viewer.download': '端末に保存', 'viewer.delete': '削除', 'viewer.deleteArmed': 'もう一度押すと削除', 'viewer.close': '閉じる',
      'viewerRatio.polaroid': 'ポラロイド', 'viewerRatio.newspaper': '新聞1面', 'viewerRatio.bromide': 'ブロマイド', 'viewerRatio.magazine': '雑誌カバー', 'viewerRatio.cassette': 'カセットジャケット', 'viewerRatio.cinema': '映画ポスター', 'viewerRatio.cd': 'CDラベル', 'viewerRatio.timemachine': 'タイムマシン',
      'eraser.title': 'かんたん消しゴム',
      'eraser.lead': '消したいところを写真の上で指でなぞって塗り、<b>適用</b>を押してください。',
      'eraser.brush': 'ブラシの大きさ', 'eraser.small': '小さく', 'eraser.medium': 'ふつう', 'eraser.large': '大きく',
      'eraser.undo': '元に戻す', 'eraser.reset': 'リセット', 'eraser.apply': '適用', 'eraser.close': '閉じる',
      'eraser.note': 'カンタンな背景・シミ・小さなモノ向けのローカル消しゴム · サーバー送信 0',
      'brush.fmt': (l, v) => l + ' · ' + v,
      'saved.badge': '保存完了', 'saved.title': '写真を保存しました',
      'saved.desc': 'ファイルが開かないときは、下の写真を<b>長押しして「画像を保存」</b>を選ぶか、<b>共有</b>を押してください。',
      'saved.imgAlt': '保存した写真のプレビュー', 'saved.download': '端末にもう一度保存', 'saved.share': '共有',
      'saved.note': '写真はこのブラウザ内で作られます · サーバー送信 0',
      'source.sample': (i, n, name) => `サンプル ${i}/${n} · ${name}`,
      'source.nextAria': '次のサンプル写真を見る', 'source.backAria': 'サンプル写真に戻る',
      'source.album': 'アルバムで選んだ写真', 'source.captured': 'いま撮った写真',
      'filter.aria': (name, pro) => name + (pro ? '（PROフィルム）' : ''),
      'layout.full': '1マス', 'layout.col2': '縦2分割', 'layout.row2': '横2分割', 'layout.diag2': '斜め2分割',
      'layout.top2bot1': '上2 + 下1', 'layout.top1bot2': '上1 + 下2', 'layout.left1right2': '左1 + 右2', 'layout.left2right1': '左2 + 右1',
      'layout.rows3': '横3段', 'layout.cols3': '縦3段', 'layout.lambda3': '斜め3分割（Λ）',
      'layout.rows4': '横4段', 'layout.cols4': '縦4段', 'layout.left3right1': '左3 + 右1', 'layout.top3bot1': '上3 + 下1',
      'toast.erasePaintFirst': '消したいところを、まず写真の上で塗ってください。',
      'toast.eraseLive': 'カメラ表示中は消しゴムを使えません。',
      'toast.photoNotLoaded': '写真をまだ読み込めていません。',
      'toast.erasing': '消しています…',
      'toast.eraseTooSmall': '消す範囲が小さすぎます。もう少し大きく塗ってください。',
      'toast.erased': (n) => `消しました · ${n}ピクセル補完 · 元に戻すで復活できます`,
      'toast.eraseFailed': '消しゴムに失敗しました。もう一度お試しください。',
      'toast.eraseNoUndo': '戻せる消しゴムの記録がありません。',
      'toast.undone': '元に戻しました。',
      'toast.eraseLiveFirst': 'カメラ表示中は消しゴムを使えません。先に写真を撮ってください。',
      'toast.eraseFrameBlocked': 'このフレームでは消しゴムを使えません。クラシック（3:4など）のフレームで消してから選び直してください。',
      'toast.eraseReset': '消しゴムをリセットしました。',
      'toast.tmSoon': 'AIタイムマシンはまもなくアップデート予定です！',
      'toast.comicSoon': 'AIアニメ変換はまもなくアップデート予定です！',
      'toast.onlyImages': '写真ファイルだけ読み込めます。',
      'toast.collageReplaced': (i) => `${i}番のマスの写真を替えました。`,
      'toast.openFailed': 'この写真は開けませんでした。別の写真を選んでみてください。',
      'toast.sampleChanged': 'サンプル写真を替えました。',
      'toast.albumLoaded': 'アルバムの写真を読み込みました。フィルムを選んでみてください。',
      'toast.cameraUnsupported': 'このブラウザではカメラを開けません。アルバムかサンプルで楽しんでください。',
      'toast.cameraDenied': 'カメラの権限がありません。アルバムかサンプルで続けて体験してみてください。',
      'toast.cameraFailed': 'カメラを開けませんでした。アルバムかサンプルで続けて体験してみてください。',
      'toast.cameraNotReady': 'カメラの画面がまだ準備できていません。',
      'toast.captured': '撮れました！気に入ったら保存を押して残しましょう。',
      'toast.cameraOff': 'カメラをオフにしました。',
      'toast.savedAgain': '端末にもう一度保存しました · 開かないときは写真を長押しして保存してください。',
      'toast.shareTitle': 'レトロONの写真',
      'toast.shareOpened': '共有シートを開きました。ギャラリーやメッセンジャーに保存できます。',
      'toast.shareUnsupported': 'このブラウザは共有に対応していません。写真を長押しして「画像を保存」を押してください。',
      'toast.shareFailed': '共有シートを開けませんでした。写真を長押しして保存してください。',
      'toast.saveFailed': '保存ファイルを作れませんでした。もう一度お試しください。',
      'toast.proTaste': (fmt, dims) => `PROお試し保存 完了 · ${fmt} ${dims} · 次の保存からは利用券が必要です`,
      'toast.saved': (fmt, dims) => `保存しました · ${fmt} ${dims} · フィルムロールに入りました`,
      'toast.soundOn': 'シャッター音をオンにしました。', 'toast.soundOff': 'シャッター音をオフにしました。',
      'toast.formatChanged': (f) => `保存形式を ${f} に変えました。`,
      'toast.photoSavedDevice': '写真を端末に保存しました。',
      'toast.cannotResave': 'この写真はもう一度保存できません。',
      'toast.rollRemoved': 'フィルムロールから消しました。',
      'toast.sigEmpty': 'サインを入力すると写真に入ります。',
      'toast.sigOn': 'サインウォーターマークをオンにしました。', 'toast.sigOff': 'サインウォーターマークをオフにしました。',
      'toast.logoTaste': 'PROお試し · この1枚はロゴ刻印なしで保存されます。',
      'toast.logoSavedTaste': (fmt, dims) => `ロゴ刻印オフの体験保存 · ${fmt} ${dims} · 次の保存からは刻印が入ります`,
      'toast.logoPro': 'ロゴ刻印オフはPROの特典です。',
      'toast.qrOn': (map) => `位置QRウォーターマークをオンにしました · ${map}`,
      'toast.qrOff': '位置QRウォーターマークをオフにしました。',
      'toast.qrNeed': '場所名か座標を入力するか、現在地(GPS)を押してください。',
      'toast.qrBadCoord': '座標は 35.1905, 126.8240 の形式で入力してください。',
      'toast.qrGpsOn': '現在地で位置QRウォーターマークをオンにしました。',
      'toast.qrGpsDenied': '位置情報の権限がありません。場所名や座標を直接入力してください。',
      'toast.qrGpsFail': '現在地を取得できませんでした。もう一度お試しください。',
      'toast.qrGpsUnsupported': 'このブラウザではGPSを使えません。',
    },
  };

  /* 에디션 6종 × 스타일 5종 기본 프리셋 (사용자가 직접 수정하지 않은 기본값일 때만 스타일·언어에 맞춰 바뀐다) */
  const EDITION_BASE_STYLE = { news: 'classic', bromide: 'teen', magazine: 'fashion', cassette: 'gayo', cinema: 'classic', cd: 'winter' };
  const STYLE_PRESETS = {
    ko: {
      news: {
        classic: { masthead: '추억일보', headline: '드디어 해냈다!', sub: '화제의 주인공 등장', caption: '오늘의 주인공, 카메라 앞에 서다' },
        sports: { masthead: '스포츠 추억', headline: '역전 우승! 별이 빛났다', sub: '9회말 극장 같은 한 방', caption: '우승의 주인공, 환하게 웃다' },
        extra: { masthead: '추억 호외', headline: '긴급 속보! 지금 이 순간', sub: '동네를 뒤흔든 대사건', caption: '현장에 울려 퍼진 환호성' },
        weekend: { masthead: '주말 추억', headline: '주말엔 이 사진 한 장', sub: '컬러로 담은 우리 동네', caption: '주말 오후, 카메라를 들고' },
        tabloid: { masthead: '특종 일보', headline: '단독! 오늘의 주인공', sub: '세상에 없던 충격 보도', caption: '전면을 장식한 화제의 인물' },
      },
      bromide: {
        teen: { title: '오늘의 주인공', sub: 'SPECIAL ISSUE' },
        idol: { title: '그 시절 아이돌', sub: 'STAR OF 1988' },
        cinema: { title: '우리들의 청춘', sub: 'YOUTH ROMANCE' },
        concert: { title: '콘서트 기념', sub: 'LIVE IN 1996' },
        mono: { title: '흑백 화보', sub: 'MONO PORTRAIT' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: '올해의 인물' },
        interview: { masthead: 'RETRO', title: '그 사람의 하루' },
        cinema: { masthead: 'RETRO', title: '시네마 룩' },
        street: { masthead: 'STREET', title: '스트릿 매거진' },
        travel: { masthead: 'TRIP', title: '여행 에세이' },
      },
      cassette: {
        gayo: { title: '우리의 겨울', artist: '오늘의 주인공' },
        drive: { title: '밤 드라이브', artist: '새벽 두 시의 도로' },
        indie: { title: '인디 테이프', artist: '동네 밴드 데모' },
        citypop: { title: '네온 시티팝', artist: '1988 서울 나이트' },
        ballad: { title: '크림 발라드', artist: '따뜻한 겨울 노래' },
      },
      cinema: {
        classic: { title: '겨울의 기적', cast: '주연 오늘의 주인공', copy: '웃음과 감동의 초대작!' },
        romance: { title: '청춘의 계절', cast: '주연 오늘의 주인공', copy: '그 해 여름의 첫사랑 이야기' },
        noir: { title: '그림자 도시', cast: '주연 오늘의 주인공', copy: '어둠 속에 숨은 진실' },
        action: { title: '최후의 작전', cast: '주연 오늘의 주인공', copy: '피할 수 없다면 돌파하라!' },
        indie: { title: '우리 동네 영화제', cast: '주연 오늘의 주인공', copy: '작지만 진심인 이야기' },
      },
      cd: {
        winter: { title: '겨울 믹스테이프', line: '2026.12 · 나만의 선곡' },
        holo: { title: 'Y2K 홀로그램 믹스', line: '2000.01 · 반짝이는 선곡' },
        crystal: { title: '투명 크리스탈', line: '2026 · 맑은 목소리' },
        mono: { title: '흑백 데모 CD', line: 'demo · 98.12 손글씨' },
        gold: { title: '골드 베스트', line: 'BEST OF 1996 · 명곡 모음' },
      },
    },
    en: {
      news: {
        classic: { masthead: 'DAILY RETRO', headline: 'WHAT A DAY!', sub: 'Today’s Star Has Arrived', caption: 'Today’s star in the spotlight' },
        sports: { masthead: 'RETRO SPORTS', headline: 'COMEBACK WIN!', sub: 'A walk-off for the ages', caption: 'Champion smiles for the camera' },
        extra: { masthead: 'RETRO EXTRA', headline: 'BREAKING NEWS!', sub: 'The moment everyone will remember', caption: 'Cheers echoed through town' },
        weekend: { masthead: 'WEEKEND', headline: 'Weekend, Captured in Color', sub: 'Our neighborhood in living color', caption: 'A weekend afternoon with a camera' },
        tabloid: { masthead: 'THE SCOOP', headline: 'EXCLUSIVE! The Star of Today', sub: 'The story nobody expected', caption: 'The face on the front page' },
      },
      bromide: {
        teen: { title: 'STAR OF TODAY', sub: 'SPECIAL ISSUE' },
        idol: { title: '80s IDOL', sub: 'STAR OF 1988' },
        cinema: { title: 'YOUTH ROMANCE', sub: 'A FILM BY RETRO' },
        concert: { title: 'CONCERT NIGHT', sub: 'LIVE IN 1996' },
        mono: { title: 'B&W PORTRAIT', sub: 'MONO EDITION' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: 'PERSON OF THE YEAR' },
        interview: { masthead: 'RETRO', title: 'DAY IN THEIR LIFE' },
        cinema: { masthead: 'RETRO', title: 'CINEMA LOOK' },
        street: { masthead: 'STREET', title: 'STREET MAGAZINE' },
        travel: { masthead: 'WANDER', title: 'TRAVEL ESSAY' },
      },
      cassette: {
        gayo: { title: 'OUR WINTER', artist: 'Star of Today' },
        drive: { title: 'NIGHT DRIVE', artist: 'Midnight FM 98.3' },
        indie: { title: 'INDIE TAPE', artist: 'Bedroom Demo' },
        citypop: { title: 'NEON CITY POP', artist: 'Seoul Night 1988' },
        ballad: { title: 'CREAM BALLAD', artist: 'Warm Winter Song' },
      },
      cinema: {
        classic: { title: 'WINTER MIRACLE', cast: 'Starring Today’s Star', copy: 'A heartwarming holiday hit!' },
        romance: { title: 'YOUTH IN BLOOM', cast: 'Starring Today’s Star', copy: 'A first love to remember' },
        noir: { title: 'SHADOW CITY', cast: 'Starring Today’s Star', copy: 'Some truths stay in the dark' },
        action: { title: 'FINAL STRIKE', cast: 'Starring Today’s Star', copy: 'No retreat. Only action.' },
        indie: { title: 'NEIGHBORHOOD FEST', cast: 'Starring Today’s Star', copy: 'Small story, big heart' },
      },
      cd: {
        winter: { title: 'WINTER MIXTAPE', line: '2026.12 · My Winter Picks' },
        holo: { title: 'Y2K HOLO MIX', line: '2000.01 · Shiny Picks' },
        crystal: { title: 'CLEAR CRYSTAL', line: '2026 · Pure Voice' },
        mono: { title: 'B&W DEMO CD', line: 'demo · handwritten notes' },
        gold: { title: 'GOLD BEST', line: 'BEST OF 1996 · Greatest Hits' },
      },
    },
    ja: {
      news: {
        classic: { masthead: '思い出日報', headline: 'ついにやった！', sub: '話題の主役が登場', caption: '今日の主役、カメラの前に立つ' },
        sports: { masthead: 'スポーツ思い出', headline: '逆転優勝！', sub: '9回裏の劇的な一打', caption: '優勝の主役、満面の笑み' },
        extra: { masthead: '思い出号外', headline: '緊急速報！', sub: '町を揺るがせた大事件', caption: '現場に響いた歓声' },
        weekend: { masthead: '週末思い出', headline: '週末はこの一枚', sub: 'カラーで残す私たちの町', caption: '週末の午後、カメラを手に' },
        tabloid: { masthead: '特ダネ日報', headline: '独占！今日の主役', sub: '誰も知らなかった衝撃取材', caption: '一面を飾る話題の人物' },
      },
      bromide: {
        teen: { title: '今日の主役', sub: 'SPECIAL ISSUE' },
        idol: { title: 'あの頃のアイドル', sub: 'STAR OF 1988' },
        cinema: { title: '青春ムービー', sub: 'YOUTH ROMANCE' },
        concert: { title: 'コンサート記念', sub: 'LIVE IN 1996' },
        mono: { title: 'モノクログラビア', sub: 'MONO PORTRAIT' },
      },
      magazine: {
        fashion: { masthead: 'RETRO', title: '今年の人' },
        interview: { masthead: 'RETRO', title: 'あの人の一日' },
        cinema: { masthead: 'RETRO', title: 'シネマ・ルック' },
        street: { masthead: 'STREET', title: 'ストリート誌' },
        travel: { masthead: 'TRIP', title: '旅のエッセイ' },
      },
      cassette: {
        gayo: { title: '私たちの冬', artist: '今日の主役' },
        drive: { title: '夜のドライブ', artist: 'ミッドナイト FM' },
        indie: { title: 'インディーズテープ', artist: '宅録デモテープ' },
        citypop: { title: 'ネオン・シティポップ', artist: '1988 ソウル・ナイト' },
        ballad: { title: 'クリーム・バラード', artist: '温かい冬の歌' },
      },
      cinema: {
        classic: { title: '冬の奇跡', cast: '主演 今日の主役', copy: '笑いと感動の話題作！' },
        romance: { title: '青春の季節', cast: '主演 今日の主役', copy: 'あの夏の初恋ものがたり' },
        noir: { title: '影の街', cast: '主演 今日の主役', copy: '闇に隠された真実' },
        action: { title: '最後の作戦', cast: '主演 今日の主役', copy: '退けない。突き進め！' },
        indie: { title: '町の映画祭', cast: '主演 今日の主役', copy: '小さくても真心の物語' },
      },
      cd: {
        winter: { title: '冬ミックステープ', line: '2026.12 · わたしの選曲' },
        holo: { title: 'Y2K ホログラムミックス', line: '2000.01 · きらめく選曲' },
        crystal: { title: 'クリアクリスタル', line: '2026 · 澄んだ声' },
        mono: { title: 'モノクロデモCD', line: 'demo · 手書きメモ' },
        gold: { title: 'ゴールドベスト', line: 'BEST OF 1996 · 名曲集' },
      },
    },
  };
  function stylePresets(edition, style) {
    const table = STYLE_PRESETS[lang] || STYLE_PRESETS.ko;
    return (table[edition] && table[edition][style]) || STYLE_PRESETS.ko[edition][style] || STYLE_PRESETS.ko[edition][EDITION_BASE_STYLE[edition]];
  }
  function isPresetText(edition, key, cur) {
    const v = String(cur == null ? '' : cur).trim();
    if (!v) return true;
    for (let li = 0; li < LANGS.length; li++) {
      const tb = STYLE_PRESETS[LANGS[li]][edition];
      if (!tb) continue;
      const styles = Object.keys(tb);
      for (let si = 0; si < styles.length; si++) {
        if (tb[styles[si]][key] === cur) return true;
      }
    }
    return false;
  }
  function applyStylePresets(edition, style) {
    const def = stylePresets(edition, style);
    if (!def) return;
    Object.keys(def).forEach((key) => {
      if (isPresetText(edition, key, state[edition][key])) state[edition][key] = def[key];
    });
  }

  /* 추천 칩 문구 (data-hl / data-mt 는 한국어 키로 남겨 두고 언어별 값을 적용한다) */
  const NEWS_CHIPS = [
    { hl: { ko: '대박 예고!', en: 'BIG NEWS!', ja: '大ニュース！' }, sub: { ko: '이번 주 최고의 화제', en: 'This week’s hottest topic', ja: '今週いちばんの話題' } },
    { hl: { ko: '생일 축하 특집', en: 'HAPPY BIRTHDAY!', ja: '誕生日おめでとう！' }, sub: { ko: '오늘의 주인공을 소개합니다', en: 'Meet today’s star', ja: '今日の主役をご紹介します' } },
    { hl: { ko: '오늘의 1면', en: 'FRONT PAGE TODAY', ja: '今日の1面' }, sub: { ko: '지금 이 순간을 담다', en: 'Capturing this very moment', ja: 'この瞬間を残す' } },
  ];
  const MAG_CHIPS = [
    { ko: '올해의 인물', en: 'PERSON OF THE YEAR', ja: '今年の人' },
    { ko: '겨울 특집', en: 'Winter Special', ja: '冬の特集' },
    { ko: '단독 인터뷰', en: 'Exclusive Interview', ja: '独占インタビュー' },
  ];

  function t(key) {
    const d = I18N[lang] || I18N.ko;
    let v = d[key];
    if (v === undefined) v = I18N.ko[key];
    if (typeof v === 'function') return v.apply(null, Array.prototype.slice.call(arguments, 1));
    return v === undefined ? key : v;
  }
  function L3(ko, en, ja) { return lang === 'ja' ? ja : lang === 'en' ? en : ko; }
  function pick(ko, en, ja) { return L3(ko, en, ja); }

  /* ════════════════════════════ 상태 ════════════════════════════ */
  const state = {
    filterId: 'd98',
    fx: { grain: 44, leak: 'none', vignette: 30, bloom: 26, halation: 28 },
    leakSide: 'none',
    grade: { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 },
    stamp: '98',
    ratio: '3:4',
    memo: '',
    format: 'jpg',
    sound: true,
    source: { kind: 'sample', index: 0 },
    compare: false,
    live: false,
    facing: 'environment',
    frameTab: 'basic',
    news: { style: 'classic', decade: '1980', print: 'mono', masthead: '추억일보', headline: '드디어 해냈다!', sub: '화제의 주인공 등장', caption: '오늘의 주인공, 카메라 앞에 서다' },
    bromide: { style: 'teen', title: '오늘의 주인공', sub: 'SPECIAL ISSUE' },
    magazine: { style: 'fashion', masthead: 'RETRO', title: '올해의 인물' },
    cassette: { style: 'gayo', title: '우리의 겨울', artist: '오늘의 주인공' },
    cinema: { style: 'classic', title: '겨울의 기적', cast: '주연 오늘의 주인공', copy: '웃음과 감동의 초대작!' },
    cd: { style: 'winter', title: '겨울 믹스테이프', line: '2026.12 · 나만의 선곡' },
    collage: { layout: 'full', gap: 8, color: '#FFFFFF', borderName: '화이트', radius: 8, custom: {} },
    /* v7 워터마크 3종 — 서명(기본 OFF · 입력값만 localStorage 저장) · 로고 각인(기본 ON) · 위치 QR(기본 OFF · 비저장) */
    wm: {
      sig: { on: false, text: '', style: 'typewriter', pos: 'bl', size: 100, opacity: 85 },
      logoOn: true,
      qr: { on: false, label: '', coordText: '', lat: null, lng: null, map: 'google' },
    },
  };

  let pipe = null;
  let proTasteUsed = false;
  let logoOffTasteUsed = false;

  /* ════════════════════════════ DOM ════════════════════════════ */
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const langBtn = $('langBtn');
  const brandEl = $('brand');
  const brandNameEl = $('brandName');
  const preview = $('preview');
  const stage = $('stage');
  const vf = $('vf');
  const sourceBtn = $('sourceBtn');
  const sourceLabel = $('sourceLabel');
  const sampleDots = $('sampleDots');
  const liveBadge = $('liveBadge');
  const liveClose = $('liveClose');
  const compareBtn = $('compareBtn');
  const compareLabel = $('compareLabel');
  const flashEl = $('flash');
  const filterStrip = $('filterStrip');
  const formatBtn = $('formatBtn');
  const soundBtn = $('soundBtn');
  const rollBtn = $('rollBtn');
  const rollCount = $('rollCount');
  const albumBtn = $('albumBtn');
  const fileInput = $('fileInput');
  const shutterBtn = $('shutterBtn');
  const shutterInner = $('shutterInner');
  const shutterLabel = $('shutterLabel');
  const cameraBtn = $('cameraBtn');
  const cameraBtnLabel = $('cameraBtnLabel');
  const video = $('video');
  const toastEl = $('toast');

  const sheet = $('sheet');
  const sheetBody = sheet ? sheet.querySelector('.sheet-body') : null;
  const sheetBackdrop = $('sheetBackdrop');
  const sheetTitle = $('sheetTitle');
  const sheetClose = $('sheetClose');
  const stabButtons = Array.from(document.querySelectorAll('.stab'));
  const panelEls = Array.from(document.querySelectorAll('.panel'));
  const toolButtons = Array.from(document.querySelectorAll('.tool[data-sheet]'));

  const grainRange = $('grainRange'), grainVal = $('grainVal');
  const halationRange = $('halationRange'), halationVal = $('halationVal');
  const vignetteRange = $('vignetteRange'), vignetteVal = $('vignetteVal');
  const bloomRange = $('bloomRange'), bloomVal = $('bloomVal');
  const leakSeg = $('leakSeg'), leakVal = $('leakVal');
  const tapGlowEntry = $('tapGlowEntry');
  const tapGlowSheet = $('tapGlowSheet'), tapGlowClose = $('tapGlowClose');
  const tapBrushRange = $('tapBrushRange'), tapBrushVal = $('tapBrushVal');
  const tapStrengthRange = $('tapStrengthRange'), tapStrengthVal = $('tapStrengthVal');
  const tapUndoBtn = $('tapUndo'), tapResetBtn = $('tapReset'), tapDoneBtn = $('tapDone'), tapCloseBtn = $('tapCloseBtn');
  const vfZoomEl = $('vfZoom');
  const zoomButtons = vfZoomEl ? Array.from(vfZoomEl.querySelectorAll('button')) : [];
  const puffLayer = $('puffLayer');
  const newsStyleStrip = $('newsStyleStrip'), newsStyleVal = $('newsStyleVal');
  const newsDecadeCtl = $('newsDecadeCtl'), newsPrintCtl = $('newsPrintCtl');
  const cinemaStyleStrip = $('cinemaStyleStrip'), cinemaStyleVal = $('cinemaStyleVal');
  const cdStyleStrip = $('cdStyleStrip'), cdStyleVal = $('cdStyleVal');
  const comicCard = $('comicCard');
  const youthRange = $('youthRange'), youthVal = $('youthVal');
  const exposureRange = $('exposureRange'), exposureVal = $('exposureVal');
  const contrastRange = $('contrastRange'), contrastVal = $('contrastVal');
  const saturationRange = $('saturationRange'), saturationVal = $('saturationVal');
  const temperatureRange = $('temperatureRange'), temperatureVal = $('temperatureVal');
  const resetGrade = $('resetGrade');
  const stampOpts = $('stampOpts');
  const todayDemo = $('todayDemo');
  const ratioGrid = $('ratioGrid');
  const memoWrap = $('memoWrap');
  const memoInput = $('memoInput');
  const memoCount = $('memoCount');
  const ftabButtons = Array.from(document.querySelectorAll('.ftab'));
  const fgroups = Array.from(document.querySelectorAll('.fgroup'));
  const ratioButtons = Array.from(document.querySelectorAll('[data-ratio]'));
  const memoWrapEl = memoWrap;

  const newsWrap = $('newsWrap');
  const newsDecadeSeg = $('newsDecadeSeg'), newsDecadeVal = $('newsDecadeVal');
  const newsPrintSeg = $('newsPrintSeg'), newsPrintVal = $('newsPrintVal');
  const newsMasthead = $('newsMasthead'), newsMastheadCount = $('newsMastheadCount');
  const newsHeadline = $('newsHeadline'), newsHeadlineCount = $('newsHeadlineCount');
  const newsHeadlineChips = $('newsHeadlineChips');
  const newsCaption = $('newsCaption'), newsCaptionCount = $('newsCaptionCount');
  const bromideWrap = $('bromideWrap');
  const bromideStyleSeg = $('bromideStyleSeg'), bromideStyleVal = $('bromideStyleVal');
  const bromideTitle = $('bromideTitle'), bromideTitleCount = $('bromideTitleCount');
  const bromideSub = $('bromideSub'), bromideSubCount = $('bromideSubCount');
  const magWrap = $('magWrap');
  const magStyleSeg = $('magStyleSeg'), magStyleVal = $('magStyleVal');
  const magMasthead = $('magMasthead'), magMastheadCount = $('magMastheadCount');
  const magTitle = $('magTitle'), magTitleCount = $('magTitleCount');
  const magTitleChips = $('magTitleChips');
  const cassetteWrap = $('cassetteWrap');
  const cassetteStyleSeg = $('cassetteStyleSeg'), cassetteStyleVal = $('cassetteStyleVal');
  const cassetteTitle = $('cassetteTitle'), cassetteTitleCount = $('cassetteTitleCount');
  const cassetteArtist = $('cassetteArtist'), cassetteArtistCount = $('cassetteArtistCount');
  const cinemaWrap = $('cinemaWrap');
  const cinemaTitle = $('cinemaTitle'), cinemaTitleCount = $('cinemaTitleCount');
  const cinemaCast = $('cinemaCast'), cinemaCastCount = $('cinemaCastCount');
  const cinemaCopy = $('cinemaCopy'), cinemaCopyCount = $('cinemaCopyCount');
  const cdWrap = $('cdWrap');
  const cdTitle = $('cdTitle'), cdTitleCount = $('cdTitleCount');
  const cdLine = $('cdLine'), cdLineCount = $('cdLineCount');
  const tmGrid = $('tmGrid');
  const tmCard = $('tmCard');
  const collageGrid = $('collageGrid'), collageName = $('collageName');
  const gapRange = $('gapRange'), gapVal = $('gapVal');
  const radiusRange = $('radiusRange'), radiusVal = $('radiusVal');
  const borderSwatches = $('borderSwatches'), borderColorVal = $('borderColorVal');
  const collageInput = $('collageInput');

  const eraserToolBtn = $('eraserToolBtn');
  const eraserSheet = $('eraserSheet');
  const eraserClose = $('eraserClose');
  const eraseCloseBtn = $('eraseCloseBtn');
  const brushRange = $('brushRange'), brushVal = $('brushVal');
  const eraseUndo = $('eraseUndo'), eraseReset = $('eraseReset'), eraseApply = $('eraseApply');

  const proBackdrop = $('proBackdrop');
  const proClose = $('proClose');
  const proLater = $('proLater');
  const proList = $('proList');

  const rollBackdrop = $('rollBackdrop');
  const rollSheet = $('rollSheet');
  const rollClose = $('rollClose');
  const rollGrid = $('rollGrid');
  const rollEmpty = $('rollEmpty');
  const rollTotal = $('rollTotal');

  const savedBackdrop = $('savedBackdrop');
  const savedClose = $('savedClose');
  const savedImg = $('savedImg');
  const savedMeta = $('savedMeta');
  const savedDownload = $('savedDownload');
  const savedShare = $('savedShare');

  const viewerBackdrop = $('viewerBackdrop');
  const viewerImg = $('viewerImg');
  const viewerMeta = $('viewerMeta');
  const viewerDownload = $('viewerDownload');
  const viewerDelete = $('viewerDelete');
  const viewerClose = $('viewerClose');
  /* v7 워터마크 3종 컨트롤 */
  const wmSigToggle = $('sigToggle'), wmSigInput = $('sigInput'), wmSigCount = $('sigCount');
  const wmSigStyleSeg = $('sigStyleSeg'), wmSigPosSeg = $('sigPosSeg');
  const wmSigSizeRange = $('sigSizeRange'), wmSigSizeVal = $('sigSizeVal');
  const wmSigOpacityRange = $('sigOpacityRange'), wmSigOpacityVal = $('sigOpacityVal');
  const wmLogoOffToggle = $('logoOffToggle'), wmLogoTryNote = $('logoTryNote');
  const wmQrToggle = $('qrToggle'), wmQrLabelInput = $('qrLabelInput'), wmQrCoordInput = $('qrCoordInput');
  const wmQrGpsBtn = $('qrGpsBtn'), wmQrMapSeg = $('qrMapSeg'), wmQrUrlPreview = $('qrUrlPreview');
  const proTryNote = $('proTryNote'), proLogoNote = $('proLogoNote');

  /* ════════════════════════════ 작은 유틸 ════════════════════════════ */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pad2 = (n) => String(n).padStart(2, '0');
  function currentFilter() { return FILTERS.find((f) => f.id === state.filterId) || FILTERS[0]; }
  function filterName(f) { return L3(f.name, f.nameEn || f.name, f.nameJa || f.name); }
  function sampleName(s) { return L3(s.name, s.nameEn || s.name, s.nameJa || s.name); }
  function tmSceneName(s) { return L3(s.name, s.nameEn || s.name, s.nameJa || s.name); }
  function filterNameOfItem(it) {
    const f = it ? FILTERS.find((x) => x.id === it.filterId) : null;
    return f ? filterName(f) : ((it && it.filterName) || '');
  }
  function collageLayoutName(lay) { return t('layout.' + lay.id); }
  const BORDER_VAL_KEY = { '#FFFFFF': 'white', '#141416': 'black', '#F4EFE6': 'cream', '#E8D59B': 'gold.val' };

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function flash() {
    flashEl.classList.remove('go', 'shutter-black');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
  }
  /* 쫀득한 셔터 손맛 — 짧은 기계식 블랙아웃 + 가벼운 진동 */
  function shutterKick() {
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* 무시 */ }
    if (!flashEl) return;
    flashEl.classList.remove('go', 'shutter-black');
    void flashEl.offsetWidth;
    flashEl.classList.add('shutter-black');
    setTimeout(() => { try { flashEl.classList.remove('shutter-black'); } catch (e) { /* 무시 */ } }, 330);
  }

  function sanitizeTexts(src, enums) {
    const out = {};
    Object.keys(src).forEach((k) => {
      const v = src[k];
      if (typeof v === 'string') out[k] = v.slice(0, 40);
      if (enums && enums[k] && typeof v === 'string' && enums[k].indexOf(v) !== -1) out[k] = v;
      else if (enums && enums[k]) delete out[k];
    });
    return out;
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PREFS) || 'null');
      if (p && typeof p === 'object') {
        if (p.format === 'png' || p.format === 'jpg') state.format = p.format;
        if (p.sound === false) state.sound = false;
        if (p.stamp && STAMP_LABEL[p.stamp]) state.stamp = p.stamp;
        if (p.ratio && BASE_DIMS[p.ratio]) state.ratio = p.ratio;
        if (typeof p.memo === 'string') state.memo = p.memo.slice(0, 24);
        if (p.news && typeof p.news === 'object') Object.assign(state.news, sanitizeTexts(p.news, { style: ['classic', 'sports', 'extra', 'weekend', 'tabloid'], decade: ['1970', '1980', '1990'], print: ['mono', 'color'] }));
        if (p.bromide && typeof p.bromide === 'object') Object.assign(state.bromide, sanitizeTexts(p.bromide, { style: ['teen', 'idol', 'cinema', 'concert', 'mono'] }));
        if (p.magazine && typeof p.magazine === 'object') Object.assign(state.magazine, sanitizeTexts(p.magazine, { style: ['fashion', 'interview', 'cinema', 'street', 'travel'] }));
        if (p.cassette && typeof p.cassette === 'object') Object.assign(state.cassette, sanitizeTexts(p.cassette, { style: ['gayo', 'drive', 'indie', 'citypop', 'ballad'] }));
        if (p.cinema && typeof p.cinema === 'object') Object.assign(state.cinema, sanitizeTexts(p.cinema, { style: ['classic', 'romance', 'noir', 'action', 'indie'] }));
        if (p.cd && typeof p.cd === 'object') Object.assign(state.cd, sanitizeTexts(p.cd, { style: ['winter', 'holo', 'crystal', 'mono', 'gold'] }));
        if (p.sig && typeof p.sig === 'object') {
          const sg = p.sig;
          if (typeof sg.text === 'string') state.wm.sig.text = sg.text.slice(0, 24);
          if (['typewriter', 'script', 'stamp'].indexOf(sg.style) >= 0) state.wm.sig.style = sg.style;
          if (['bl', 'br', 'tl', 'tr'].indexOf(sg.pos) >= 0) state.wm.sig.pos = sg.pos;
          if (typeof sg.size === 'number' && isFinite(sg.size)) state.wm.sig.size = clamp(Math.round(sg.size), 60, 160);
          if (typeof sg.opacity === 'number' && isFinite(sg.opacity)) state.wm.sig.opacity = clamp(Math.round(sg.opacity), 20, 100);
          state.wm.sig.on = !!sg.on && !!state.wm.sig.text.trim();
        }
      }
      proTasteUsed = localStorage.getItem(LS_TASTE) === '1';
      logoOffTasteUsed = localStorage.getItem(LS_LOGO_TASTE) === '1';
    } catch (e) { /* 저장된 설정이 없거나 막혀 있으면 기본값 */ }
  }
  function savePrefs() {
    try {
      localStorage.setItem(LS_PREFS, JSON.stringify({ format: state.format, sound: state.sound, stamp: state.stamp, ratio: state.ratio, memo: state.memo,
        news: state.news, bromide: state.bromide, magazine: state.magazine, cassette: state.cassette, cinema: state.cinema, cd: state.cd,
        sig: { on: state.wm.sig.on, text: state.wm.sig.text, style: state.wm.sig.style, pos: state.wm.sig.pos, size: state.wm.sig.size, opacity: state.wm.sig.opacity } }));
    } catch (e) { /* 무시 */ }
  }
  function setTasteUsed(v) {
    proTasteUsed = !!v;
    try { if (v) localStorage.setItem(LS_TASTE, '1'); else localStorage.removeItem(LS_TASTE); } catch (e) { /* 무시 */ }
  }

  /* ════════════════════════════ 컬러 파이프라인 ════════════════════════════ */
  function mulMat3(a, b) {
    const o = new Array(9);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
      }
    }
    return o;
  }

  function buildPipeline() {
    const f = currentFilter();
    const g = f.g || {};
    const adj = state.grade;
    const fx = state.fx;

    const sat = clamp((g.sat == null ? 1 : g.sat) * (1 + (adj.saturation || 0) / 100), 0, 3.5);
    const exp = (g.exp || 0) + (adj.exposure || 0) / 50;
    const conRaw = (g.con || 0) + (adj.contrast || 0);
    const conK = conRaw >= 0 ? 1 + (conRaw / 100) * 0.9 : 1 + (conRaw / 100) * 0.62;
    const temp = (g.temp || 0) + (adj.temperature || 0);
    const tint = g.tint || 0;
    const fade = clamp((g.fade || 0) / 100, 0, 0.6);
    const gam = g.gam || [1, 1, 1];
    const gain = g.gain || [1, 1, 1];
    const sh = g.sh || [0, 0, 0];
    const hi = g.hi || [0, 0, 0];

    // 채도 매트릭스 (Rec.601 루마 기준) × 필름 고유 컬러 매트릭스
    const lr = 0.299, lg = 0.587, lb = 0.114;
    const s = sat;
    let M = [
      lr * (1 - s) + s, lg * (1 - s), lb * (1 - s),
      lr * (1 - s), lg * (1 - s) + s, lb * (1 - s),
      lr * (1 - s), lg * (1 - s), lb * (1 - s) + s,
    ];
    if (g.mat) M = mulMat3(g.mat, M);

    const expMul = Math.pow(2, exp);
    // 색온도(+따뜻) · 틴트(+그린 / -마젠타) · 채널 게인
    const tGain = [
      (1 + temp * 0.0022) * (1 - tint * 0.0006) * (1 + tint * 0.0002),
      (1 + tint * 0.0012),
      (1 - temp * 0.0022) * (1 - tint * 0.0006) * (1 + tint * 0.0002),
    ];
    const gains = [0, 1, 2].map((c) => (gain[c] == null ? 1 : gain[c]) * tGain[c] * expMul);

    const luts = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
    const lift = fade * 0.16;
    for (let ch = 0; ch < 3; ch++) {
      const lut = luts[ch];
      const gk = gains[ch];
      const gm = gam[ch] || 1;
      const yGain = 1 / gm;
      const shc = sh[ch] || 0;
      const hic = hi[ch] || 0;
      for (let i = 0; i < 256; i++) {
        let v = (i / 255) * gk;
        // 대비 (0.5 중심)
        v = (v - 0.5) * conK + 0.5;
        v = clamp(v, 0, 1);
        // 감마 커브
        if (yGain !== 1) v = Math.pow(v, yGain);
        // 페이드 (블랙 리프트 + 화이트 살짝 압축)
        v = lift + v * (1 - lift * 0.88);
        // 그림자 · 하이라이트 틴트
        const cl = clamp(v, 0, 1);
        if (shc) v += shc * Math.pow(1 - cl, 2.2) * 0.1;
        if (hic) v += hic * Math.pow(cl, 2.0) * 0.1;
        lut[i] = clamp(v, 0, 1) * 255;
      }
    }

    pipe = {
      m: M, luts,
      grain: clamp(fx.grain, 0, 100),
      vignette: clamp(fx.vignette, 0, 100),
      bloom: clamp(fx.bloom, 0, 100),
      halation: clamp(fx.halation == null ? 0 : fx.halation, 0, 100),
      leakSide: state.leakSide,
      mono: sat < 0.06,
      skinProtect: sat >= 0.06,
    };
  }

  function applyGrade(ctx2d, w, h) {
    const img = ctx2d.getImageData(0, 0, w, h);
    const d = img.data;
    const m = pipe.m;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
    const lr = pipe.luts[0], lg = pipe.luts[1], lb = pipe.luts[2];
    const protect = pipe.skinProtect;
    for (let i = 0, n = d.length; i < n; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let rr = m0 * r + m1 * g + m2 * b;
      let gg = m3 * r + m4 * g + m5 * b;
      let bb = m6 * r + m7 * g + m8 * b;
      rr = rr < 0 ? 0 : rr > 255 ? 255 : rr | 0;
      gg = gg < 0 ? 0 : gg > 255 ? 255 : gg | 0;
      bb = bb < 0 ? 0 : bb > 255 ? 255 : bb | 0;
      let or = lr[rr], og = lg[gg], ob = lb[bb];
      if (protect) {
        // 인물 피부톤 보호: 노란끼·칙칙함을 덜어 내고 화사하게 (피부 영역만 미세 보정)
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (cr > 132 && cr < 180 && cb > 74 && cb < 130 && r > g && r > b) {
          const dcb = Math.max(0, Math.abs(cb - 104) - 14);
          const dcr = Math.max(0, Math.abs(cr - 152) - 12);
          const k = clamp(1 - (dcb + dcr) / 26, 0, 1);
          if (k > 0.01) {
            // 화사한 톤업 + 과도한 노란끼 완화(푸른 채널 미세 보강 · 붉은 채널 미세 완화)
            const lift = 1 + 0.05 * k;
            or = or * lift - or * 0.014 * k;
            og = og * lift + (255 - og) * 0.006 * k;
            ob = ob * lift + (255 - ob) * 0.03 * k;
          }
        }
      }
      d[i] = or;
      d[i + 1] = og;
      d[i + 2] = ob;
    }
    ctx2d.putImageData(img, 0, 0);
  }

  /* ════════════════════════════ 동안 보정 (로컬 픽셀 처리) ════════════════════════════ */
  function boxBlurPlane(plane, w, h, r, tmp, out) {
    const win = r * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += plane[row + (i < 0 ? 0 : i >= w ? w - 1 : i)];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = sum / win;
        const addX = x + r + 1 < w ? x + r + 1 : w - 1;
        const subX = x - r > 0 ? x - r : 0;
        sum += plane[row + addX] - plane[row + subX];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += tmp[(i < 0 ? 0 : i >= h ? h - 1 : i) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = sum / win;
        const addY = y + r + 1 < h ? y + r + 1 : h - 1;
        const subY = y - r > 0 ? y - r : 0;
        sum += tmp[addY * w + x] - tmp[subY * w + x];
      }
    }
  }

  /* 0% = 원본 그대로 · 값이 올라갈수록 피부결 스무딩(에지 보존) → 화사한 톤업 → 생기 글로우 → 미세 윤곽 */
  function applyYouth(ctx2d, w, h) {
    const t = clamp((state.grade.youth || 0) / 100, 0, 1);
    if (t <= 0.001) return;
    const img = ctx2d.getImageData(0, 0, w, h);
    const d = img.data;
    const n = w * h;
    const pR = new Float32Array(n), pG = new Float32Array(n), pB = new Float32Array(n);
    for (let i = 0, j = 0; j < n; i += 4, j++) { pR[j] = d[i]; pG[j] = d[i + 1]; pB[j] = d[i + 2]; }
    const tmp = new Float32Array(n);
    const blur2 = (p, r) => {
      const a = new Float32Array(n), b = new Float32Array(n);
      boxBlurPlane(p, w, h, r, tmp, a);
      boxBlurPlane(a, w, h, r, tmp, b);
      return b;
    };
    const rSoft = Math.max(1, Math.round(Math.min(w, h) * 0.008));
    const sR = blur2(pR, rSoft), sG = blur2(pG, rSoft), sB = blur2(pB, rSoft);

    // 1) 에지 보존 피부결 스무딩 — 윤곽(눈·머리카락·배경 경계)은 거의 건드리지 않음
    const wR = new Float32Array(n), wG = new Float32Array(n), wB = new Float32Array(n);
    const sharpW = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const r = pR[j], g = pG[j], b = pB[j];
      const br = sR[j], bg = sG[j], bb = sB[j];
      const lumO = 0.299 * r + 0.587 * g + 0.114 * b;
      const lumB = 0.299 * br + 0.587 * bg + 0.114 * bb;
      const diff = Math.abs(lumO - lumB);
      const edgeK = 1 / (1 + (diff * diff) / 420);
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const dcb = Math.max(0, Math.abs(cb - 101) - 24);
      const dcr = Math.max(0, Math.abs(cr - 151) - 20);
      const skin = clamp(1 - (dcb + dcr) / 30, 0, 1);
      const sm = t * edgeK * (0.34 + 0.66 * skin) * 0.94;
      wR[j] = r + (br - r) * sm;
      wG[j] = g + (bg - g) * sm;
      wB[j] = b + (bb - b) * sm;
      sharpW[j] = t * 0.42 * (1 - 0.6 * skin);
    }

    // 2) 미세 윤곽 선명도 (작은 반경 unsharp mask — 피부는 매끈하게, 눈·머리·옷은 또렷하게)
    const applySharp = (src, wArr) => {
      const f = blur2(src, 1);
      for (let j = 0; j < n; j++) wArr[j] += (src[j] - f[j]) * sharpW[j];
    };
    applySharp(pR, wR); applySharp(pG, wG); applySharp(pB, wB);

    // 3) 화사한 톤업 LUT — 감마 밝기 + 그림자 리프트 + 피치·크림 워밍
    const gam = 1 - 0.18 * t;
    const lift = 0.05 * t;
    const gR = 1 + 0.05 * t, gG = 1 + 0.02 * t, gB = 1 - 0.04 * t;
    const lutR = new Float32Array(256), lutG = new Float32Array(256), lutB = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      const x = v / 255;
      let y = Math.pow(x, gam);
      y += lift * Math.pow(1 - y, 2.2);
      lutR[v] = clamp(y * gR, 0, 1) * 255;
      lutG[v] = clamp(y * gG, 0, 1) * 255;
      lutB[v] = clamp(y * gB, 0, 1) * 255;
    }
    const glow = t * 0.16;
    for (let j = 0, i = 0; j < n; j++, i += 4) {
      let r = lutR[wR[j] < 0 ? 0 : wR[j] > 255 ? 255 : Math.round(wR[j])];
      let g = lutG[wG[j] < 0 ? 0 : wG[j] > 255 ? 255 : Math.round(wG[j])];
      let b = lutB[wB[j] < 0 ? 0 : wB[j] > 255 ? 255 : Math.round(wB[j])];
      // 4) 은은한 생기 글로우 (밝은 부분이 부드럽게 번지는 스크린 블렌드)
      const br = sR[j] / 255, bg = sG[j] / 255, bb = sB[j] / 255;
      const ar = glow * br * br, ag = glow * bg * bg * 0.9, ab = glow * bb * bb * 0.72;
      r = 255 - (255 - r) * (1 - ar);
      g = 255 - (255 - g) * (1 - ag);
      b = 255 - (255 - b) * (1 - ab);
      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    ctx2d.putImageData(img, 0, 0);
  }

  /* ════════════════════════════ 레이아웃 & 캔버스들 ════════════════════════════ */
  function layoutFor(ratio, scale) {
    const [W, H] = BASE_DIMS[ratio] || BASE_DIMS['3:4'];
    if (ratio === 'polaroid') {
      return {
        ratio, scale, W: Math.round(W * scale), H: Math.round(H * scale), polaroid: true,
        px: Math.round(POL_MARGIN * scale), py: Math.round(POL_MARGIN * scale),
        pw: Math.round(POL_PHOTO * scale), ph: Math.round(POL_PHOTO * scale),
      };
    }
    return { ratio, scale, W: Math.round(W * scale), H: Math.round(H * scale), polaroid: false, px: 0, py: 0, pw: Math.round(W * scale), ph: Math.round(H * scale) };
  }

  function makeCanvas() { const c = document.createElement('canvas'); return c; }
  const workCv = makeCanvas();
  const workCtx = workCv.getContext('2d', { willReadFrequently: true });
  const glowCv = makeCanvas();
  const tmpCv = makeCanvas();
  const photoCv = makeCanvas();
  const maskWorkCv = makeCanvas();
  const maskWorkCtx = maskWorkCv.getContext('2d', { willReadFrequently: true });
  function ensureCanvas(cv, w, h) {
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    return cv;
  }

  // 그레인 노이즈 타일 (한 번 만들어 재사용)
  const noiseTiles = [];
  function makeNoiseTile(seed) {
    const N = 192;
    const c = makeCanvas(); c.width = N; c.height = N;
    const x = c.getContext('2d');
    const img = x.createImageData(N, N);
    const d = img.data;
    let s = seed || 1234567;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < d.length; i += 4) {
      const r = rnd(), g2 = rnd();
      // 살짝 색이 섞인 필름 그레인
      const v = 128 + (r - 0.5) * 190;
      d[i] = clamp(v + (g2 - 0.5) * 26, 0, 255);
      d[i + 1] = clamp(v, 0, 255);
      d[i + 2] = clamp(v - (g2 - 0.5) * 26, 0, 255);
      d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  for (let i = 0; i < 3; i++) noiseTiles.push(makeNoiseTile(911 + i * 7919));
  let noiseIdx = 0;

  /* 35mm 필름 그레인 필드 — 미세 입자 + 유기적 뭉침(coarse clump) + 약한 색 잔차.
     밝기(루마)에 따라 가중치를 줘서 어두운 영역·중간톤에 더 잘 살아난다. */
  const GRAIN_N = 256;
  const GRAIN_MASK = GRAIN_N - 1;
  const grainFields = [];
  const GRAIN_WT = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const lum = i / 255;
    // 그림자~중간톤에서 가장 살아나고, 하이라이트에서는 잦아든다 (깊은 암부에선 살짝 눌러줌)
    const mid = 1 - Math.pow(Math.abs(lum - 0.32) / 0.68, 1.35);
    GRAIN_WT[i] = 0.30 + 0.98 * clamp(mid, 0, 1) * (lum < 0.06 ? 0.72 : 1);
  }
  function makeGrainField(seed) {
    const N = GRAIN_N, n = N * N;
    let s = seed || 1;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const white = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      // 대략적인 가우시안 느낌(두 균등분포 합)
      white[i] = (rnd() + rnd() + rnd() - 1.5) * 1.15;
    }
    // 3x3 블러 -> 유기적 뭉침(coarse)
    const coarse = new Float32Array(n);
    for (let y = 0; y < N; y++) {
      const y0 = ((y - 1) & GRAIN_MASK) * N, y1 = y * N, y2 = ((y + 1) & GRAIN_MASK) * N;
      for (let x = 0; x < N; x++) {
        const xm = (x - 1) & GRAIN_MASK, xp = (x + 1) & GRAIN_MASK, x1 = x & GRAIN_MASK;
        const sum = white[y0 + xm] + white[y0 + x] + white[y0 + xp] + white[y1 + xm] + white[y1 + x] + white[y1 + xp] + white[y2 + xm] + white[y2 + x] + white[y2 + xp];
        coarse[y1 + x1] = (sum / 9) * 1.9;
      }
    }
    // 유기적 입자: 미세 입자 + 뭉침 + 약한 색 채널 잔차(셰도우/미드톤에서 색이 살짝 숨쉬게)
    const fine = new Float32Array(n);
    const chroma = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      fine[i] = white[i] * 0.62 + coarse[i] * 0.72;
      chroma[i] = (rnd() * 2 - 1);
    }
    return { fine, chroma };
  }
  for (let i = 0; i < 3; i++) grainFields.push(makeGrainField(4217 + i * 6151));

  /* ════════════════════════════ 소스 ════════════════════════════ */
  const sampleImgs = SAMPLES.map((s) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = s.src;
    return img;
  });
  let samplesReady = false;

  function getSource() {
    if (!state.live && eraser.edited && eraser.editedCv && eraser.ew && eraser.eh) {
      return { el: eraser.editedCv, w: eraser.ew, h: eraser.eh, mirror: false };
    }
    return getRawSource();
  }

  function getRawSource() {
    if (state.live && video.readyState >= 2 && video.videoWidth) {
      return { el: video, w: video.videoWidth, h: video.videoHeight, mirror: state.facing === 'user' };
    }
    const s = state.source;
    if (s.kind === 'sample') {
      const img = sampleImgs[s.index];
      if (img && img.complete && img.naturalWidth) return { el: img, w: img.naturalWidth, h: img.naturalHeight, mirror: false };
      return null;
    }
    if (s.kind === 'album') {
      const img = s.img;
      if (img && img.naturalWidth) return { el: img, w: img.naturalWidth, h: img.naturalHeight, mirror: false };
      return null;
    }
    if (s.kind === 'captured' && s.canvas) {
      return { el: s.canvas, w: s.canvas.width, h: s.canvas.height, mirror: false };
    }
    return null;
  }

  function drawCover(ctx2d, src, dx, dy, dw, dh, mirror) {
    const sw = src.w, sh = src.h;
    const sc = Math.max(dw / sw, dh / sh);
    const cw = dw / sc, ch = dh / sc;
    const sx = (sw - cw) / 2, sy = (sh - ch) / 2;
    ctx2d.save();
    if (mirror) {
      ctx2d.translate(dx + dw, dy);
      ctx2d.scale(-1, 1);
      ctx2d.drawImage(src.el, sx, sy, cw, ch, 0, 0, dw, dh);
    } else {
      ctx2d.drawImage(src.el, sx, sy, cw, ch, dx, dy, dw, dh);
    }
    ctx2d.restore();
  }

  /* ════════════════════════════ 효과 그리기 ════════════════════════════ */
  function drawBloom(ctx2d, work, L) {
    const alpha = pipe.bloom / 100;
    if (alpha <= 0.001) return;
    const g = ensureCanvas(glowCv, L.pw, L.ph);
    const gx = g.getContext('2d');
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.globalCompositeOperation = 'source-over';
    gx.globalAlpha = 1;
    gx.clearRect(0, 0, L.pw, L.ph);
    const blurPx = Math.max(1.5, L.pw * 0.016);
    if (typeof gx.filter === 'string') {
      gx.filter = `blur(${blurPx}px) brightness(1.22) contrast(1.5) saturate(1.15)`;
      gx.drawImage(work, 0, 0);
      gx.filter = 'none';
    } else {
      // canvas filter 미지원 브라우저: 축소→확대로 부드러운 블러
      const sw = Math.max(8, Math.round(L.pw / 18)), sh = Math.max(8, Math.round(L.ph / 18));
      const small = ensureCanvas(tmpCv, sw, sh);
      const sx = small.getContext('2d');
      sx.clearRect(0, 0, sw, sh);
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.drawImage(work, 0, 0, sw, sh);
      // 하이라이트 강조: 작은 이미지를 두 번 그려 밝은 부분을 살림
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.drawImage(small, 0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'lighter';
      gx.globalAlpha = 0.32;
      gx.drawImage(small, 0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'source-over';
      gx.globalAlpha = 1;
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = alpha * 0.92;
    ctx2d.drawImage(g, L.px, L.py);
    ctx2d.restore();
  }

  function drawLeak(ctx2d, L) {
    const side = pipe.leakSide;
    if (!side || side === 'none') return;
    const x = L.px, y = L.py, W = L.pw, H = L.ph;
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(x, y, W, H);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';

    if (side === 'top') {
      // 상단에서 쏟아지는 따뜻한 빛기둥 + 좌우 색 번짐
      const g1 = ctx2d.createLinearGradient(x + W * 0.28, y, x + W * 0.62, y + H * 0.78);
      g1.addColorStop(0, 'rgba(255,226,170,0.95)');
      g1.addColorStop(0.22, 'rgba(255,160,70,0.64)');
      g1.addColorStop(0.58, 'rgba(255,84,88,0.24)');
      g1.addColorStop(1, 'rgba(255,84,88,0)');
      ctx2d.fillStyle = g1;
      ctx2d.fillRect(x, y, W, H);
      const g2 = ctx2d.createRadialGradient(x + W * 0.3, y, 0, x + W * 0.3, y, W * 0.72);
      g2.addColorStop(0, 'rgba(255,246,214,0.95)');
      g2.addColorStop(0.32, 'rgba(255,176,96,0.6)');
      g2.addColorStop(0.68, 'rgba(255,100,40,0.2)');
      g2.addColorStop(1, 'rgba(255,100,40,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);
      const g3 = ctx2d.createRadialGradient(x + W * 0.78, y + H * 0.04, 0, x + W * 0.78, y + H * 0.04, W * 0.52);
      g3.addColorStop(0, 'rgba(255,210,170,0.72)');
      g3.addColorStop(0.45, 'rgba(255,120,110,0.3)');
      g3.addColorStop(1, 'rgba(255,90,90,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    } else if (side === 'diag') {
      // 대각선 빛줄기 — 모서리에서 대각선으로 가로지르는 오렌지·마젠타
      const g1 = ctx2d.createLinearGradient(x, y, x + W, y + H);
      g1.addColorStop(0, 'rgba(255,236,190,0.95)');
      g1.addColorStop(0.2, 'rgba(255,150,64,0.66)');
      g1.addColorStop(0.48, 'rgba(255,86,96,0.26)');
      g1.addColorStop(0.7, 'rgba(255,90,150,0.14)');
      g1.addColorStop(1, 'rgba(255,90,150,0)');
      ctx2d.fillStyle = g1;
      ctx2d.beginPath();
      ctx2d.moveTo(x, y); ctx2d.lineTo(x + W * 0.56, y); ctx2d.lineTo(x + W, y + H * 0.62); ctx2d.lineTo(x + W, y + H); ctx2d.lineTo(x + W * 0.42, y + H); ctx2d.lineTo(x, y + H * 0.4);
      ctx2d.closePath(); ctx2d.fill();
      const g2 = ctx2d.createRadialGradient(x, y, 0, x, y, W * 0.7);
      g2.addColorStop(0, 'rgba(255,248,220,0.95)');
      g2.addColorStop(0.32, 'rgba(255,176,90,0.6)');
      g2.addColorStop(0.7, 'rgba(255,100,60,0.18)');
      g2.addColorStop(1, 'rgba(255,100,60,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);
      const g3 = ctx2d.createRadialGradient(x + W, y + H, 0, x + W, y + H, W * 0.5);
      g3.addColorStop(0, 'rgba(255,150,200,0.6)');
      g3.addColorStop(0.5, 'rgba(255,90,140,0.22)');
      g3.addColorStop(1, 'rgba(255,90,140,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    } else {
      const left = side === 'left';
      // 1) 벽에서 번져 드는 따뜻한 빛의 띠
      const g1 = ctx2d.createLinearGradient(left ? x : x + W, y + H * 0.12, left ? x + W * 0.8 : x + W * 0.2, y + H * 0.46);
      g1.addColorStop(0, 'rgba(255,214,150,0.92)');
      g1.addColorStop(0.26, 'rgba(255,132,52,0.62)');
      g1.addColorStop(0.6, 'rgba(255,64,74,0.22)');
      g1.addColorStop(1, 'rgba(255,64,74,0)');
      ctx2d.fillStyle = g1;
      ctx2d.fillRect(x, y, W, H);

      // 2) 뜨거운 빛덩어리 (위쪽)
      const cx = left ? x + W * 0.02 : x + W * 0.98;
      const cy = y + H * 0.24;
      const g2 = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, W * 0.62);
      g2.addColorStop(0, 'rgba(255,244,214,0.95)');
      g2.addColorStop(0.3, 'rgba(255,170,90,0.62)');
      g2.addColorStop(0.66, 'rgba(255,100,40,0.18)');
      g2.addColorStop(1, 'rgba(255,100,40,0)');
      ctx2d.fillStyle = g2;
      ctx2d.fillRect(x, y, W, H);

      // 3) 아래쪽 붉은 새어나옴
      const cy2 = y + H * 0.8;
      const g3 = ctx2d.createRadialGradient(cx, cy2, 0, cx, cy2, W * 0.46);
      g3.addColorStop(0, 'rgba(255,120,140,0.55)');
      g3.addColorStop(0.5, 'rgba(255,80,90,0.2)');
      g3.addColorStop(1, 'rgba(255,80,90,0)');
      ctx2d.fillStyle = g3;
      ctx2d.fillRect(x, y, W, H);
    }

    ctx2d.restore();
  }

  /* ── 할레이션: 밝은 하이라이트 주변이 붉은빛·주황빛으로 은은하게 번지는 필름 효과 ── */
  function drawHalation(ctx2d, work, L) {
    const alpha = pipe.halation / 100;
    if (alpha <= 0.001) return;
    const g = ensureCanvas(glowCv, L.pw, L.ph);
    const gx = g.getContext('2d');
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.globalCompositeOperation = 'source-over';
    gx.globalAlpha = 1;
    gx.clearRect(0, 0, L.pw, L.ph);
    const hasFilter = typeof gx.filter === 'string';
    const blurPx = Math.max(2.4, L.pw * 0.026);
    if (hasFilter) {
      // 하이라이트만 추려내(대비↑·밝기↓) 넓게 블러 → 붉은 주황으로 물들인 뒤 screen 합성
      gx.filter = `blur(${blurPx}px) brightness(0.86) contrast(2.7) saturate(0)`;
      gx.drawImage(work, 0, 0);
      gx.filter = 'none';
      gx.globalCompositeOperation = 'multiply';
      gx.fillStyle = 'rgb(255,96,48)';
      gx.fillRect(0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'source-over';
    } else {
      // canvas filter 미지원 브라우저: 축소→확대 블러에 하이라이트 강조
      const sw = Math.max(8, Math.round(L.pw / 16)), sh = Math.max(8, Math.round(L.ph / 16));
      const small = ensureCanvas(tmpCv, sw, sh);
      const sx = small.getContext('2d');
      sx.clearRect(0, 0, sw, sh);
      sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
      sx.drawImage(work, 0, 0, sw, sh);
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
      gx.filter = 'none';
      gx.drawImage(small, 0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'multiply';
      gx.fillStyle = 'rgb(255,110,60)';
      gx.fillRect(0, 0, L.pw, L.ph);
      gx.globalCompositeOperation = 'source-over';
    }
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.globalCompositeOperation = 'screen';
    ctx2d.globalAlpha = Math.min(0.82, alpha * 0.86);
    ctx2d.drawImage(g, L.px, L.py);
    ctx2d.restore();
  }

  function drawVignette(ctx2d, L) {
    const a = pipe.vignette / 100;
    if (a <= 0.001) return;
    const cx = L.px + L.pw / 2, cy = L.py + L.ph / 2;
    const rMax = Math.hypot(L.pw, L.ph) / 2;
    const g = ctx2d.createRadialGradient(cx, cy, rMax * 0.36, cx, cy, rMax * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, `rgba(0,0,0,${(0.2 * a).toFixed(3)})`);
    g.addColorStop(0.85, `rgba(0,0,0,${(0.62 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(0,0,0,${(0.9 * a).toFixed(3)})`);
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(L.px, L.py, L.pw, L.ph);
    ctx2d.clip();
    ctx2d.fillStyle = g;
    ctx2d.fillRect(L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  /* 리얼 35mm 필름 그레인 — 픽셀 단위(어두운 영역·중간톤 가중)로 유기적 입자를 입힌다.
     캔버스 픽셀 기준 1:1이라 미리보기와 저장본(1080×1440)의 입자 비율이 같다. */
  function drawGrain(ctx2d, L) {
    const a = pipe.grain / 100;
    if (a <= 0.001) return;
    const w = L.pw, h = L.ph;
    if (w < 2 || h < 2) return;
    const field = grainFields[noiseIdx % grainFields.length];
    const fine = field.fine, chroma = field.chroma;
    let img;
    try { img = ctx2d.getImageData(L.px, L.py, w, h); } catch (e) { return; }
    const d = img.data;
    const amp = a * 62;                    // 100% 기준 최대 진폭
    const ox = (noiseIdx * 53) & GRAIN_MASK, oy = (noiseIdx * 97) & GRAIN_MASK;
    const ox2 = (ox + 71) & GRAIN_MASK, oy2 = (oy + 43) & GRAIN_MASK;
    for (let y = 0, i = 0; y < h; y++) {
      const gy = ((y + oy) & GRAIN_MASK) * GRAIN_N;
      const gy2 = ((y + oy2) & GRAIN_MASK) * GRAIN_N;
      for (let x = 0; x < w; x++, i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r * 77 + g * 150 + b * 29) >> 8;
        const wt = GRAIN_WT[lum];
        const idx = gy + ((x + ox) & GRAIN_MASK);
        const n = fine[idx] * amp * wt;
        // 흑백 필름은 순수 루마 입자만(색 잔차 0)
        const c = pipe.mono ? 0 : chroma[gy2 + ((x + ox2) & GRAIN_MASK)] * amp * wt * 0.22;
        // 입자 모양: 루마 중심의 그레인 + 약한 색 잔차(붉은·푸른 편차)
        let nr = r + n + c;
        let ng = g + n - c * 0.55;
        let nb = b + n - c * 0.9;
        d[i] = nr < 0 ? 0 : nr > 255 ? 255 : nr;
        d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : ng;
        d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : nb;
      }
    }
    ctx2d.putImageData(img, L.px, L.py);
  }

  /* ── 날짜 스탬프 (오렌지 7세그먼트 LCD) ── */
  const SEG_MAP = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
  };
  function stampText(sel) {
    if (sel === 'off') return null;
    if (sel === '98') return "'98 12 19";
    if (sel === '26') return "'26 12 19";
    const d = new Date();
    return `'${String(d.getFullYear()).slice(-2)} ${pad2(d.getMonth() + 1)} ${pad2(d.getDate())}`;
  }
  function todayStampString() {
    const d = new Date();
    return `'${String(d.getFullYear()).slice(-2)} ${pad2(d.getMonth() + 1)} ${pad2(d.getDate())}`;
  }

  function drawSevenSegDigit(ctx2d, digit, x, y, w, h, th, color) {
    const segs = SEG_MAP[digit];
    if (!segs) return;
    const p = th * 0.5;      // 모서리 여백
    const midY = y + h / 2;
    const seg = (name) => {
      if (segs.indexOf(name) === -1) return;
      ctx2d.beginPath();
      if (name === 'a') { ctx2d.moveTo(x + p + th * 0.35, y + th * 0.5); ctx2d.lineTo(x + w - p - th * 0.35, y + th * 0.5); }
      else if (name === 'g') { ctx2d.moveTo(x + p + th * 0.35, midY); ctx2d.lineTo(x + w - p - th * 0.35, midY); }
      else if (name === 'd') { ctx2d.moveTo(x + p + th * 0.35, y + h - th * 0.5); ctx2d.lineTo(x + w - p - th * 0.35, y + h - th * 0.5); }
      else if (name === 'f') { ctx2d.moveTo(x + th * 0.5, y + p + th * 0.35); ctx2d.lineTo(x + th * 0.5, midY - p - th * 0.35); }
      else if (name === 'b') { ctx2d.moveTo(x + w - th * 0.5, y + p + th * 0.35); ctx2d.lineTo(x + w - th * 0.5, midY - p - th * 0.35); }
      else if (name === 'e') { ctx2d.moveTo(x + th * 0.5, midY + p + th * 0.35); ctx2d.lineTo(x + th * 0.5, y + h - p - th * 0.35); }
      else if (name === 'c') { ctx2d.moveTo(x + w - th * 0.5, midY + p + th * 0.35); ctx2d.lineTo(x + w - th * 0.5, y + h - p - th * 0.35); }
      ctx2d.strokeStyle = color;
      ctx2d.lineWidth = th;
      ctx2d.lineCap = 'round';
      ctx2d.stroke();
    };
    ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach(seg);
  }

  function drawStamp(ctx2d, L) {
    const str = stampText(state.stamp);
    if (!str) return;
    const h = L.pw * 0.044;
    const w = h * 0.55;
    const th = h * 0.125;
    const gap = h * 0.17;
    const space = h * 0.5;
    const primeW = h * 0.2;

    const walk = (draw) => {
      let cx = 0;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === "'") {
          if (draw) {
            const px = cx, py = 0;
            ctx2d.beginPath();
            ctx2d.moveTo(px + primeW * 0.55, py + h * 0.02);
            ctx2d.lineTo(px + primeW * 1.05, py + h * 0.02);
            ctx2d.lineTo(px + primeW * 0.5, py + h * 0.32);
            ctx2d.lineTo(px + primeW * 0.05, py + h * 0.32);
            ctx2d.closePath();
            ctx2d.fillStyle = ctx2d.strokeStyle;
            ctx2d.fill();
          }
          cx += primeW + gap * 0.3;
        } else if (ch === ' ') {
          cx += space;
        } else {
          if (draw) drawSevenSegDigit(ctx2d, ch, cx, 0, w, h, th, ctx2d.strokeStyle);
          cx += w + gap;
        }
      }
      return cx - gap;
    };

    const totalW = walk(false);
    const right = L.px + L.pw - L.pw * 0.055;
    const bottom = L.py + L.ph - L.ph * 0.05;
    const startX = right - totalW;
    const startY = bottom - h;

    ctx2d.save();
    ctx2d.translate(startX, startY);
    ctx2d.strokeStyle = '#FF8B2C';
    ctx2d.fillStyle = '#FF8B2C';
    ctx2d.globalAlpha = 0.95;
    ctx2d.shadowColor = 'rgba(255,104,20,0.85)';
    ctx2d.shadowBlur = Math.max(2, h * 0.38);
    ctx2d.lineJoin = 'round';
    walk(true);
    ctx2d.restore();
  }

  /* ── 폴라로이드 종이 & 손글씨 메모 ── */
  function drawPolaroidPaper(ctx2d, L) {
    const g = ctx2d.createLinearGradient(0, 0, L.W, L.H);
    g.addColorStop(0, '#FAF6EE');
    g.addColorStop(0.55, '#F4EFE4');
    g.addColorStop(1, '#EBE5D8');
    ctx2d.fillStyle = g;
    ctx2d.fillRect(0, 0, L.W, L.H);
    // 가장자리 살짝 그을린 종이 느낌
    const v = ctx2d.createRadialGradient(L.W / 2, L.H * 0.42, L.W * 0.32, L.W / 2, L.H * 0.45, L.W * 0.85);
    v.addColorStop(0, 'rgba(120,95,60,0)');
    v.addColorStop(1, 'rgba(120,95,60,0.10)');
    ctx2d.fillStyle = v;
    ctx2d.fillRect(0, 0, L.W, L.H);
    // 사진 자리 그림자
    ctx2d.save();
    ctx2d.shadowColor = 'rgba(70,52,32,0.34)';
    ctx2d.shadowBlur = Math.max(4, 16 * L.scale);
    ctx2d.shadowOffsetY = Math.max(1, 4 * L.scale);
    ctx2d.fillStyle = '#201d19';
    ctx2d.fillRect(L.px, L.py, L.pw, L.ph);
    ctx2d.restore();
  }

  function drawPolaroidMemo(ctx2d, L) {
    const text = (state.memo || '').trim();
    if (!text) return;
    const maxW = L.W - 112 * L.scale;
    let fs = Math.round(70 * L.scale);
    let font = `700 ${fs}px Gaegu, "Nanum Pen Script", "Comic Sans MS", cursive, sans-serif`;
    ctx2d.save();
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillStyle = '#2e2a25';
    ctx2d.font = font;
    let mw = ctx2d.measureText(text).width;
    while (mw > maxW && fs > 22 * L.scale) {
      fs -= 1;
      font = `700 ${fs}px Gaegu, "Nanum Pen Script", "Comic Sans MS", cursive, sans-serif`;
      ctx2d.font = font;
      mw = ctx2d.measureText(text).width;
    }
    const cx = L.W / 2;
    const cy = L.py + L.ph + (L.H - L.py - L.ph) * 0.54;
    ctx2d.fillText(text, cx, cy);
    ctx2d.restore();
  }

  /* ════════════════════════════ 에디션 프레임 공통 도우미 ════════════════════════════ */
  function prng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function rgba(hex, a) { const c = hexToRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
  function serifFont(weight, size) { return `${weight} ${Math.max(6, size)}px "Nanum Myeongjo","Noto Serif KR",Batang,"AppleMyungjo",Georgia,serif`; }
  function sansFont(weight, size) { return `${weight} ${Math.max(6, size)}px Pretendard,"Pretendard Variable","Noto Sans KR",sans-serif`; }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    const lines = [];
    const paras = String(text == null ? '' : text).split(/\n/);
    for (const para of paras) {
      const words = para.split(/\s+/).filter(Boolean);
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
        if (cur) { lines.push(cur); cur = ''; }
        if (ctx.measureText(w).width <= maxW) { cur = w; continue; }
        let chunk = '';
        for (const ch of w) {
          if (chunk && ctx.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch; }
          else chunk += ch;
        }
        cur = chunk;
      }
      if (cur) lines.push(cur);
    }
    return lines.length ? lines : [''];
  }
  function fitWrapped(ctx, text, maxW, maxLines, maxSize, minSize, fontFn) {
    let size = maxSize;
    while (size > minSize) {
      ctx.font = fontFn(size);
      const lines = wrapLines(ctx, text, maxW);
      if (lines.length <= maxLines) return { size, lines };
      size -= Math.max(1, size * 0.06);
    }
    ctx.font = fontFn(minSize);
    return { size: minSize, lines: wrapLines(ctx, text, maxW).slice(0, maxLines) };
  }
  function fitOneLine(ctx, text, maxW, maxSize, minSize, fontFn) {
    let size = maxSize;
    ctx.font = fontFn(size);
    while (ctx.measureText(text).width > maxW && size > minSize) {
      size -= Math.max(0.5, size * 0.05);
      ctx.font = fontFn(size);
    }
    return size;
  }
  function drawTracked(ctx, text, cx, y, tracking, align) {
    const chars = Array.from(String(text));
    const ws = chars.map((ch) => ctx.measureText(ch).width);
    let total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let x = align === 'left' ? cx : align === 'right' ? cx - total : cx - total / 2;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += ws[i] + tracking; });
    ctx.textAlign = prevAlign;
    return total;
  }
  function drawCoverBias(ctx, src, dx, dy, dw, dh, biasY) {
    const sw = src.w, sh = src.h;
    const sc = Math.max(dw / sw, dh / sh);
    const cw = dw / sc, ch = dh / sc;
    const sx = (sw - cw) / 2;
    const sy = clamp((sh - ch) * (biasY == null ? 0.42 : biasY), 0, Math.max(0, sh - ch));
    ctx.drawImage(src.el, sx, sy, cw, ch, dx, dy, dw, dh);
  }
  function drawGradedPhoto(ctx, x, y, w, h, src, biasY) {
    const tw = Math.max(2, Math.round(w)), th = Math.max(2, Math.round(h));
    if (!src) {
      ctx.save();
      ctx.fillStyle = '#22232a'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#8e887d'; ctx.font = sansFont(600, Math.min(w, h) * 0.09); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), x + w / 2, y + h / 2);
      ctx.restore();
      return;
    }
    const c = ensureCanvas(photoCv, tw, th);
    const cx = photoCv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, tw, th);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    drawCoverBias(cx, src, 0, 0, tw, th, biasY);
    if (!pipe) buildPipeline();
    applyGrade(cx, tw, th);
    ctx.drawImage(c, x, y, w, h);
  }
  function drawPaperTexture(ctx, L, seed, grainAlpha, fiberAlpha) {
    const W = L.W, H = L.H, s = L.scale;
    ctx.save();
    const pat = ctx.createPattern(noiseTiles[seed % noiseTiles.length], 'repeat');
    if (pat) {
      ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grainAlpha;
      ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
    const rnd = prng(seed * 9973 + 17);
    ctx.save();
    ctx.strokeStyle = `rgba(90,70,40,${fiberAlpha})`;
    ctx.lineWidth = Math.max(0.5, 1 * s);
    const n = Math.round(90 * s + 18);
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H, len = (8 + rnd() * 34) * s, a = (rnd() - 0.5) * 0.9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
    ctx.restore();
  }
  function drawStains(ctx, L, seed, count, alpha) {
    const W = L.W, H = L.H, s = L.scale;
    const rnd = prng(seed * 7919 + 5);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const x = rnd() * W, y = rnd() * H, r = (40 + rnd() * 150) * s;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(112,82,38,${alpha * (0.6 + rnd() * 0.4)})`);
      g.addColorStop(0.55, `rgba(112,82,38,${alpha * 0.35})`);
      g.addColorStop(1, 'rgba(112,82,38,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r * (0.8 + rnd() * 0.6), r * (0.6 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawEdgeAging(ctx, L, strength, rgbStr) {
    const W = L.W, H = L.H;
    ctx.save();
    const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(0.72, `rgba(${rgbStr},${0.05 * strength})`);
    rg.addColorStop(1, `rgba(${rgbStr},${0.32 * strength})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(${rgbStr},${0.17 * strength})`); g.addColorStop(0.1, 'rgba(0,0,0,0)');
    g.addColorStop(0.9, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${rgbStr},${0.19 * strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `rgba(${rgbStr},${0.15 * strength})`); g.addColorStop(0.08, 'rgba(0,0,0,0)');
    g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${rgbStr},${0.17 * strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function drawFold(ctx, W, H, s, strength) {
    if (strength <= 0) return;
    const t = Math.max(1, 1.6 * s);
    ctx.save();
    let g = ctx.createLinearGradient(W / 2 - 16 * s, 0, W / 2 + 16 * s, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.42, `rgba(40,30,15,${0.10 * strength})`);
    g.addColorStop(0.5, `rgba(255,255,255,${0.30 * strength})`);
    g.addColorStop(0.58, `rgba(40,30,15,${0.08 * strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(W / 2 - 16 * s, 0, 32 * s, H);
    ctx.fillStyle = `rgba(40,30,15,${0.09 * strength})`; ctx.fillRect(W / 2 - t / 2, 0, t, H);
    g = ctx.createLinearGradient(0, H / 2 - 16 * s, 0, H / 2 + 16 * s);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.42, `rgba(40,30,15,${0.10 * strength})`);
    g.addColorStop(0.5, `rgba(255,255,255,${0.30 * strength})`);
    g.addColorStop(0.58, `rgba(40,30,15,${0.08 * strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, H / 2 - 16 * s, W, 32 * s);
    ctx.fillStyle = `rgba(40,30,15,${0.09 * strength})`; ctx.fillRect(0, H / 2 - t / 2, W, t);
    ctx.restore();
  }
  function drawInkSpecks(ctx, L, seed, count, colorCss) {
    const rnd = prng(seed * 3571 + 3);
    ctx.save(); ctx.fillStyle = colorCss;
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = 0.22 + rnd() * 0.45;
      const r = (0.5 + rnd() * 1.8) * L.scale;
      ctx.beginPath(); ctx.arc(rnd() * L.W, rnd() * L.H, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawStar(ctx, cx, cy, r, color, points) {
    const n = points || 5;
    ctx.save(); ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / n;
      const rr = i % 2 === 0 ? r : r * 0.44;
      const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  function drawArcText(ctx, text, cx, cy, radius, centerAngle, tracking, dir) {
    const chars = Array.from(String(text));
    const ws = chars.map((c) => ctx.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    const totalAng = total / radius;
    const prevAlign = ctx.textAlign, prevBase = ctx.textBaseline;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let ang = centerAngle - totalAng / 2;
    chars.forEach((ch, i) => {
      const w = ws[i];
      const mid = ang + (w + tracking) / 2 / radius;
      // bottom: 왼쪽→오른쪽으로 읽도록 중심각 기준 대칭 이동
      const a = dir === 'bottom' ? 2 * centerAngle - mid : mid;
      const px = cx + Math.cos(a) * radius, py = cy + Math.sin(a) * radius;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(dir === 'bottom' ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      ang += (w + tracking) / radius;
    });
    ctx.textAlign = prevAlign; ctx.textBaseline = prevBase;
  }
  function arcTextAngular(text, ctx, radius, tracking) {
    const chars = Array.from(String(text));
    let total = tracking * Math.max(0, chars.length - 1);
    chars.forEach((c) => { total += ctx.measureText(c).width; });
    return total / radius;
  }

  /* ════════════════════════════ 신문 1면 ════════════════════════════ */
  const NEWS_FILLER = [
    '어느덧 한 해가 저물어 간다. 동네 골목마다 사람들의 웃음소리가 넘쳐나고, 오늘도 평범한 하루가 특별한 기억으로 남는다.',
    '취재진이 현장을 찾았을 때 주인공은 환하게 웃으며 손을 흔들어 보였다. 주변 이웃들도 한마디씩 거들며 기쁨을 함께 나눴다.',
    '전문가들은 이번 소식이 오래도록 회자될 만하다며, 무엇보다 진심이 담겨 있어 더욱 값지다고 전했다.',
    '한편 우리 동네 소식통에 따르면 내일도 맑은 날씨가 이어질 전망이며, 따뜻한 차 한 잔과 함께 옛 추억을 떠올리기 좋은 날이 될 것으로 보인다.',
    '기자는 이 순간을 오래 간직하고 싶다는 마음으로 셔터를 눌렀다. 사진 속 표정은 세월이 흘러도 변하지 않을 것이다.',
    '관계자들은 앞으로도 이러한 따뜻한 이야기가 곳곳에서 계속 이어지길 바란다고 밝혔다. 오늘의 주인공에게 큰 박수를 보낸다.',
    '지면을 준비한 편집진은 독자 여러분의 하루에 작은 미소가 번지기를 바란다는 인사를 전해 왔다.',
  ];
  const NEWS_FILLER_EN = [
    'The year is quietly drawing to a close. Laughter spills from every corner of the neighborhood, and another ordinary day settles into a very special memory.',
    'When our reporter arrived on the scene, the star of the day waved brightly with a warm smile. Neighbors chimed in one by one, sharing the joy.',
    'Experts say this news will be talked about for a long time, and that it is all the more precious for the sincerity behind it.',
    'Meanwhile, local sources say tomorrow will bring more clear skies — a fine day to brew a warm cup of tea and wander back through old memories.',
    'Our reporter pressed the shutter, wishing to keep this moment for a long time. The expression in the photo will not change as the years go by.',
    'Those involved said they hope warm stories like this one will keep spreading through town. A big round of applause for today’s star.',
    'The editors who prepared this page send their regards, hoping a small smile finds its way into your day.',
  ];
  const NEWS_FILLER_JA = [
    '気がつけば、年の瀬もすぐそこ。町の路地ごとに笑い声があふれ、今日も何気ない一日が特別な記憶として残っていく。',
    '取材に訪れたとき、主役は明るく笑って手を振ってくれた。まわりの人たちもひとことずつ添えて、喜びを分かち合った。',
    '専門家は「この知らせは長く語り継がれるだろう。なにより真心がこもっていて、いっそう価値がある」と語った。',
    'なお町のうわさによれば、明日も晴れが続く見込みで、温かいお茶を一杯いれながら昔の思い出にひたるのにぴったりの一日になりそうだ。',
    '記者はこの瞬間を長く残しておきたいという気持ちでシャッターを切った。写真の中の表情は、時が経っても変わらないだろう。',
    '関係者は「これからもこうした温かい話が町のあちこちに続いてほしい」と話した。今日の主役に大きな拍手を送りたい。',
    '紙面を準備した編集部からは、読者のみなさんの一日に小さな笑顔が広がりますように、とのあいさつが届いた。',
  ];
  const NEWS_DECADES = {
    '1970': {
      label: '1970년대', labelEn: '1970s', labelJa: '1970年代',
      date: '1972년 7월 4일 (화)', dateEn: 'July 4, 1972 (Tue)', dateJa: '昭和47年7月4日 (火)',
      price: '값 50원', priceEn: 'Price 50 won', priceJa: '1部 50円',
      badge: '특종', badgeEn: 'SCOOP', badgeJa: '特ダネ',
      paper: '#d3ba82', paper2: '#c8b078', paperLight: '#e0d0a4', ink: '#2a2116', accent: '#93301d',
      mastSize: 138, headMax: 72, subSize: 31, photoH: 496, cols: 3, halftoneCell: 6.4,
      photoPaper: [226, 207, 164], photoInk: [38, 31, 22], photoContrast: 1.22, photoBright: -0.02,
      grain: 0.26, stains: 0.12, fold: 0.95, aging: 1.05, boxed: false, accentBar: false,
      lead: '【추억 특종】', leadEn: '[RETRO SCOOP]', leadJa: '【思い出特ダネ】',
    },
    '1980': {
      label: '1980년대', labelEn: '1980s', labelJa: '1980年代',
      date: '1986년 12월 19일 (금)', dateEn: 'December 19, 1986 (Fri)', dateJa: '昭和61年12月19日 (金)',
      price: '값 100원', priceEn: 'Price 100 won', priceJa: '1部 100円',
      badge: '단독', badgeEn: 'EXCLUSIVE', badgeJa: '独占',
      paper: '#e2d6b6', paper2: '#d8caa4', paperLight: '#ece2c8', ink: '#2c261c', accent: '#9a3b22',
      mastSize: 126, headMax: 66, subSize: 29, photoH: 474, cols: 3, halftoneCell: 5.2,
      photoPaper: [236, 227, 204], photoInk: [40, 34, 27], photoContrast: 1.16, photoBright: -0.01,
      grain: 0.19, stains: 0.085, fold: 0.7, aging: 0.85, boxed: true, accentBar: false,
      lead: '【본보 단독】', leadEn: '[EXCLUSIVE]', leadJa: '【本紙独占】',
    },
    '1990': {
      label: '1990년대', labelEn: '1990s', labelJa: '1990年代',
      date: '1993년 10월 12일 (화)', dateEn: 'October 12, 1993 (Tue)', dateJa: '平成5年10月12日 (火)',
      price: '값 200원', priceEn: 'Price 200 won', priceJa: '1部 200円',
      badge: '화제', badgeEn: 'HOT TOPIC', badgeJa: '話題',
      paper: '#ebe9e2', paper2: '#e2dfd6', paperLight: '#f2f0ea', ink: '#23252b', accent: '#e0591c',
      mastSize: 116, headMax: 62, subSize: 27, photoH: 460, cols: 3, halftoneCell: 4.4,
      photoPaper: [244, 242, 236], photoInk: [36, 37, 44], photoContrast: 1.12, photoBright: 0.0,
      grain: 0.12, stains: 0.045, fold: 0.45, aging: 0.55, boxed: false, accentBar: true,
      lead: '【오늘의 화제】', leadEn: '[TODAY’S TOP STORY]', leadJa: '【今日の話題】',
    },
  };

  function drawHalftonePhoto(ctx, x, y, w, h, src, cfg, s, colorOverride) {
    if (!src) {
      ctx.save();
      ctx.fillStyle = rgba(cfg.paperLight, 0.9); ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgba(cfg.ink, 0.5); ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = rgba(cfg.ink, 0.5); ctx.font = serifFont(700, 22 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), x + w / 2, y + h / 2);
      ctx.restore(); return;
    }
    const tw = Math.max(2, Math.round(w)), th = Math.max(2, Math.round(h));
    const c = ensureCanvas(photoCv, tw, th);
    const cx = photoCv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, tw, th);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    drawCoverBias(cx, src, 0, 0, tw, th, 0.42);
    if (!pipe) buildPipeline();
    applyGrade(cx, tw, th);
    const img = cx.getImageData(0, 0, tw, th);
    const d = img.data;
    const color = colorOverride === undefined ? state.news.print === 'color' : !!colorOverride;
    const cell = Math.max(2.6, cfg.halftoneCell * s);
    const ang = 0.46, ca = Math.cos(ang), sa = Math.sin(ang);
    const ax = 2 * Math.PI * ca / cell, ay = 2 * Math.PI * sa / cell;
    const bx = -2 * Math.PI * sa / cell, by = 2 * Math.PI * ca / cell;
    const cosAX = new Float32Array(tw), sinAX = new Float32Array(tw);
    const cosBX = new Float32Array(tw), sinBX = new Float32Array(tw);
    for (let i = 0; i < tw; i++) { cosAX[i] = Math.cos(ax * i); sinAX[i] = Math.sin(ax * i); cosBX[i] = Math.cos(bx * i); sinBX[i] = Math.sin(bx * i); }
    const cosAY = new Float32Array(th), sinAY = new Float32Array(th);
    const cosBY = new Float32Array(th), sinBY = new Float32Array(th);
    for (let i = 0; i < th; i++) { cosAY[i] = Math.cos(ay * i); sinAY[i] = Math.sin(ay * i); cosBY[i] = Math.cos(by * i); sinBY[i] = Math.sin(by * i); }
    const pp = cfg.photoPaper, pk = cfg.photoInk;
    const contrast = cfg.photoContrast || 1.12, sharp = 9;
    for (let yy = 0; yy < th; yy++) {
      const cAy = cosAY[yy], sAy = sinAY[yy], cBy = cosBY[yy], sBy = sinBY[yy];
      for (let xx = 0; xx < tw; xx++) {
        const i = (yy * tw + xx) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lum = clamp((lum - 0.5) * contrast + 0.5 + (cfg.photoBright || 0), 0, 1);
        const c1 = cosAX[xx] * cAy - sinAX[xx] * sAy;
        const c2 = cosBX[xx] * cBy - sinBX[xx] * sBy;
        const t = 0.5 + 0.25 * (c1 + c2);
        const cov = clamp((t - lum) * sharp + 0.5, 0, 1);
        if (color) {
          const cr = clamp(r + (r - lum * 255) * 0.12, 0, 255);
          const cg = clamp(g + (g - lum * 255) * 0.12, 0, 255);
          const cb = clamp(b + (b - lum * 255) * 0.12, 0, 255);
          d[i] = clamp(pp[0] * (1 - cov) + cr * cov, 0, 255);
          d[i + 1] = clamp(pp[1] * (1 - cov) + cg * cov, 0, 255);
          d[i + 2] = clamp(pp[2] * (1 - cov) + cb * cov, 0, 255);
        } else {
          d[i] = clamp(pp[0] * (1 - cov) + pk[0] * cov, 0, 255);
          d[i + 1] = clamp(pp[1] * (1 - cov) + pk[1] * cov, 0, 255);
          d[i + 2] = clamp(pp[2] * (1 - cov) + pk[2] * cov, 0, 255);
        }
      }
    }
    cx.putImageData(img, 0, 0);
    ctx.drawImage(c, x, y, w, h);
  }

  function drawNewspaperPage(ctx, L, src) {
    const st = state.news.style || 'classic';
    if (st === 'sports') return drawNewsSportsPage(ctx, L, src);
    if (st === 'extra') return drawNewsExtraPage(ctx, L, src);
    if (st === 'weekend') return drawNewsWeekendPage(ctx, L, src);
    if (st === 'tabloid') return drawNewsTabloidPage(ctx, L, src);
    const W = L.W, H = L.H, s = L.scale;
    const N = state.news;
    const cfg = NEWS_DECADES[N.decade] || NEWS_DECADES['1980'];
    const M = 64 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, cfg.paperLight); bg.addColorStop(0.35, cfg.paper); bg.addColorStop(1, cfg.paper2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 31, 5, cfg.stains);
    drawEdgeAging(ctx, L, cfg.aging, '120,92,46');

    ctx.fillStyle = cfg.ink; ctx.textBaseline = 'alphabetic';
    ctx.font = serifFont(700, 21 * s);
    ctx.textAlign = 'left'; ctx.fillText(pick(cfg.date, cfg.dateEn || cfg.date, cfg.dateJa || cfg.date), M, 116 * s);
    ctx.textAlign = 'center'; ctx.fillText(pick('제 1 면', 'PAGE 1', '第1面'), W / 2, 116 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick(cfg.price, cfg.priceEn || cfg.price, cfg.priceJa || cfg.price), W - M, 116 * s);
    ctx.fillRect(M, 130 * s, cw, 2.4 * s);
    ctx.fillRect(M, 136 * s, cw, 1 * s);

    const mast = (N.masthead || '').trim() || pick('추억일보', 'DAILY RETRO', '思い出日報');
    let ms = cfg.mastSize;
    const mastFit = fitOneLine(ctx, mast, cw - 16 * s, ms * s, 52 * s, (sz) => serifFont(800, sz));
    ctx.textAlign = 'center'; ctx.fillStyle = cfg.ink;
    ctx.shadowColor = rgba(cfg.ink, 0.35); ctx.shadowBlur = 1.6 * s;
    const mastBase = 142 * s + mastFit * 0.9;
    ctx.fillText(mast, W / 2, mastBase);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    let y = mastBase + 20 * s;
    ctx.fillRect(M, y, cw, 6 * s);
    ctx.fillRect(M, y + 10 * s, cw, 2 * s);
    y += 26 * s;
    const photoTop = y + 232 * s;

    // kicker 배지
    const kickY = y;
    const badgeTxt = pick(cfg.badge, cfg.badgeEn || cfg.badge, cfg.badgeJa || cfg.badge);
    let kickW = 78 * s;
    if (cfg.accentBar) {
      ctx.fillStyle = cfg.accent; ctx.font = sansFont(800, 17 * s);
      kickW = Math.max(84 * s, ctx.measureText(badgeTxt).width + 24 * s);
      roundRect(ctx, M, kickY, kickW, 30 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, M + kickW / 2, kickY + 16 * s);
    } else {
      ctx.fillStyle = cfg.ink; ctx.font = serifFont(800, 18 * s);
      kickW = Math.max(78 * s, ctx.measureText(badgeTxt).width + 22 * s);
      ctx.fillRect(M, kickY, kickW, 30 * s);
      ctx.fillStyle = cfg.paperLight; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, M + kickW / 2, kickY + 16 * s);
    }
    const kickLineX = Math.max(90 * s, kickW + 6 * s);
    ctx.fillStyle = cfg.ink; ctx.globalAlpha = 0.5;
    ctx.fillRect(M + kickLineX, kickY + 14.5 * s, cw - kickLineX, 1.2 * s);
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';

    // 대제목
    const head = (N.headline || '').trim() || pick('오늘의 1면', 'FRONT PAGE', '今日の1面');
    const fit = fitWrapped(ctx, head, cw - 24 * s, 2, cfg.headMax * s, 36 * s, (sz) => serifFont(800, sz));
    let hy = kickY + 30 * s + 14 * s + fit.size * 0.82;
    ctx.textAlign = 'center'; ctx.fillStyle = cfg.ink;
    ctx.shadowColor = rgba(cfg.ink, 0.28); ctx.shadowBlur = 1.2 * s;
    fit.lines.forEach((ln, i) => {
      ctx.font = serifFont(800, fit.size);
      ctx.fillText(ln, W / 2, hy + i * fit.size * 1.12);
    });
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 부제
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 30 * s, cfg.subSize * s, 15 * s, (sz) => serifFont(700, sz));
      const subY = photoTop - 16 * s;
      ctx.font = serifFont(700, ss);
      ctx.fillStyle = rgba(cfg.ink, 0.92); ctx.textAlign = 'center';
      ctx.fillText(sub, W / 2, subY);
      const tw = ctx.measureText(sub).width;
      ctx.fillStyle = rgba(cfg.ink, 0.4);
      const lx = W / 2 - tw / 2 - 16 * s, rx = W / 2 + tw / 2 + 16 * s;
      if (lx > M + 10 * s) ctx.fillRect(M + 6 * s, subY - ss * 0.32, lx - M - 6 * s, 1.4 * s);
      if (rx < W - M - 10 * s) ctx.fillRect(rx, subY - ss * 0.32, W - M - 6 * s - rx, 1.4 * s);
    }

    // 사진 (하프톤)
    const ph = cfg.photoH * s;
    if (cfg.boxed) {
      ctx.strokeStyle = rgba(cfg.ink, 0.55); ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.strokeRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    }
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, cfg, s);
    ctx.strokeStyle = rgba(cfg.ink, 0.5); ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.strokeRect(M, photoTop, cw, ph);

    // 캡션
    const py2 = photoTop + ph;
    let cy = py2 + 34 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 8 * s, 23 * s, 13 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, cs); ctx.textAlign = 'left'; ctx.fillStyle = rgba(cfg.ink, 0.95);
      ctx.fillText('▲ ' + cap, M + 2 * s, cy);
    }
    if (cfg.accentBar) {
      ctx.fillStyle = cfg.accent; ctx.fillRect(M, cy + 12 * s, cw, 7 * s);
      cy += 12 * s;
    }
    const colTop = cy + 30 * s;
    const colGap = 22 * s;
    const colW = (cw - colGap * (cfg.cols - 1)) / cfg.cols;
    const colBottom = H - 58 * s;
    const fs = 20.5 * s, lh = 27.5 * s;
    ctx.font = serifFont(400, fs);
    const maxLinesPerCol = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const need = maxLinesPerCol * cfg.cols;
    let leadText;
    if (lang === 'en') leadText = (cfg.leadEn || cfg.lead) + ' ' + (N.sub || '') + '. ' + (N.headline || '') + ' — the whole neighborhood is already buzzing with the news. ';
    else if (lang === 'ja') leadText = (cfg.leadJa || cfg.lead) + ' ' + (N.sub || '') + '。' + (N.headline || '') + ' の知らせが届くと、町のあちこちですでに笑顔の花が咲いた。 ';
    else leadText = cfg.lead + ' ' + (N.sub || '') + '. ' + (N.headline || '') + ' 소식이 전해지자 동네 곳곳에서는 벌써 웃음꽃이 피어났다. ';
    const filler = lang === 'en' ? NEWS_FILLER_EN : lang === 'ja' ? NEWS_FILLER_JA : NEWS_FILLER;
    const pool = [leadText].concat(filler);
    const allLines = [];
    for (let pass = 0; pass < 4 && allLines.length < need; pass++) {
      for (const sent of pool) {
        const ls = wrapLines(ctx, sent, colW);
        for (const ln of ls) { allLines.push(ln); if (allLines.length >= need) break; }
        if (allLines.length >= need) break;
      }
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (let c = 0; c < cfg.cols; c++) {
      const cx0 = M + c * (colW + colGap);
      if (c > 0) { ctx.fillStyle = rgba(cfg.ink, 0.25); ctx.fillRect(cx0 - colGap / 2, colTop, Math.max(1, 1 * s), colBottom - colTop - 4 * s); }
      ctx.fillStyle = rgba(cfg.ink, 0.9); ctx.font = serifFont(400, fs);
      for (let r = 0; r < maxLinesPerCol; r++) {
        const ln = allLines[c * maxLinesPerCol + r];
        if (!ln) break;
        ctx.fillText(ln, cx0, colTop + (r + 1) * lh - 6 * s);
      }
    }
    drawStains(ctx, L, 77, 4, cfg.stains * 0.8);
    drawFold(ctx, W, H, s, cfg.fold);
    drawPaperTexture(ctx, L, 3, cfg.grain, 0.05);
    drawEdgeAging(ctx, L, cfg.aging * 0.7, '110,82,40');
    drawInkSpecks(ctx, L, 9, 46, rgba(cfg.paperLight, 0.62));
  }

  /* ── 신문 공통: 기사 채움 줄 계산 ── */
  function newsBodyLines(ctx, colW, need) {
    const N = state.news;
    const lead = lang === 'en'
      ? `${N.headline || ''} — ${N.sub || ''}. The whole neighborhood is already buzzing with the news. `
      : lang === 'ja'
        ? `${N.headline || ''}。${N.sub || ''} の知らせが届くと、町のあちこちですでに笑顔の花が咲いた。 `
        : `${N.headline || ''} 소식이 전해지자 동네 곳곳에서는 벌써 웃음꽃이 피어났다. `;
    const filler = lang === 'en' ? NEWS_FILLER_EN : lang === 'ja' ? NEWS_FILLER_JA : NEWS_FILLER;
    const pool = [lead].concat(filler);
    const all = [];
    for (let pass = 0; pass < 4 && all.length < need; pass++) {
      for (const sent of pool) {
        const ls = wrapLines(ctx, sent, colW);
        for (const ln of ls) { all.push(ln); if (all.length >= need) break; }
        if (all.length >= need) break;
      }
    }
    return all;
  }

  /* ── 신문 스타일 ② 스포츠·연예 특종: 컬러 대형 헤드라인 + 별 배지 ── */
  function drawNewsSportsPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 56 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbfaf5'); bg.addColorStop(0.6, '#f2efe6'); bg.addColorStop(1, '#e8e3d6');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 상단 컬러 배너
    ctx.fillStyle = '#13224f'; ctx.fillRect(0, 0, W, 58 * s);
    ctx.fillStyle = '#e5222c'; ctx.beginPath(); ctx.moveTo(W - 250 * s, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 58 * s); ctx.lineTo(W - 170 * s, 58 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = sansFont(900, 23 * s); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    drawTracked(ctx, pick('스포츠·연예 특종', 'SPORTS & SHOWBIZ SCOOP', 'スポーツ・芸能スクープ'), M, 30 * s, 3 * s, 'left');
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right'; ctx.font = sansFont(700, 19 * s);
    ctx.fillText(pick('1986년 12월 19일 (금)', 'December 19, 1986 (Fri)', '昭和61年12月19日 (金)'), W - M, 30 * s);
    // 제호
    const mast = (N.masthead || '').trim() || pick('스포츠 추억', 'RETRO SPORTS', 'スポーツ思い出');
    const mFit = fitOneLine(ctx, mast, cw - 100 * s, 122 * s, 46 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, mFit); ctx.fillStyle = '#13224f'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(mast, M, 172 * s);
    ctx.fillStyle = '#e5222c'; ctx.font = sansFont(900, 40 * s); ctx.fillText('★', W - M - 70 * s, 170 * s);
    drawStar(ctx, W - M - 28 * s, 150 * s, 26 * s, '#ffd23f');
    ctx.fillStyle = '#13224f'; ctx.fillRect(M, 186 * s, cw, 8 * s);
    ctx.fillStyle = '#e5222c'; ctx.fillRect(M, 186 * s, 190 * s, 8 * s);
    // 대제목 (컬러)
    const head = (N.headline || '').trim() || pick('역전 우승! 별이 빛났다', 'COMEBACK WIN!', '逆転優勝！');
    const hFit = fitWrapped(ctx, head, cw, 2, 92 * s, 44 * s, (sz) => sansFont(900, sz));
    const hy = 212 * s + hFit.size * 0.86;
    ctx.textAlign = 'center';
    hFit.lines.forEach((ln, i) => {
      const ly = hy + i * hFit.size * 1.08;
      ctx.font = sansFont(900, hFit.size);
      ctx.fillStyle = 'rgba(19,34,79,0.25)'; ctx.fillText(ln, W / 2 + 4 * s, ly + 4 * s);
      ctx.fillStyle = i === 0 ? '#e5222c' : '#13224f'; ctx.fillText(ln, W / 2, ly);
    });
    const subY = hy + (hFit.lines.length - 1) * hFit.size * 1.08 + 42 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 20 * s, 30 * s, 16 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, ss); ctx.fillStyle = '#3b4664'; ctx.fillText(sub, W / 2, subY);
    }
    // 컬러 사진
    const photoTop = subY + 26 * s, ph = 458 * s;
    const scfg = { photoPaper: [246, 244, 238], photoInk: [24, 26, 34], photoContrast: 1.12, photoBright: 0.0, halftoneCell: 4.2 };
    ctx.fillStyle = '#13224f'; ctx.fillRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, scfg, s, true);
    ctx.save(); ctx.translate(M + cw - 52 * s, photoTop + 52 * s); ctx.rotate(0.18);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 40 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#13224f'; ctx.lineWidth = 4 * s; ctx.stroke();
    drawStar(ctx, 0, 0, 26 * s, '#e5222c');
    ctx.restore();
    // 캡션 바
    const capY = photoTop + ph + 8 * s;
    ctx.fillStyle = '#13224f'; ctx.fillRect(M, capY, cw, 40 * s);
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 24 * s, 22 * s, 13 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, cs); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('▲ ' + cap, M + 12 * s, capY + 21 * s);
    }
    // 하단 박스 기사 2개
    const boxTop = capY + 58 * s, boxH = H - boxTop - 46 * s;
    const gap = 18 * s, bw = (cw - gap) / 2;
    const titles = [pick('오늘의 스코어', 'TODAY’S SCORE', '今日のスコア'), pick('이번 주의 선수', 'PLAYER OF THE WEEK', '今週の選手')];
    const accents = ['#e5222c', '#13224f'];
    ctx.textBaseline = 'alphabetic';
    for (let c = 0; c < 2; c++) {
      const bx = M + c * (bw + gap);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, boxTop, bw, boxH);
      ctx.strokeStyle = 'rgba(19,34,79,0.34)'; ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(bx, boxTop, bw, boxH);
      ctx.fillStyle = accents[c]; ctx.fillRect(bx, boxTop, bw, 36 * s);
      ctx.fillStyle = '#ffffff'; ctx.font = sansFont(800, 19 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(titles[c], bx + 12 * s, boxTop + 19 * s);
      const fs = 18.5 * s, lh = 26 * s;
      ctx.font = sansFont(500, fs); ctx.fillStyle = '#262a36'; ctx.textBaseline = 'alphabetic';
      const maxLines = Math.max(1, Math.floor((boxH - 56 * s) / lh));
      const lines = newsBodyLines(ctx, bw - 24 * s, maxLines);
      for (let r = 0; r < maxLines; r++) {
        if (!lines[r]) break;
        ctx.fillText(lines[r], bx + 12 * s, boxTop + 58 * s + r * lh);
      }
    }
    drawPaperTexture(ctx, L, 3, 0.05, 0.02);
  }

  /* ── 신문 스타일 ③ 긴급 호외 특보: 빨간 호외 스탬프 + 구겨진 갱지 ── */
  function drawNewsExtraPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 58 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#e0d2ac'); bg.addColorStop(0.45, '#d3c292'); bg.addColorStop(1, '#c7b37f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 52, 7, 0.14);
    // 구긴 자국
    const rnd = prng(7331);
    for (let i = 0; i < 26; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, ang = rnd() * Math.PI, len = (120 + rnd() * 380) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,224,0.34)' : 'rgba(92,72,36,0.22)';
      ctx.lineWidth = (1 + rnd() * 2.2) * s;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(ang) * len * 0.5 + (rnd() - 0.5) * 40 * s, y0 + Math.sin(ang) * len * 0.5);
      ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b2419'; ctx.textBaseline = 'alphabetic';
    ctx.font = serifFont(700, 20 * s);
    ctx.textAlign = 'left'; ctx.fillText(pick('1993년 12월 20일 (월)', 'December 20, 1993 (Mon)', '平成5年12月20日 (月)'), M, 96 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick('호외', 'EXTRA', '号外'), W - M, 96 * s);
    ctx.fillRect(M, 108 * s, cw, 3 * s); ctx.fillRect(M, 114 * s, cw, 1 * s);
    // 제호
    const mast = (N.masthead || '').trim() || pick('추억 호외', 'RETRO EXTRA', '思い出号外');
    const ms = fitOneLine(ctx, mast, cw - 40 * s, 118 * s, 46 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ms); ctx.fillStyle = '#241d13'; ctx.textAlign = 'center';
    ctx.fillText(mast, W / 2, 232 * s);
    ctx.fillRect(M, 250 * s, cw, 5 * s);
    // 빨간 호외 스탬프
    ctx.save(); ctx.translate(W - 132 * s, 176 * s); ctx.rotate(-0.16);
    const stTxt = pick('호외', 'EXTRA', '号外');
    ctx.font = serifFont(900, 62 * s);
    const stw = Math.max(132 * s, ctx.measureText(stTxt).width + 54 * s), sth = 96 * s;
    ctx.strokeStyle = 'rgba(196,30,24,0.88)'; ctx.lineWidth = 7 * s; ctx.strokeRect(-stw / 2, -sth / 2, stw, sth);
    ctx.lineWidth = 2.5 * s; ctx.strokeRect(-stw / 2 + 10 * s, -sth / 2 + 10 * s, stw - 20 * s, sth - 20 * s);
    ctx.fillStyle = 'rgba(196,30,24,0.88)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stTxt, 0, 3 * s);
    ctx.restore();
    // 대제목
    const head = (N.headline || '').trim() || pick('긴급 속보! 지금 이 순간', 'BREAKING NEWS!', '緊急速報！');
    const hf = fitWrapped(ctx, head, cw - 20 * s, 2, 88 * s, 40 * s, (sz) => serifFont(900, sz));
    const hy = 268 * s + hf.size * 0.9;
    ctx.fillStyle = '#1d1710'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    hf.lines.forEach((ln, i) => { ctx.font = serifFont(900, hf.size); ctx.fillText(ln, W / 2, hy + i * hf.size * 1.08); });
    const subY = hy + (hf.lines.length - 1) * hf.size * 1.08 + 42 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 40 * s, 30 * s, 15 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, ss); ctx.fillStyle = 'rgba(36,29,19,0.9)'; ctx.fillText(sub, W / 2, subY);
    }
    // 긴급 속보 띠
    const bandY = subY + 18 * s;
    ctx.fillStyle = '#c21e18'; ctx.fillRect(M, bandY, cw, 38 * s);
    ctx.fillStyle = '#fff3d8'; ctx.font = serifFont(800, 23 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('긴급 속보 · 호외', 'BREAKING · EXTRA EDITION', '緊急速報・号外'), W / 2, bandY + 20 * s, 4 * s, 'center');
    // 흑백 사진
    const photoTop = bandY + 58 * s, ph = 426 * s;
    const ecfg = { photoPaper: [222, 208, 174], photoInk: [34, 28, 20], photoContrast: 1.24, photoBright: -0.02, halftoneCell: 5.6 };
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, ecfg, s, false);
    ctx.strokeStyle = 'rgba(36,29,19,0.7)'; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(M, photoTop, cw, ph);
    ctx.strokeStyle = 'rgba(36,29,19,0.35)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(M - 6 * s, photoTop - 6 * s, cw + 12 * s, ph + 12 * s);
    // 캡션
    const cy = photoTop + ph + 32 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▲ ' + cap, cw - 8 * s, 22 * s, 13 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, cs); ctx.fillStyle = 'rgba(30,24,16,0.95)'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('▲ ' + cap, M + 2 * s, cy);
    }
    // 3단 기사
    const colTop = cy + 24 * s, colGap = 20 * s, cols = 3;
    const colW = (cw - colGap * (cols - 1)) / cols, colBottom = H - 46 * s;
    const fs = 18.5 * s, lh = 25 * s;
    ctx.font = serifFont(400, fs);
    const maxLines = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const allLines = newsBodyLines(ctx, colW, maxLines * cols);
    ctx.fillStyle = 'rgba(30,24,16,0.92)'; ctx.textAlign = 'left';
    for (let c = 0; c < cols; c++) {
      const cx0 = M + c * (colW + colGap);
      if (c > 0) { ctx.fillStyle = 'rgba(30,24,16,0.3)'; ctx.fillRect(cx0 - colGap / 2, colTop, Math.max(1, 1 * s), colBottom - colTop); ctx.fillStyle = 'rgba(30,24,16,0.92)'; }
      ctx.font = serifFont(400, fs);
      for (let r = 0; r < maxLines; r++) {
        const ln = allLines[c * maxLines + r]; if (!ln) break;
        ctx.fillText(ln, cx0, colTop + (r + 1) * lh - 6 * s);
      }
    }
    ctx.save(); ctx.globalAlpha = 0.35;
    for (let i = 0; i < 10; i++) {
      const x0 = rnd() * W, y0 = rnd() * H, ang = rnd() * Math.PI, len = (160 + rnd() * 360) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,224,0.5)' : 'rgba(80,62,30,0.4)'; ctx.lineWidth = (1 + rnd() * 2) * s;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); ctx.stroke();
    }
    ctx.restore();
    drawFold(ctx, W, H, s, 0.9);
    drawPaperTexture(ctx, L, 11, 0.26, 0.08);
    drawEdgeAging(ctx, L, 1.0, '110,82,40');
    drawInkSpecks(ctx, L, 15, 36, 'rgba(232,220,186,0.6)');
  }

  /* ── 신문 스타일 ④ 90s 컬러 주말판: 컬러 사진 + 박스 기사 ── */
  function drawNewsWeekendPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 54 * s, cw = W - 2 * M;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fbfaf6'); bg.addColorStop(0.5, '#f5f2ea'); bg.addColorStop(1, '#ebe6d8');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, '#0f8f8a'); hg.addColorStop(0.55, '#16a39a'); hg.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 168 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(W * 0.62, 0); ctx.lineTo(W * 0.78, 0); ctx.lineTo(W * 0.68, 168 * s); ctx.lineTo(W * 0.52, 168 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7e4'; ctx.font = sansFont(800, 20 * s); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    drawTracked(ctx, pick('주말 추억 · 90s 컬러판', 'WEEKEND RETRO · 90s COLOR EDITION', '週末思い出 · 90s カラー版'), M, 30 * s, 3 * s, 'left');
    ctx.textAlign = 'right'; ctx.font = sansFont(700, 19 * s);
    ctx.fillText(pick('1995년 6월 10일 (토)', 'June 10, 1995 (Sat)', '平成7年6月10日 (土)'), W - M, 30 * s);
    const mast = (N.masthead || '').trim() || pick('주말 추억', 'WEEKEND', '週末思い出');
    const ms = fitOneLine(ctx, mast, cw - 30 * s, 96 * s, 42 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, ms); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8 * s; ctx.fillText(mast, W / 2, 136 * s);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    const head = (N.headline || '').trim() || pick('주말엔 이 사진 한 장', 'Weekend, Captured in Color', '週末はこの一枚');
    const hf = fitWrapped(ctx, head, cw - 20 * s, 2, 74 * s, 38 * s, (sz) => sansFont(900, sz));
    const hy = 168 * s + 58 * s + hf.size * 0.86;
    ctx.fillStyle = '#1b1d22'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    hf.lines.forEach((ln, i) => { ctx.font = sansFont(900, hf.size); ctx.fillText(ln, W / 2, hy + i * hf.size * 1.1); });
    const lastY = hy + (hf.lines.length - 1) * hf.size * 1.1;
    ctx.fillStyle = '#16a39a'; ctx.fillRect(W / 2 - 110 * s, lastY + 16 * s, 220 * s, 6 * s);
    const subY = lastY + 52 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 30 * s, 29 * s, 15 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, ss); ctx.fillStyle = '#0f8f8a'; ctx.fillText(sub, W / 2, subY);
    }
    const photoTop = subY + 26 * s, ph = 452 * s, pfw = cw - 14 * s, pfx = M + 7 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(40,34,20,0.3)'; ctx.shadowBlur = 18 * s; ctx.shadowOffsetY = 8 * s;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(pfx, photoTop, pfw, ph);
    ctx.restore();
    const wcfg = { photoPaper: [250, 248, 242], photoInk: [28, 30, 38], photoContrast: 1.1, photoBright: 0.0, halftoneCell: 3.6 };
    drawHalftonePhoto(ctx, pfx + 10 * s, photoTop + 10 * s, pfw - 20 * s, ph - 20 * s, src, wcfg, s, true);
    ctx.strokeStyle = '#16a39a'; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(pfx, photoTop, pfw, ph);
    ctx.save(); ctx.translate(pfx + 54 * s, photoTop + 54 * s); ctx.rotate(-0.18);
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(0, 0, 38 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff7e4'; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.fillStyle = '#fff7e4'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('주말', 'WEEKEND', '週末'), 0, 1 * s);
    ctx.restore();
    const cy = photoTop + ph + 34 * s;
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '● ' + cap, cw - 12 * s, 23 * s, 13 * s, (sz) => sansFont(700, sz));
      ctx.font = sansFont(700, cs); ctx.fillStyle = '#20242c'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('● ' + cap, M + 4 * s, cy);
    }
    const boxTop = cy + 24 * s, boxH = H - boxTop - 42 * s, gap = 16 * s, bw = (cw - gap) / 2;
    const tints = ['#e8f6f4', '#fff0e2'];
    const hdrs = ['#0f8f8a', '#ff8a3d'];
    const bt = [pick('주말 특집', 'WEEKEND FEATURE', '週末特集'), pick('컬러 화보', 'COLOR STORY', 'カラーグラビア')];
    for (let c = 0; c < 2; c++) {
      const bx = M + c * (bw + gap);
      ctx.fillStyle = tints[c]; ctx.fillRect(bx, boxTop, bw, boxH);
      ctx.strokeStyle = 'rgba(27,29,34,0.22)'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.strokeRect(bx, boxTop, bw, boxH);
      ctx.fillStyle = hdrs[c]; ctx.fillRect(bx, boxTop, 8 * s, boxH);
      ctx.fillStyle = '#1b1d22'; ctx.font = sansFont(800, 20 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(bt[c], bx + 22 * s, boxTop + 34 * s);
      ctx.fillStyle = hdrs[c]; ctx.fillRect(bx + 22 * s, boxTop + 44 * s, 58 * s, 3 * s);
      const fs = 18 * s, lh = 25.5 * s;
      ctx.font = sansFont(500, fs); ctx.fillStyle = '#2b2f38';
      const maxLines = Math.max(1, Math.floor((boxH - 64 * s) / lh));
      const lines = newsBodyLines(ctx, bw - 40 * s, maxLines);
      for (let r = 0; r < maxLines; r++) {
        if (!lines[r]) break;
        ctx.fillText(lines[r], bx + 22 * s, boxTop + 68 * s + r * lh);
      }
    }
    drawPaperTexture(ctx, L, 6, 0.06, 0.02);
    drawEdgeAging(ctx, L, 0.32, '100,80,50');
  }

  /* ── 신문 스타일 ⑤ 복고 타블로이드: 전면 사진 + 강한 테두리·바코드 ── */
  function drawNewsTabloidPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, N = state.news;
    const M = 44 * s, cw = W - 2 * M;
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, 'rgba(255,255,255,0.18)'); bg.addColorStop(0.5, 'rgba(255,225,74,0)'); bg.addColorStop(1, 'rgba(255,180,30,0.25)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#121212'; ctx.lineWidth = 10 * s; ctx.strokeRect(8 * s, 8 * s, W - 16 * s, H - 16 * s);
    ctx.fillStyle = '#121212'; ctx.fillRect(M, 40 * s, cw, 132 * s);
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(M, 40 * s, cw, 10 * s); ctx.fillRect(M, 162 * s, cw, 10 * s);
    const mast = (N.masthead || '').trim() || pick('특종 일보', 'THE SCOOP', '特ダネ日報');
    const ms = fitOneLine(ctx, mast, cw - 60 * s, 92 * s, 44 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, ms); ctx.fillStyle = '#ffe14a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mast, W / 2, 110 * s);
    ctx.fillStyle = '#ff2e2e'; ctx.fillRect(M, 182 * s, cw, 42 * s);
    ctx.fillStyle = '#ffffff'; ctx.font = sansFont(800, 21 * s); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('세상에 없던 충격 보도', 'THE STORY NOBODY EXPECTED', '誰も知らなかった衝撃取材'), M + 14 * s, 204 * s, 3 * s, 'left');
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffe14a'; ctx.font = sansFont(800, 20 * s);
    ctx.fillText(pick('제1면', 'PAGE 1', '第1面'), W - M - 12 * s, 204 * s);
    const head = (N.headline || '').trim() || pick('단독! 오늘의 주인공', 'EXCLUSIVE! The Star of Today', '独占！今日の主役');
    const hf = fitWrapped(ctx, head, cw, 2, 104 * s, 46 * s, (sz) => sansFont(900, sz));
    const hy = 244 * s + hf.size * 0.9;
    hf.lines.forEach((ln, i) => {
      ctx.font = sansFont(900, hf.size);
      ctx.lineWidth = 12 * s; ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.strokeText(ln, W / 2, hy + i * hf.size * 1.02);
      ctx.fillStyle = '#121212'; ctx.fillText(ln, W / 2, hy + i * hf.size * 1.02);
    });
    const subY = hy + (hf.lines.length - 1) * hf.size * 1.02 + 40 * s;
    const sub = (N.sub || '').trim();
    if (sub) {
      const ss = fitOneLine(ctx, sub, cw - 20 * s, 28 * s, 15 * s, (sz) => sansFont(800, sz));
      ctx.font = sansFont(800, ss); ctx.fillStyle = '#121212'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(sub, W / 2, subY);
    }
    const photoTop = subY + 20 * s, ph = 560 * s;
    ctx.fillStyle = '#121212'; ctx.fillRect(M - 8 * s, photoTop - 8 * s, cw + 16 * s, ph + 16 * s);
    const tcfg = { photoPaper: [248, 246, 240], photoInk: [20, 20, 22], photoContrast: 1.2, photoBright: 0.01, halftoneCell: 4.0 };
    drawHalftonePhoto(ctx, M, photoTop, cw, ph, src, tcfg, s, true);
    ctx.strokeStyle = '#ff2e2e'; ctx.lineWidth = 5 * s; ctx.strokeRect(M + 12 * s, photoTop + 12 * s, cw - 24 * s, ph - 24 * s);
    ctx.save(); ctx.translate(M + 108 * s, photoTop + 104 * s); ctx.rotate(-0.2);
    ctx.fillStyle = '#ff2e2e'; ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2, rr = i % 2 === 0 ? 88 * s : 62 * s;
      const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.fillStyle = '#ffe14a'; ctx.font = sansFont(900, 34 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('특종!', 'SCOOP!', '特ダネ！'), 0, 2 * s);
    ctx.restore();
    const capY = photoTop + ph + 12 * s;
    ctx.fillStyle = '#121212'; ctx.fillRect(M, capY, cw, 46 * s);
    const cap = (N.caption || '').trim();
    if (cap) {
      const cs = fitOneLine(ctx, '▶ ' + cap, cw - 28 * s, 24 * s, 13 * s, (sz) => sansFont(800, sz));
      ctx.font = sansFont(800, cs); ctx.fillStyle = '#ffe14a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('▶ ' + cap, M + 14 * s, capY + 24 * s);
    }
    const colTop = capY + 64 * s, colBottom = H - 40 * s;
    const colW = cw * 0.64, gap = 22 * s;
    const fs = 19 * s, lh = 26 * s;
    ctx.font = sansFont(600, fs);
    const maxLines = Math.max(1, Math.floor((colBottom - colTop) / lh));
    const lines = newsBodyLines(ctx, colW, maxLines);
    ctx.fillStyle = '#121212'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (let r = 0; r < maxLines; r++) {
      const ln = lines[r]; if (!ln) break;
      ctx.fillText(ln, M, colTop + (r + 1) * lh - 6 * s);
    }
    ctx.fillStyle = '#121212'; ctx.fillRect(M + colW + gap / 2, colTop, 3 * s, colBottom - colTop);
    const bcX = M + colW + gap + 6 * s, bcW = cw - colW - gap - 6 * s;
    drawBarcode(ctx, bcX, colBottom - 120 * s, bcW, 120 * s, s, '9 781995 121900');
    ctx.fillStyle = '#121212'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('단독 보도', 'EXCLUSIVE', '独占報道'), bcX + bcW / 2, colBottom - 148 * s);
    drawPaperTexture(ctx, L, 9, 0.08, 0.02);
  }

  /* ════════════════════════════ 브로마이드 ════════════════════════════ */
  const BROMIDE_STYLES = {
    teen: {
      label: '90s 하이틴', bg1: '#ffd447', bg2: '#ff9a3d', bg3: '#ff7a2f', ink: '#2a1608', accent: '#e2342b', cream: '#fff4d6',
      titleMain: '#fff4d6', titleStroke: '#2a1608', titleShadow: '#b3261c', subStyle: 'band', subBg: '#e2342b', subInk: '#fff4d6', tape: 'rgba(255,241,170,0.62)',
    },
    cinema: {
      label: '명화 극장', bg1: '#1b2c56', bg2: '#0c1428', bg3: '#14213f', ink: '#f4e3b2', accent: '#d8ae55', cream: '#f4e3b2',
      titleMain: '#f0d488', titleStroke: 'rgba(0,0,0,0)', titleShadow: 'rgba(0,0,0,0.55)', subStyle: 'gold', subBg: 'rgba(216,174,85,0.16)', subInk: '#ecd28f', tape: 'rgba(245,235,200,0.4)',
    },
    idol: {
      label: '80s 아이돌', bg1: '#fff6e8', bg2: '#ffe4d3', bg3: '#ffd8c0', ink: '#2b2a55', accent: '#ff6b4a', cream: '#ffffff', mint: '#6fd6c4',
      titleMain: '#2b2a55', titleStroke: '#ffffff', titleShadow: '#ff8a5c', subStyle: 'band', subBg: '#ff6b4a', subInk: '#ffffff', tape: 'rgba(255,236,180,0.62)',
    },
    concert: {
      label: '콘서트 기념', bg1: '#1a0b3b', bg2: '#3a0f5e', bg3: '#0b0620', ink: '#ffe9ff', accent: '#ff4fd8', cream: '#ffffff',
      titleMain: '#ffffff', titleStroke: 'rgba(0,0,0,0)', titleShadow: '#7a18c9', subStyle: 'band', subBg: '#ff4fd8', subInk: '#16061f', tape: 'rgba(120,240,255,0.45)',
    },
    mono: {
      label: '흑백 화보', bg1: '#f4f2ee', bg2: '#e2dfd9', bg3: '#cfcbc4', ink: '#141414', accent: '#141414', cream: '#ffffff',
      titleMain: '#141414', titleStroke: 'rgba(0,0,0,0)', titleShadow: 'rgba(0,0,0,0.18)', subStyle: 'gold', subBg: '#141414', subInk: '#f4f2ee', tape: 'rgba(255,255,255,0.55)',
    },
  };

  function drawTape(ctx, cx, cy, rot, color, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    const tw = 150 * s, th = 44 * s;
    const g = ctx.createLinearGradient(0, -th / 2, 0, th / 2);
    g.addColorStop(0, color); g.addColorStop(0.5, 'rgba(255,255,255,0.34)'); g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 4 * s; ctx.shadowOffsetY = 1 * s;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1 * s;
    ctx.strokeRect(-tw / 2 + 1, -th / 2 + 1, tw - 2, th - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-tw / 2, -1.5 * s, tw, 3 * s);
    ctx.restore();
  }

  function drawBromidePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const cfg = BROMIDE_STYLES[state.bromide.style] || BROMIDE_STYLES.teen;
    const B = state.bromide;
    const style = state.bromide.style;

    // 배경
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, cfg.bg1); bg.addColorStop(0.55, cfg.bg2); bg.addColorStop(1, cfg.bg3);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    if (style === 'teen') {
      // 태양 광선 버스트
      ctx.save();
      ctx.translate(W / 2, H * 0.34);
      for (let i = 0; i < 26; i++) {
        const a0 = (i / 26) * Math.PI * 2, a1 = a0 + Math.PI / 26;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * W * 1.2, Math.sin(a0) * H * 1.2);
        ctx.lineTo(Math.cos(a1) * W * 1.2, Math.sin(a1) * H * 1.2);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,246,214,0.2)' : 'rgba(226,52,43,0.08)';
        ctx.fill();
      }
      ctx.restore();
      // 하단 사선 스트라이프
      ctx.save();
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(226,52,43,0.22)' : 'rgba(255,244,214,0.2)';
        ctx.beginPath();
        const x = -H + i * 120 * s;
        ctx.moveTo(x, H); ctx.lineTo(x + 60 * s, H); ctx.lineTo(x + 60 * s + 180 * s, H - 180 * s); ctx.lineTo(x + 180 * s, H - 180 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (style === 'cinema') {
      // 스포트라이트
      const sp = ctx.createRadialGradient(W / 2, H * 0.34, 40 * s, W / 2, H * 0.4, W * 0.85);
      sp.addColorStop(0, 'rgba(255,226,160,0.22)'); sp.addColorStop(0.6, 'rgba(40,70,140,0.12)'); sp.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
      // 골드 이중 프레임
      ctx.strokeStyle = cfg.accent; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(28 * s, 28 * s, W - 56 * s, H - 56 * s);
      ctx.strokeStyle = rgba(cfg.accent, 0.55); ctx.lineWidth = Math.max(1, 1.2 * s); ctx.strokeRect(42 * s, 42 * s, W - 84 * s, H - 84 * s);
      // 모서리 다이아몬드
      [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(([x, y]) => drawStar(ctx, x, y, 13 * s, cfg.accent, 4));
    } else if (style === 'idol') {
      // 민트 폴카 도트
      ctx.save();
      const rnd = prng(771);
      for (let i = 0; i < 120; i++) {
        const x = rnd() * W, y = rnd() * H, r = (3 + rnd() * 7) * s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(111,214,196,0.45)' : 'rgba(255,107,74,0.22)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // 코너 사선 리본
      ctx.fillStyle = 'rgba(111,214,196,0.85)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(250 * s, 0); ctx.lineTo(0, 250 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,138,92,0.75)';
      ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W - 230 * s, H); ctx.lineTo(W, H - 230 * s); ctx.closePath(); ctx.fill();
    } else if (style === 'concert') {
      // 무대 스포트라이트 빔(마젠타·시안) + 별빛
      const sg = ctx.createRadialGradient(W / 2, H * 0.62, 30 * s, W / 2, H * 0.6, W * 0.9);
      sg.addColorStop(0, 'rgba(255,120,230,0.28)'); sg.addColorStop(0.55, 'rgba(90,50,180,0.14)'); sg.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const beams = [[0.22, -0.24, 'rgba(255,79,216,0.36)'], [0.76, 0.22, 'rgba(90,230,255,0.32)'], [0.48, -0.05, 'rgba(255,240,180,0.22)'], [0.9, 0.42, 'rgba(180,120,255,0.28)']];
      beams.forEach(([bx, dir, col]) => {
        const topX = bx * W, tg = ctx.createLinearGradient(topX, 0, W / 2, H);
        tg.addColorStop(0, col); tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg; ctx.beginPath();
        ctx.moveTo(topX - 26 * s, 0); ctx.lineTo(topX + 26 * s, 0); ctx.lineTo(W / 2 + dir * W + 250 * s, H); ctx.lineTo(W / 2 + dir * W - 250 * s, H);
        ctx.closePath(); ctx.fill();
      });
      ctx.restore();
      const rnd = prng(1996);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = rnd() * H, r = (1.5 + rnd() * 3.5) * s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : (i % 3 === 1 ? 'rgba(255,120,230,0.7)' : 'rgba(110,235,255,0.7)');
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      // 하단 무대 그리드
      ctx.strokeStyle = 'rgba(110,235,255,0.22)'; ctx.lineWidth = Math.max(1, 1.2 * s);
      for (let i = 0; i < 7; i++) ctx.beginPath(), ctx.moveTo(W / 2 + (i - 3) * 46 * s, H * 0.86), ctx.lineTo(W / 2 + (i - 3) * 190 * s, H), ctx.stroke();
      for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.moveTo(0, H * 0.86 + i * 22 * s), ctx.lineTo(W, H * 0.86 + i * 22 * s), ctx.stroke();
    } else {
      // 흑백 화보: 그레이지 종이 + 얇은 이중 프레임
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(0, 0, W, H * 0.4);
      ctx.strokeStyle = 'rgba(20,20,20,0.82)'; ctx.lineWidth = Math.max(1.5, 2.6 * s); ctx.strokeRect(30 * s, 30 * s, W - 60 * s, H - 60 * s);
      ctx.strokeStyle = 'rgba(20,20,20,0.35)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(42 * s, 42 * s, W - 84 * s, H - 84 * s);
    }
    drawPaperTexture(ctx, L, 5, 0.08, 0.03);

    // 상단 영문 서브타이틀
    const subText = ((B.sub || '').trim() || 'SPECIAL ISSUE').toUpperCase();
    if (cfg.subStyle === 'band') {
      ctx.save();
      ctx.font = sansFont(800, 26 * s);
      let tr = 4 * s;
      let wSub = 0;
      const chars = Array.from(subText);
      chars.forEach((c, i) => { wSub += ctx.measureText(c).width + (i < chars.length - 1 ? tr : 0); });
      const bw = Math.min(W - 200 * s, wSub + 90 * s), bh = 54 * s, bx = W / 2 - bw / 2, by = 92 * s;
      ctx.fillStyle = cfg.subBg; roundRect(ctx, bx, by, bw, bh, 10 * s); ctx.fill();
      ctx.fillStyle = cfg.subInk; ctx.textBaseline = 'middle';
      const sc = clamp((bw - 60 * s) / Math.max(1, wSub), 0.5, 1);
      ctx.font = sansFont(800, 26 * s * sc);
      const tr2 = tr * sc;
      let twt = 0; chars.forEach((c, i) => { twt += ctx.measureText(c).width + (i < chars.length - 1 ? tr2 : 0); });
      drawTracked(ctx, subText, W / 2 - twt / 2, by + bh / 2 + 1 * s, tr2, 'left');
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = cfg.subInk; ctx.textBaseline = 'middle';
      const fs = fitOneLine(ctx, subText, W - 380 * s, 32 * s, 18 * s, (sz) => serifFont(700, sz));
      ctx.font = serifFont(700, fs);
      let twt = 0; const chars = Array.from(subText); chars.forEach((c) => { twt += ctx.measureText(c).width + 5 * s; }); twt -= 5 * s;
      const wDrawn = drawTracked(ctx, subText, W / 2, 124 * s, 5 * s, 'center');
      ctx.fillStyle = rgba(cfg.accent, 0.7);
      ctx.fillRect(W / 2 - wDrawn / 2 - 120 * s, 123 * s, 84 * s, 1.6 * s);
      ctx.fillRect(W / 2 + wDrawn / 2 + 36 * s, 123 * s, 84 * s, 1.6 * s);
      drawStar(ctx, W / 2 - wDrawn / 2 - 28 * s, 123 * s, 9 * s, cfg.accent, 4);
      drawStar(ctx, W / 2 + wDrawn / 2 + 28 * s, 123 * s, 9 * s, cfg.accent, 4);
      ctx.restore();
    }

    // 사진 프린트 (약하게 기울인 흰 테두리)
    const rot = style === 'teen' ? -0.03 : style === 'idol' ? 0.026 : style === 'concert' ? -0.012 : 0;
    const cxP = W / 2, cyP = 640 * s;
    const ow = 860 * s, oh = 920 * s;
    ctx.save();
    ctx.translate(cxP, cyP); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 34 * s; ctx.shadowOffsetY = 16 * s;
    ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-ow / 2, -oh / 2, ow, oh);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const ipx = -ow / 2 + 24 * s, ipy = -oh / 2 + 24 * s, ipw = ow - 48 * s, iph = oh - 48 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(ipx, ipy, ipw, iph); ctx.clip();
    if (style === 'mono' && typeof ctx.filter === 'string') {
      ctx.filter = 'grayscale(1) contrast(1.14) brightness(1.02)';
      drawGradedPhoto(ctx, ipx, ipy, ipw, iph, src, 0.4);
      ctx.filter = 'none';
    } else {
      drawGradedPhoto(ctx, ipx, ipy, ipw, iph, src, 0.4);
    }
    if (style === 'concert') { ctx.fillStyle = 'rgba(255,90,220,0.10)'; ctx.fillRect(ipx, ipy, ipw, iph); ctx.fillStyle = 'rgba(80,220,255,0.08)'; ctx.fillRect(ipx, ipy, ipw, iph * 0.5); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.strokeRect(ipx, ipy, ipw, iph);
    ctx.restore();

    // 네 귀퉁이 스카치테이프
    const leftX = 108 * s, rightX = W - 108 * s, topY = 190 * s, botY = 1090 * s;
    drawTape(ctx, leftX, topY, -0.66, cfg.tape, s);
    drawTape(ctx, rightX, topY, 0.66, cfg.tape, s);
    drawTape(ctx, leftX, botY, 0.66, cfg.tape, s);
    drawTape(ctx, rightX, botY, -0.66, cfg.tape, s);

    // 스타일 장식
    if (style === 'teen') {
      drawStar(ctx, 120 * s, 1140 * s, 26 * s, '#fff4d6');
      drawStar(ctx, W - 118 * s, 1130 * s, 20 * s, '#2a1608');
      drawStar(ctx, 170 * s, 1090 * s, 12 * s, '#e2342b');
    } else if (style === 'idol') {
      drawStar(ctx, 118 * s, 1140 * s, 24 * s, cfg.mint, 4);
      drawStar(ctx, W - 128 * s, 1128 * s, 28 * s, cfg.accent, 4);
      drawStar(ctx, W - 200 * s, 1168 * s, 14 * s, '#ffd23f', 4);
    } else if (style === 'concert') {
      // 콘서트 기념 티켓 스텁 + 네온 별
      drawStar(ctx, 120 * s, 1136 * s, 26 * s, '#59e6ff', 4);
      drawStar(ctx, W - 122 * s, 1128 * s, 30 * s, '#ff4fd8', 4);
      drawStar(ctx, W - 204 * s, 1168 * s, 14 * s, '#fff2a8', 4);
      ctx.save(); ctx.translate(W - 150 * s, 120 * s); ctx.rotate(0.12);
      ctx.fillStyle = '#ff4fd8'; roundRect(ctx, -120 * s, -22 * s, 240 * s, 44 * s, 8 * s); ctx.fill();
      ctx.fillStyle = '#16061f'; ctx.font = sansFont(900, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ADMIT ONE · LIVE 1996', 0, 1 * s);
      ctx.restore();
    } else {
      drawStar(ctx, 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
      drawStar(ctx, W - 120 * s, 1130 * s, 16 * s, cfg.accent, 4);
      ctx.fillStyle = 'rgba(20,20,20,0.65)'; ctx.font = serifFont(700, 20 * s); ctx.textAlign = 'center';
      ctx.fillText('PORTRAIT · MONO EDITION', W / 2, 1200 * s);
    }

    // 하단 대제목
    const title = (B.title || '').trim() || pick('오늘의 주인공', 'STAR OF TODAY', '今日の主役');
    const tf = (sz) => (style === 'cinema' || style === 'mono') ? serifFont(800, sz) : sansFont(900, sz);
    const ts = fitOneLine(ctx, title, W - 150 * s, 156 * s, 56 * s, tf);
    ctx.font = tf(ts);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const titleY = 1284 * s;
    // 그림자
    ctx.fillStyle = cfg.titleShadow;
    ctx.fillText(title, W / 2 + 6 * s, titleY + 8 * s);
    if (style === 'teen' || style === 'idol') {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, 10 * s); ctx.strokeStyle = cfg.titleStroke;
      ctx.strokeText(title, W / 2, titleY);
    } else if (style === 'cinema') {
      ctx.shadowColor = 'rgba(216,174,85,0.55)'; ctx.shadowBlur = 14 * s;
    } else if (style === 'concert') {
      ctx.shadowColor = 'rgba(255,79,216,0.75)'; ctx.shadowBlur = 22 * s;
    }
    ctx.fillStyle = cfg.titleMain;
    ctx.fillText(title, W / 2, titleY);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 타이틀 아래 장식
    if (style === 'cinema') {
      ctx.fillStyle = rgba(cfg.accent, 0.75);
      ctx.fillRect(W / 2 - 260 * s, 1320 * s, 220 * s, 1.6 * s);
      ctx.fillRect(W / 2 + 40 * s, 1320 * s, 220 * s, 1.6 * s);
      drawStar(ctx, W / 2, 1320 * s, 12 * s, cfg.accent, 4);
    } else if (style === 'concert') {
      ctx.fillStyle = 'rgba(110,235,255,0.8)'; ctx.fillRect(W / 2 - 240 * s, 1322 * s, 480 * s, 2 * s);
    } else if (style === 'mono') {
      ctx.fillStyle = 'rgba(20,20,20,0.5)'; ctx.fillRect(W / 2 - 200 * s, 1322 * s, 400 * s, 1.6 * s);
    }
    ctx.fillStyle = rgba(style === 'cinema' ? '#f4e3b2' : style === 'idol' ? '#2b2a55' : style === 'mono' ? '#141414' : '#fff4d6', 0.85);
    ctx.font = sansFont(700, 22 * s);
    drawTracked(ctx, style === 'concert' ? '· LIVE TOUR 1996 · RETRO POSTER ·' : '· 1996 · RETRO POSTER ·', W / 2, 1368 * s, 4 * s, 'center');

    // 접힌 십자 자국 · 인쇄 질감
    drawFold(ctx, W, H, s, 0.36);
    drawPaperTexture(ctx, L, 8, 0.1, 0.025);
    drawEdgeAging(ctx, L, 0.4, '60,40,20');
  }

  /* ════════════════════════════ 잡지 표지 ════════════════════════════ */
  const MAG_STYLES = {
    fashion: {
      label: '패션 모던', bg: '#f7f5f0', ink: '#111114', sub: '#5c5c63', accent: '#e03a2f', rule: 'rgba(17,17,20,0.85)',
      mastFont: 'sans', titleCol: '#ffffff', scrim: 'rgba(0,0,0,', teasers: ['새로운 계절을 입다', '스타일의 모든 것'], teasersEn: ['Wear the New Season', 'All About Style'], teasersJa: ['新しい季節を着る', 'スタイルのすべて'], tagline: 'STYLE & CULTURE', photoRadius: 4, frame: 'line',
    },
    interview: {
      label: '인물 인터뷰', bg: '#f3e4c8', ink: '#3b2414', sub: '#7b5a3c', accent: '#c4621d', rule: 'rgba(59,36,20,0.8)',
      mastFont: 'serif', titleCol: '#fff7e8', scrim: 'rgba(40,20,5,', teasers: ['가장 따뜻한 겨울 이야기', '그 사람의 하루를 들여다보다'], teasersEn: ['The Warmest Winter Story', 'A Day in Their Life'], teasersJa: ['いちばん温かい冬の話', 'あの人の一日をのぞく'], tagline: 'PEOPLE & STORY', photoRadius: 26, frame: 'cream',
    },
    cinema: {
      label: '시네마 룩', bg: '#17171c', ink: '#e8c67a', sub: '#a9905a', accent: '#d9a441', rule: 'rgba(232,198,122,0.75)',
      mastFont: 'sans', titleCol: '#f6e7bc', scrim: 'rgba(8,8,12,', teasers: ['스크린 밖의 명장면', '이 달의 컬렉션'], teasersEn: ['Great Scenes Off Screen', 'This Month’s Collection'], teasersJa: ['スクリーンの外の名場面', '今月のコレクション'], tagline: 'CINEMA & BOOK', photoRadius: 6, frame: 'gold',
    },
    street: {
      label: '스트릿 매거진', bg: '#ffd93b', ink: '#101014', sub: '#3b3210', accent: '#ff3b30', rule: 'rgba(16,16,20,0.9)',
      mastFont: 'sans', titleCol: '#ffffff', scrim: 'rgba(16,16,20,', teasers: ['이번 달의 스트릿', '힙한 거리의 모든 것'], teasersEn: ['This Month on the Street', 'All About the Cool Blocks'], teasersJa: ['今月のストリート', 'かっこいい街のすべて'], tagline: 'STREET & YOUTH', photoRadius: 0, frame: 'thick',
    },
    travel: {
      label: '여행 에세이', bg: '#eaf4f6', ink: '#1f4d5c', sub: '#5f8791', accent: '#ff9d5c', rule: 'rgba(31,77,92,0.5)',
      mastFont: 'serif', titleCol: '#ffffff', scrim: 'rgba(20,58,66,', teasers: ['바람 따라 걸은 길', '기억에 남는 풍경'], teasersEn: ['A Path Taken by the Breeze', 'Scenery Worth Remembering'], teasersJa: ['風に誘われた道', '心に残る景色'], tagline: 'TRAVEL ESSAY', photoRadius: 22, frame: 'white',
    },
  };

  function drawBarcode(ctx, x, y, w, h, s, digits) {
    ctx.save();
    ctx.fillStyle = '#fbfaf6'; roundRect(ctx, x, y, w, h, 6 * s); ctx.fill();
    const rnd = prng(20261219);
    const barTop = y + 12 * s, barH = h - 44 * s;
    let bx = x + 16 * s;
    ctx.fillStyle = '#151517';
    while (bx < x + w - 16 * s) {
      const bw = (1 + Math.floor(rnd() * 3)) * 3.2 * s;
      if (bx + bw > x + w - 16 * s) break;
      ctx.fillRect(bx, barTop, bw, barH);
      bx += bw + (1 + Math.floor(rnd() * 2)) * 3.2 * s;
    }
    ctx.fillStyle = '#151517';
    ctx.font = sansFont(600, 19 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(digits, x + w / 2, y + h - 12 * s);
    ctx.restore();
  }

  function drawMagazinePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const cfg = MAG_STYLES[state.magazine.style] || MAG_STYLES.fashion;
    const G = state.magazine;
    const style = state.magazine.style || 'fashion';
    const M = 56 * s;
    ctx.fillStyle = cfg.bg; ctx.fillRect(0, 0, W, H);
    if (style === 'street') {
      // 거리 매거진: 대각선 블랙 스트라이프 + 하프톤 도트 장식
      ctx.save();
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(16,16,20,0.12)' : 'rgba(255,59,48,0.12)';
        ctx.beginPath();
        const x = -H + i * 170 * s;
        ctx.moveTo(x, 0); ctx.lineTo(x + 76 * s, 0); ctx.lineTo(x + 76 * s + 520 * s, 520 * s); ctx.lineTo(x + 520 * s, 520 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (style === 'travel') {
      // 여행 에세이: 부드러운 햇살 원 + 구름 + 점선 비행 경로
      const sun = ctx.createRadialGradient(W - 130 * s, 130 * s, 10 * s, W - 130 * s, 130 * s, 300 * s);
      sun.addColorStop(0, 'rgba(255,214,150,0.55)'); sun.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, 460 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      [[120, 880, 86, 30], [330, 930, 120, 34], [W - 150, 1010, 74, 26]].forEach(([cx, cy, rx, ry]) => { ctx.beginPath(); ctx.ellipse(cx * s, cy * s, rx * s, ry * s, 0, 0, Math.PI * 2); ctx.fill(); });
      ctx.save(); ctx.strokeStyle = 'rgba(31,77,92,0.42)'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.setLineDash([9 * s, 11 * s]);
      ctx.beginPath(); ctx.moveTo(70 * s, 1090 * s); ctx.quadraticCurveTo(W * 0.45, 930 * s, W - 90 * s, 1020 * s); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(W - 120 * s, 1020 * s); ctx.rotate(0.5);
      ctx.fillStyle = '#ff9d5c'; ctx.beginPath(); ctx.moveTo(0, -16 * s); ctx.lineTo(10 * s, 12 * s); ctx.lineTo(0, 6 * s); ctx.lineTo(-10 * s, 12 * s); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 상단 스트립
    ctx.fillStyle = cfg.sub; ctx.font = sansFont(700, 22 * s); ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left'; ctx.fillText('VOL.12 · 2026.12', M, 98 * s);
    ctx.textAlign = 'center'; ctx.fillText('SPECIAL EDITION', W / 2, 98 * s);
    ctx.textAlign = 'right'; ctx.fillText(pick('5,000원', '5,000 WON', '500円'), W - M, 98 * s);
    ctx.fillStyle = cfg.rule; ctx.fillRect(M, 116 * s, W - 2 * M, Math.max(1, 1.6 * s));

    // 마스트헤드
    const mast = (G.masthead || '').trim() || 'RETRO';
    const mastFontFn = (sz) => cfg.mastFont === 'serif' ? serifFont(800, sz) : sansFont(900, sz);
    const ms = fitOneLine(ctx, mast, W - 2 * M - 16 * s, 214 * s, 64 * s, mastFontFn);
    ctx.font = mastFontFn(ms);
    ctx.fillStyle = cfg.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const mastBase = 128 * s + ms * 0.88;
    ctx.shadowColor = rgba(cfg.ink, 0.16); ctx.shadowBlur = 1.2 * s;
    if (style === 'street') {
      // 스트릿: 오프셋 레드 섀도우 + 블랙 마스트헤드
      const wt0 = ctx.measureText(mast).width;
      const tr0 = Math.min(14 * s, Math.max(2 * s, (W - 2 * M - 16 * s - wt0) / Math.max(1, Array.from(mast).length)));
      ctx.save(); ctx.fillStyle = cfg.accent; ctx.shadowBlur = 0;
      drawTracked(ctx, mast, W / 2 + 9 * s, mastBase + 9 * s, tr0, 'center');
      ctx.restore();
      ctx.fillStyle = cfg.ink;
      drawTracked(ctx, mast, W / 2, mastBase, tr0, 'center');
    } else if (cfg.mastFont === 'sans') {
      const wt = ctx.measureText(mast).width;
      drawTracked(ctx, mast, W / 2, mastBase, Math.min(14 * s, Math.max(2 * s, (W - 2 * M - 16 * s - wt) / Math.max(1, Array.from(mast).length))), 'center');
    } else {
      ctx.fillText(mast, W / 2, mastBase);
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    const photoTop = Math.max(322 * s, mastBase + 14 * s);
    const photoBottom = 1170 * s;
    const px = M, pw = W - 2 * M, ph = photoBottom - photoTop;

    // 사진 프레임
    ctx.save();
    if (cfg.photoRadius > 0) { roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.clip(); }
    else { ctx.beginPath(); ctx.rect(px, photoTop, pw, ph); ctx.clip(); }
    drawGradedPhoto(ctx, px, photoTop, pw, ph, src, 0.36);
    // 하단 스크림
    const sg = ctx.createLinearGradient(0, photoBottom - 430 * s, 0, photoBottom);
    sg.addColorStop(0, cfg.scrim + '0)');
    sg.addColorStop(0.55, cfg.scrim + '0.52)');
    sg.addColorStop(1, cfg.scrim + '0.88)');
    ctx.fillStyle = sg; ctx.fillRect(px, photoBottom - 430 * s, pw, 430 * s);
    ctx.restore();

    if (cfg.frame === 'line') { ctx.strokeStyle = cfg.rule; ctx.lineWidth = Math.max(1, 2 * s); ctx.strokeRect(px, photoTop, pw, ph); }
    else if (cfg.frame === 'cream') { ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = Math.max(2, 10 * s); roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.stroke(); }
    else if (cfg.frame === 'gold') { ctx.strokeStyle = cfg.accent; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.strokeRect(px + 14 * s, photoTop + 14 * s, pw - 28 * s, ph - 28 * s); }
    else if (cfg.frame === 'thick') {
      ctx.strokeStyle = '#101014'; ctx.lineWidth = Math.max(4, 14 * s); ctx.strokeRect(px - 7 * s, photoTop - 7 * s, pw + 14 * s, ph + 14 * s);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(px + 8 * s, photoTop + 8 * s, pw - 16 * s, ph - 16 * s);
      // 코너 스티커
      ctx.save(); ctx.translate(px + pw - 62 * s, photoTop + 62 * s); ctx.rotate(0.16);
      ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(0, 0, 46 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffe13b'; ctx.lineWidth = 4 * s; ctx.stroke();
      ctx.fillStyle = '#ffe13b'; ctx.font = sansFont(900, 16 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('STREET', 0, 1 * s);
      ctx.restore();
    } else if (cfg.frame === 'white') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, 14 * s); roundRect(ctx, px, photoTop, pw, ph, cfg.photoRadius * s); ctx.stroke();
      ctx.save(); ctx.shadowColor = 'rgba(20,50,60,0.25)'; ctx.shadowBlur = 14 * s; ctx.shadowOffsetY = 5 * s;
      ctx.strokeStyle = 'rgba(31,77,92,0.16)'; ctx.lineWidth = Math.max(1, 1.5 * s); roundRect(ctx, px - 6 * s, photoTop - 6 * s, pw + 12 * s, ph + 12 * s, cfg.photoRadius * s); ctx.stroke();
      ctx.restore();
      // 모서리 마스킹 테이프
      const tape = (cx, cy, rot) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = 'rgba(255,157,92,0.72)'; ctx.fillRect(-56 * s, -15 * s, 112 * s, 30 * s); ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fillRect(-56 * s, -15 * s, 112 * s, 8 * s); ctx.restore(); };
      tape(px + 26 * s, photoTop + 26 * s, -0.66);
      tape(px + pw - 26 * s, photoTop + 26 * s, 0.66);
      // 우표 스탬프
      ctx.save(); ctx.translate(W - M - 46 * s, 286 * s); ctx.rotate(0.1);
      ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.fillRect(-54 * s, -38 * s, 108 * s, 76 * s);
      ctx.strokeStyle = '#ff9d5c'; ctx.lineWidth = 3 * s; ctx.strokeRect(-54 * s, -38 * s, 108 * s, 76 * s);
      ctx.fillStyle = '#1f4d5c'; ctx.font = serifFont(800, 17 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('POST', 0, -8 * s); ctx.font = serifFont(700, 14 * s); ctx.fillText('1996', 0, 14 * s);
      ctx.restore();
    }

    // 커버 카피 (사진 아래쪽)
    const cx0 = px + 46 * s, cwW = pw - 92 * s;
    let cy = photoBottom - 42 * s;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = sansFont(600, 25 * s); ctx.fillStyle = 'rgba(255,255,255,0.94)';
    const teasers = lang === 'en' ? (cfg.teasersEn || cfg.teasers) : lang === 'ja' ? (cfg.teasersJa || cfg.teasers) : cfg.teasers;
    for (let i = teasers.length - 1; i >= 0; i--) {
      ctx.fillText('· ' + teasers[i], cx0, cy);
      cy -= 34 * s;
    }
    const title = (G.title || '').trim() || pick('올해의 인물', 'PERSON OF THE YEAR', '今年の人');
    const tf = (sz) => cfg.mastFont === 'serif' ? serifFont(800, sz) : sansFont(900, sz);
    const fit = fitWrapped(ctx, title, cwW, 2, 84 * s, 36 * s, tf);
    const lh = fit.size * 1.08;
    let ty = cy - 22 * s;
    ctx.fillStyle = cfg.titleCol; ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 9 * s;
    for (let i = fit.lines.length - 1; i >= 0; i--) {
      ctx.font = tf(fit.size);
      ctx.fillText(fit.lines[i], cx0, ty);
      ty -= lh;
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    const topLineBase = ty + lh;
    const kickY = topLineBase - fit.size * 0.98;
    if (kickY > photoTop + 30 * s) {
      ctx.fillStyle = cfg.accent; ctx.fillRect(cx0, kickY - 22 * s, 8 * s, 26 * s);
      ctx.font = sansFont(800, 22 * s); ctx.fillStyle = '#ffffff';
      drawTracked(ctx, 'COVER STORY', cx0 + 18 * s, kickY, 3 * s, 'left');
    }

    // 하단 정보
    const by = 1240 * s;
    ctx.fillStyle = cfg.ink; ctx.font = cfg.mastFont === 'serif' ? serifFont(800, 28 * s) : sansFont(800, 27 * s); ctx.textAlign = 'left';
    ctx.fillText(pick('2026년 12월호', 'December 2026', '2026年12月号'), M + 4 * s, by);
    ctx.fillStyle = cfg.sub; ctx.font = style === 'travel' ? serifFont(700, 21 * s) : sansFont(700, 20 * s);
    drawTracked(ctx, cfg.tagline, M + 4 * s, by + 36 * s, 3 * s, 'left');
    ctx.fillStyle = cfg.accent; ctx.fillRect(M + 4 * s, by + 56 * s, 120 * s, 5 * s);
    if (style === 'travel') {
      ctx.fillStyle = cfg.sub; ctx.font = serifFont(700, 20 * s); ctx.textAlign = 'right';
      ctx.fillText(pick('바람이 머문 자리', 'Where the Breeze Rested', '風が泊まった場所'), W - M - 4 * s, by + 4 * s);
    }

    // 바코드
    drawBarcode(ctx, W - M - 280 * s, 1226 * s, 280 * s, 132 * s, s, '9 772026 121900');

    // 종이 질감 마감
    drawPaperTexture(ctx, L, 6, 0.08, 0.02);
    drawEdgeAging(ctx, L, 0.35, '80,64,40');
  }

  /* ════════════════════════════ 카세트 테이프 자켓 ════════════════════════════ */
  const CASSETTE_STYLES = {
    gayo: {
      label: '90s 가요', desk1: '#232630', desk2: '#111319', deskGlow: 'rgba(255,150,90,0.16)', caseTint: 'rgba(228,238,255,0.10)',
      paper: '#f7ecd4', paper2: '#f0dfbd', ink: '#1f2a5a', accent: '#f26b2a', line: 'rgba(31,42,90,0.22)', lineStrong: 'rgba(242,107,42,0.6)',
      badgeBg: '#1f2a5a', badgeInk: '#f7ecd4', sheen: 'rgba(255,255,255,0.18)', header: '#f26b2a',
    },
    drive: {
      label: '밤 드라이브', desk1: '#12162b', desk2: '#070a16', deskGlow: 'rgba(255,95,162,0.2)', caseTint: 'rgba(180,200,255,0.10)',
      paper: '#151b36', paper2: '#0f1429', ink: '#e9ecff', accent: '#ff5fa2', line: 'rgba(160,190,255,0.2)', lineStrong: 'rgba(255,95,162,0.6)',
      badgeBg: '#ff5fa2', badgeInk: '#12162b', sheen: 'rgba(255,180,230,0.16)', header: '#7de3ff',
    },
    indie: {
      label: '인디 테이프', desk1: '#2a2b24', desk2: '#141510', deskGlow: 'rgba(200,210,140,0.12)', caseTint: 'rgba(240,245,225,0.10)',
      paper: '#f4efdd', paper2: '#e9e2c9', ink: '#2f3424', accent: '#6f7d3c', line: 'rgba(111,125,60,0.3)', lineStrong: 'rgba(176,85,47,0.55)',
      badgeBg: '#6f7d3c', badgeInk: '#f4efdd', sheen: 'rgba(255,255,255,0.14)', header: '#b0552f',
    },
    citypop: {
      label: '네온 시티팝', desk1: '#1a0f3d', desk2: '#08051a', deskGlow: 'rgba(255,90,210,0.24)', caseTint: 'rgba(120,230,255,0.10)',
      paper: '#17123a', paper2: '#0e0a26', ink: '#fdf2ff', accent: '#ff5fd2', line: 'rgba(140,230,255,0.3)', lineStrong: 'rgba(255,95,210,0.72)',
      badgeBg: '#18d7c8', badgeInk: '#0b0620', sheen: 'rgba(140,230,255,0.2)', header: '#18d7c8',
    },
    ballad: {
      label: '크림 발라드', desk1: '#efe2cc', desk2: '#d8c3a3', deskGlow: 'rgba(255,240,210,0.4)', caseTint: 'rgba(255,250,235,0.24)',
      paper: '#fdf6e8', paper2: '#f4e7d0', ink: '#5a3b25', accent: '#c47a4a', line: 'rgba(120,80,50,0.26)', lineStrong: 'rgba(196,122,74,0.62)',
      badgeBg: '#c47a4a', badgeInk: '#fdf6e8', sheen: 'rgba(255,255,255,0.3)', header: '#b05f3c',
    },
  };

  function drawCassettePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const style = state.cassette.style || 'gayo';
    const cfg = CASSETTE_STYLES[style] || CASSETTE_STYLES.gayo;
    const C = state.cassette;

    // 1) 데스크 매트
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cfg.desk1); g.addColorStop(1, cfg.desk2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const mg = ctx.createRadialGradient(W * 0.5, H * 0.42, 40 * s, W * 0.5, H * 0.5, W * 0.85);
    mg.addColorStop(0, cfg.deskGlow); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
    if (style === 'citypop') {
      // 네온 시티팝: 스트라이프 석양 + 원근 그리드
      const sunG = ctx.createLinearGradient(0, 250 * s, 0, 860 * s);
      sunG.addColorStop(0, '#ffe66d'); sunG.addColorStop(0.5, '#ff7a59'); sunG.addColorStop(1, '#ff3fa4');
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 600 * s, 360 * s, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = sunG; ctx.fillRect(0, 200 * s, W, 800 * s);
      ctx.fillStyle = '#140a30';
      for (let i = 0; i < 7; i++) ctx.fillRect(W / 2 - 360 * s, 600 * s + i * 42 * s, 720 * s, (8 + i * 3) * s);
      ctx.restore();
      const gg = ctx.createLinearGradient(0, 980 * s, 0, H);
      gg.addColorStop(0, 'rgba(255,63,164,0.36)'); gg.addColorStop(1, 'rgba(24,215,200,0.12)');
      ctx.fillStyle = gg; ctx.fillRect(0, 990 * s, W, H - 990 * s);
      ctx.strokeStyle = 'rgba(120,240,255,0.45)'; ctx.lineWidth = Math.max(1, 1.6 * s);
      for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(W / 2, 1000 * s); ctx.lineTo(W / 2 + (i - 7) * 130 * s, H); ctx.stroke(); }
      for (let i = 0; i < 7; i++) { const y = 1000 * s + Math.pow(i / 6, 2) * (H - 1000 * s); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (style === 'ballad') {
      // 크림 발라드: 부드러운 보케 + 리본
      const rnd = prng(303);
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = rnd() * H, r = (14 + rnd() * 46) * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.32)' : 'rgba(255,214,170,0.28)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(196,122,74,0.35)'; ctx.fillRect(0, 44 * s, W, 10 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 54 * s, W, 5 * s);
    }
    drawPaperTexture(ctx, L, 4, 0.10, 0.03);

    // 2) 케이스
    const cx0 = 140 * s, cy0 = 96 * s, cw = 800 * s, ch = 1248 * s, cr = 38 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 48 * s; ctx.shadowOffsetY = 24 * s;
    ctx.fillStyle = 'rgba(10,12,18,0.72)';
    roundRect(ctx, cx0, cy0, cw, ch, cr); ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, cx0, cy0, cw, ch, cr); ctx.clip();
    const pg = ctx.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + ch);
    pg.addColorStop(0, 'rgba(210,225,255,0.16)'); pg.addColorStop(0.35, 'rgba(255,255,255,0.05)');
    pg.addColorStop(0.6, 'rgba(20,24,34,0.55)'); pg.addColorStop(1, 'rgba(200,215,245,0.12)');
    ctx.fillStyle = pg; ctx.fillRect(cx0, cy0, cw, ch);
    ctx.fillStyle = cfg.caseTint; ctx.fillRect(cx0, cy0, cw, ch);

    // 3) J-카드 종이
    const px0 = 186 * s, py0 = 140 * s, pw = 708 * s, ph = 1150 * s;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14 * s; ctx.shadowOffsetY = 4 * s;
    ctx.fillStyle = cfg.paper; ctx.fillRect(px0, py0, pw, ph); ctx.restore();
    const pgp = ctx.createLinearGradient(px0, py0, px0 + pw, py0 + ph);
    pgp.addColorStop(0, cfg.paper); pgp.addColorStop(1, cfg.paper2);
    ctx.fillStyle = pgp; ctx.fillRect(px0, py0, pw, ph);

    // 4) 앨범 자켓 사진
    const photoH = 690 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px0, py0, pw, photoH); ctx.clip();
    drawGradedPhoto(ctx, px0, py0, pw, photoH, src, 0.4);
    ctx.restore();
    ctx.strokeStyle = rgba(cfg.ink, 0.32); ctx.lineWidth = Math.max(1, 1.5 * s); ctx.strokeRect(px0, py0, pw, photoH);

    const pb = py0 + photoH;
    // 5) SPEC 배지
    const specs = ['STEREO', 'NORMAL BIAS', 'C-90', 'SIDE A'];
    ctx.textBaseline = 'middle';
    const by = pb + 22 * s, bh = 34 * s;
    let bs = 17 * s;
    ctx.font = sansFont(800, bs);
    let totalW = 0; const bws = specs.map((sp) => { const w = ctx.measureText(sp).width + 22 * s; totalW += w; return w; });
    totalW += 8 * s * (specs.length - 1);
    const maxBW = pw - 68 * s;
    const bk = totalW > maxBW ? maxBW / totalW : 1;
    let bx = px0 + 34 * s + (totalW * bk < maxBW ? (maxBW - totalW * bk) / 2 : 0);
    specs.forEach((sp, i) => {
      const w = bws[i] * bk;
      ctx.fillStyle = cfg.badgeBg; roundRect(ctx, bx, by, w, bh, 5 * s); ctx.fill();
      ctx.fillStyle = cfg.badgeInk; ctx.textAlign = 'center';
      ctx.font = sansFont(800, bs * bk);
      ctx.fillText(sp, bx + w / 2, by + bh / 2 + 1 * s);
      bx += w + 8 * s * bk;
    });

    // 6) 앨범 제목 · 아티스트
    const album = (C.title || '').trim() || pick('우리의 겨울', 'OUR WINTER', '私たちの冬');
    const artist = (C.artist || '').trim() || pick('오늘의 주인공', 'Star of Today', '今日の主役');
    const albumFont = (sz) => style === 'ballad' ? serifFont(800, sz) : sansFont(900, sz);
    const ts = fitOneLine(ctx, album, pw - 76 * s, 64 * s, 30 * s, albumFont);
    ctx.font = albumFont(ts); ctx.fillStyle = cfg.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(album, px0 + 34 * s, pb + 120 * s);
    const as = fitOneLine(ctx, artist, pw - 76 * s, 28 * s, 16 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, as); ctx.fillStyle = cfg.accent;
    ctx.fillText(artist, px0 + 36 * s, pb + 166 * s);

    // 7) 줄노트 트랙리스트
    const lineX = px0 + 34 * s, lineW = pw - 68 * s;
    const rows = [
      { t: 'SIDE A — TRACK LIST', head: true },
      { t: '01. ' + album },
      { t: pick('02. 그날의 기억', '02. That Day’s Memory', '02. あの日の記憶') },
      { t: pick('03. 겨울 산책', '03. Winter Walk', '03. 冬の散歩') },
      { t: pick('04. 안녕, 옛 친구', '04. Hello, Old Friend', '04. こんにちは、昔の友達') },
    ];
    ctx.lineWidth = Math.max(1, 1.2 * s);
    rows.forEach((row, i) => {
      const lineY = pb + 208 * s + i * 44 * s;
      ctx.strokeStyle = cfg.line;
      ctx.beginPath(); ctx.moveTo(lineX, lineY); ctx.lineTo(lineX + lineW, lineY); ctx.stroke();
      if (row.head) { ctx.font = sansFont(800, 22 * s); ctx.fillStyle = cfg.accent; drawTracked(ctx, row.t, px0 + 42 * s, lineY - 10 * s, 2 * s, 'left'); }
      else {
        const rfs = fitOneLine(ctx, row.t, lineW - 16 * s, 27 * s, 15 * s, (sz) => sansFont(600, sz));
        ctx.font = sansFont(600, rfs); ctx.fillStyle = rgba(cfg.ink, 0.92);
        ctx.fillText(row.t, px0 + 42 * s, lineY - 10 * s);
      }
    });
    ctx.strokeStyle = cfg.lineStrong; ctx.beginPath();
    ctx.moveTo(px0 + 26 * s, pb + 184 * s); ctx.lineTo(px0 + 26 * s, pb + 420 * s); ctx.stroke();

    // 8) 플라스틱 디테일 (힌지 홈 · 측면 리브 · 대각선 아크릴 반사)
    // 왼쪽 힌지 홈
    for (let i = 0; i < 3; i++) {
      const hx = cx0 + 8 * s, hy = cy0 + 230 * s + i * 96 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.34)'; roundRect(ctx, hx, hy, 18 * s, 66 * s, 9 * s); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, hx + 3 * s, hy + 3 * s, 4 * s, 60 * s, 2 * s); ctx.fill();
    }
    // 상단 래치 홈
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; roundRect(ctx, W / 2 - 46 * s, cy0 + 8 * s, 92 * s, 16 * s, 8 * s); ctx.fill();
    // 오른쪽 리브
    for (let i = 0; i < 12; i++) {
      const ry = cy0 + 150 * s + i * 86 * s;
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(cx0 + cw - 26 * s, ry, 16 * s, 4 * s);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(cx0 + cw - 26 * s, ry + 4 * s, 16 * s, 2 * s);
    }
    // 하단 리브
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(cx0 + 130 * s + i * 90 * s, cy0 + ch - 34 * s, 60 * s, 4 * s);
    }
    // 대각선 아크릴 반사광
    ctx.save();
    const sheen = (x, w, a) => {
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.moveTo(x, cy0); ctx.lineTo(x + w, cy0); ctx.lineTo(x + w - 420 * s, cy0 + ch); ctx.lineTo(x - 420 * s, cy0 + ch);
      ctx.closePath(); ctx.fill();
    };
    sheen(cx0 + 420 * s, 120 * s, 0.085);
    sheen(cx0 + 560 * s, 46 * s, 0.10);
    sheen(cx0 - 160 * s, 80 * s, 0.05);
    ctx.restore();
    // 테두리 하이라이트
    ctx.strokeStyle = style === 'citypop' ? 'rgba(120,240,255,0.62)' : style === 'ballad' ? 'rgba(196,122,74,0.5)' : 'rgba(255,255,255,0.24)';
    ctx.lineWidth = Math.max(1, style === 'citypop' ? 3 * s : 2 * s);
    if (style === 'citypop') { ctx.shadowColor = 'rgba(255,95,210,0.8)'; ctx.shadowBlur = 18 * s; }
    roundRect(ctx, cx0 + 1 * s, cy0 + 1 * s, cw - 2 * s, ch - 2 * s, cr); ctx.stroke();
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 3 * s);
    roundRect(ctx, cx0 + 5 * s, cy0 + 5 * s, cw - 10 * s, ch - 10 * s, cr - 4 * s); ctx.stroke();
    ctx.restore();

    if (style === 'citypop') {
      // 네온 글로우 프레임 + 반짝이 별
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const ng = ctx.createLinearGradient(0, 0, W, H);
      ng.addColorStop(0, 'rgba(24,215,200,0.16)'); ng.addColorStop(0.5, 'rgba(255,95,210,0.08)'); ng.addColorStop(1, 'rgba(24,215,200,0.14)');
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      drawStar(ctx, 70 * s, 70 * s, 22 * s, '#5ff6ff', 4);
      drawStar(ctx, W - 66 * s, 92 * s, 16 * s, '#ff5fd2', 4);
      drawStar(ctx, 74 * s, H - 74 * s, 14 * s, '#ffe66d', 4);
      drawStar(ctx, W - 72 * s, H - 96 * s, 20 * s, '#5ff6ff', 4);
    } else if (style === 'ballad') {
      // 크림 발라드: 따뜻한 비네트 + 리본 하트 스탬프
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8);
      vg.addColorStop(0, 'rgba(255,250,240,0)'); vg.addColorStop(1, 'rgba(160,110,70,0.26)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W - 84 * s, H - 84 * s);
      ctx.fillStyle = 'rgba(196,122,74,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 40 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fdf6e8'; ctx.font = serifFont(800, 34 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♥', 0, 2 * s);
      ctx.restore();
    }
    drawPaperTexture(ctx, L, 7, 0.06, 0.02);
    drawEdgeAging(ctx, L, 0.45, style === 'ballad' ? '120,90,60' : '0,0,0');
  }

  /* ════════════════════════════ 극장 포스터 (70·80년대 전단지) ════════════════════════════ */
  function drawCinemaPosterPage(ctx, L, src) {
    const st = state.cinema.style || 'classic';
    if (st === 'romance') return drawCinemaRomancePage(ctx, L, src);
    if (st === 'noir') return drawCinemaNoirPage(ctx, L, src);
    if (st === 'action') return drawCinemaActionPage(ctx, L, src);
    if (st === 'indie') return drawCinemaIndiePage(ctx, L, src);
    const W = L.W, H = L.H, s = L.scale;
    const C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f0e2bc'); bg.addColorStop(0.5, '#e9d7ab'); bg.addColorStop(1, '#dfc994');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStains(ctx, L, 45, 5, 0.10);
    drawPaperTexture(ctx, L, 2, 0.20, 0.06);

    ctx.strokeStyle = '#b3271b'; ctx.lineWidth = Math.max(2, 5 * s); ctx.strokeRect(34 * s, 34 * s, W - 68 * s, H - 68 * s);
    ctx.strokeStyle = 'rgba(179,39,27,0.65)'; ctx.lineWidth = Math.max(1, 2 * s); ctx.strokeRect(46 * s, 46 * s, W - 92 * s, H - 92 * s);

    // 상단 타이틀 배너
    ctx.fillStyle = '#c3201a'; ctx.fillRect(62 * s, 86 * s, W - 124 * s, 190 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(62 * s, 86 * s, W - 124 * s, 10 * s); ctx.fillRect(62 * s, 266 * s, W - 124 * s, 10 * s);
    drawStar(ctx, 112 * s, 184 * s, 30 * s, '#ffd23f');
    drawStar(ctx, W - 112 * s, 184 * s, 30 * s, '#ffd23f');
    const title = (C.title || '').trim() || pick('겨울의 기적', 'WINTER MIRACLE', '冬の奇跡');
    const ts = fitOneLine(ctx, title, W - 280 * s, 96 * s, 40 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, 8 * s); ctx.strokeStyle = '#1c130c';
    ctx.fillStyle = '#1c130c'; ctx.fillText(title, W / 2 + 5 * s, 184 * s + 5 * s);
    ctx.strokeText(title, W / 2, 184 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(title, W / 2, 184 * s);

    // 사진 (간판 그림 느낌)
    const px = 90 * s, py = 306 * s, pw = 900 * s, ph = 556 * s;
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(px - 12 * s, py - 12 * s, pw + 24 * s, ph + 24 * s);
    ctx.fillStyle = '#1c130c'; ctx.fillRect(px - 5 * s, py - 5 * s, pw + 10 * s, ph + 10 * s);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    ctx.fillStyle = 'rgba(255,120,40,0.10)'; ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = 'rgba(255,210,63,0.08)'; ctx.fillRect(px, py, pw, ph * 0.45);
    ctx.restore();

    // 빨간 별 도장 (대개봉!)
    ctx.save();
    ctx.translate(px + pw - 98 * s, py + 98 * s); ctx.rotate(-0.2);
    ctx.fillStyle = 'rgba(196,32,26,0.9)'; ctx.beginPath(); ctx.arc(0, 0, 74 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe9c8'; ctx.lineWidth = Math.max(1.5, 4 * s); ctx.beginPath(); ctx.arc(0, 0, 64 * s, 0, Math.PI * 2); ctx.stroke();
    drawStar(ctx, 0, -34 * s, 14 * s, '#ffe9c8');
    const stampTxt = pick('대개봉!', 'NOW ON!', '大公開！');
    const stSize = fitOneLine(ctx, stampTxt, 104 * s, 30 * s, 16 * s, (sz) => serifFont(800, sz));
    ctx.fillStyle = '#ffe9c8'; ctx.font = serifFont(800, stSize); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stampTxt, 0, 16 * s);
    ctx.restore();

    // 작은 배지 2종
    const badge = (txt, x, y, rot, bgc, inkc, bc) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.font = serifFont(800, 26 * s);
      const tw = ctx.measureText(txt).width + 38 * s, bh = 44 * s;
      ctx.fillStyle = bgc; ctx.fillRect(-tw / 2, -bh / 2, tw, bh);
      ctx.strokeStyle = bc; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(-tw / 2, -bh / 2, tw, bh);
      ctx.fillStyle = inkc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 1 * s);
      ctx.restore();
    };
    badge(pick('절찬 상영중!', 'NOW SHOWING!', '絶賛公開中！'), px + 128 * s, py + 42 * s, -0.05, '#ffd23f', '#1c130c', '#1c130c');
    badge(pick('총천연색!', 'IN FULL COLOR!', '総天然色！'), px + pw - 130 * s, py + ph - 42 * s, 0.05, '#c3201a', '#ffe9c8', '#ffe9c8');

    // 주연 / 감독
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 240 * s, 44 * s, 20 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, cs); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#1c130c';
    ctx.fillText(cast, W / 2, 928 * s);
    ctx.fillStyle = 'rgba(255,210,63,0.85)'; ctx.fillRect(W / 2 - 260 * s, 938 * s, 520 * s, 6 * s);

    // 한 줄 카피
    const copy = (C.copy || '').trim() || pick('웃음과 감동의 초대작!', 'A heartwarming holiday hit!', '笑いと感動の話題作！');
    const cps = fitOneLine(ctx, copy, W - 200 * s, 56 * s, 26 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, cps); ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(2, 5 * s); ctx.strokeStyle = '#fff3d0'; ctx.lineJoin = 'round';
    ctx.strokeText(copy, W / 2, 1010 * s);
    ctx.fillStyle = '#c3201a'; ctx.fillText(copy, W / 2, 1010 * s);

    // 별 줄
    drawStar(ctx, W / 2 - 70 * s, 1050 * s, 13 * s, '#c3201a');
    drawStar(ctx, W / 2, 1050 * s, 16 * s, '#c3201a');
    drawStar(ctx, W / 2 + 70 * s, 1050 * s, 13 * s, '#c3201a');

    // 하단 극장 안내 띠
    ctx.fillStyle = '#1c130c'; ctx.fillRect(64 * s, 1074 * s, W - 128 * s, 66 * s);
    const info = pick('조조·학생할인 · 단체관람 환영 · 매일 3회 상영', 'Matinee & student discount · Groups welcome · 3 shows daily', 'モーニング・学生割引 · 団体歓迎 · 毎日3回上映');
    const isz = fitOneLine(ctx, info, W - 200 * s, 27 * s, 14 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, isz); ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(info, W / 2, 1108 * s);

    // 고전 크레딧 블록
    ctx.textBaseline = 'alphabetic';
    const credits = lang === 'en' ? [
      'Produced by Retro Films Co.    Presented by Old Town Cinema',
      'Screenplay · Kim Chuu-ok    Directed by Park Myeong-jang',
      'Theme Song · Neighborhood Choir    Art · Hand-painted Signs',
      'Inquiries · Theater Box Office',
    ] : lang === 'ja' ? [
      '製作 · 思い出フィルム(株)    配給 · 昔の映画館',
      '脚本 · キム・チュオク    監督 · パク・ミョンジャン',
      '主題歌 · 町内合唱団    美術 · 手描き看板',
      'お問い合わせ · 映画館チケット売場',
    ] : [
      '제작 · 추억필름 ㈜    제공 · 옛날극장',
      '각본 · 김추억    감독 · 박명장',
      '주제가 · 동네 합창단    미술 · 손그림 간판',
      '문의 · 극장 매표소',
    ];
    ctx.fillStyle = rgba('#1c130c', 0.84);
    credits.forEach((ln, i) => {
      const fs = fitOneLine(ctx, ln, W - 220 * s, 23 * s, 13 * s, (sz) => serifFont(600, sz));
      ctx.font = serifFont(600, fs); ctx.textAlign = 'center';
      ctx.fillText(ln, W / 2, 1190 * s + i * 38 * s);
    });
    ctx.fillStyle = rgba('#1c130c', 0.5); ctx.font = sansFont(600, 15 * s); ctx.textAlign = 'center';
    ctx.fillText(pick('※ 실제 인물·사건·극장과 관계없는 추억 전단지입니다', '※ A nostalgic flyer, unrelated to any real person, event, or theater.', '※ 実在の人物・事件・映画館とは関係のない思い出チラシです'), W / 2, 1366 * s);

    // 마감: 접힘 · 얼룩 · 잉크 번짐
    drawStains(ctx, L, 91, 3, 0.06);
    drawFold(ctx, W, H, s, 0.35);
    drawEdgeAging(ctx, L, 0.8, '120,85,40');
    drawInkSpecks(ctx, L, 12, 34, 'rgba(240,226,188,0.6)');
  }

  /* ── 극장 포스터 스타일 ② 청춘 멜로: 파스텔 핑크 + 아치 사진 + 꽃잎 ── */
  function drawCinemaRomancePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fff0f4'); bg.addColorStop(0.45, '#ffdbe6'); bg.addColorStop(1, '#f6b9cf');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.3, H * 0.18, 20 * s, W * 0.3, H * 0.18, 520 * s);
    glow.addColorStop(0, 'rgba(255,255,255,0.85)'); glow.addColorStop(0.5, 'rgba(255,226,236,0.35)'); glow.addColorStop(1, 'rgba(255,226,236,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    const rnd = prng(520);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, y = rnd() * H, r = (6 + rnd() * 15) * s, rot = rnd() * 3;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.65)' : (i % 3 === 1 ? 'rgba(255,150,180,0.35)' : 'rgba(255,200,215,0.5)');
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const title = (C.title || '').trim() || pick('청춘의 계절', 'YOUTH IN BLOOM', '青春の季節');
    const ts = fitOneLine(ctx, title, W - 160 * s, 104 * s, 44 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#a8326b';
    ctx.fillText(title, W / 2, 150 * s);
    ctx.fillStyle = 'rgba(168,50,107,0.5)'; ctx.fillRect(W / 2 - 140 * s, 174 * s, 280 * s, 2.4 * s);
    const px = 110 * s, py = 214 * s, pw = W - 220 * s, ph = 640 * s;
    ctx.save(); ctx.shadowColor = 'rgba(150,60,90,0.35)'; ctx.shadowBlur = 26 * s; ctx.shadowOffsetY = 12 * s;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px - 14 * s, py - 14 * s, pw + 28 * s, ph + 28 * s);
    ctx.restore();
    ctx.save(); ctx.beginPath(); roundRect(ctx, px, py, pw, ph, 70 * s); ctx.clip();
    drawGradedPhoto(ctx, px, py, pw, ph, src, 0.38);
    ctx.fillStyle = 'rgba(255,170,200,0.12)'; ctx.fillRect(px, py, pw, ph);
    ctx.restore();
    ctx.strokeStyle = 'rgba(168,50,107,0.35)'; ctx.lineWidth = Math.max(1, 1.6 * s); roundRect(ctx, px, py, pw, ph, 70 * s); ctx.stroke();
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 240 * s, 36 * s, 18 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cs); ctx.fillStyle = '#7c2a52'; ctx.fillText(cast, W / 2, 934 * s);
    const copy = (C.copy || '').trim() || pick('그 해 여름의 첫사랑 이야기', 'A first love to remember', 'あの夏の初恋ものがたり');
    const cps = fitOneLine(ctx, copy, W - 160 * s, 52 * s, 22 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cps); ctx.fillStyle = '#c7437c'; ctx.fillText(copy, W / 2, 1004 * s);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i === 0 ? '#e2568e' : 'rgba(226,86,142,0.6)'; ctx.font = serifFont(800, (i === 0 ? 30 : 20) * s);
      ctx.fillText('♥', W / 2 + i * 46 * s, 1070 * s);
    }
    ctx.fillStyle = 'rgba(124,42,82,0.82)'; ctx.font = serifFont(700, 22 * s);
    ctx.fillText(pick('오는 겨울, 당신의 첫사랑이 찾아옵니다', 'This winter, your first love returns', 'この冬、あなたの初恋が帰ってくる'), W / 2, 1180 * s);
    ctx.font = serifFont(600, 19 * s); ctx.fillStyle = 'rgba(124,42,82,0.66)';
    ctx.fillText(pick('전국 극장 대개봉 · 12월 24일', 'In theaters everywhere · Dec 24', '全国ロードショー · 12月24日'), W / 2, 1222 * s);
    drawPaperTexture(ctx, L, 5, 0.07, 0.02);
    drawEdgeAging(ctx, L, 0.3, '150,90,110');
  }

  /* ── 극장 포스터 스타일 ③ 누아르 스릴러: 흑백 대비 + 블라인드 그림자 + 레드 포인트 ── */
  function drawCinemaNoirPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    ctx.fillStyle = '#0b0b0e'; ctx.fillRect(0, 0, W, H);
    const beam = ctx.createLinearGradient(0, 0, W, H * 0.8);
    beam.addColorStop(0, 'rgba(120,140,180,0.28)'); beam.addColorStop(0.4, 'rgba(120,140,180,0.05)'); beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.5, 0); ctx.lineTo(W, H * 0.7); ctx.lineTo(W * 0.36, H); ctx.lineTo(0, H * 0.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,240,245,0.8)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(40 * s, 40 * s, W - 80 * s, H - 80 * s);
    ctx.strokeStyle = 'rgba(240,240,245,0.22)'; ctx.lineWidth = Math.max(1, 1 * s); ctx.strokeRect(52 * s, 52 * s, W - 104 * s, H - 104 * s);
    ctx.fillStyle = '#e23b2e'; ctx.fillRect(82 * s, 84 * s, 160 * s, 36 * s);
    ctx.fillStyle = '#ffffff'; ctx.font = sansFont(900, 19 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('느와르', 'NOIR', 'ノワール'), 162 * s, 103 * s, 4 * s, 'center');
    const title = (C.title || '').trim() || pick('그림자 도시', 'SHADOW CITY', '影の街');
    const ts = fitOneLine(ctx, title, W - 190 * s, 118 * s, 44 * s, (sz) => sansFont(900, sz));
    ctx.save(); ctx.translate(W / 2, 214 * s); ctx.scale(0.86, 1.06);
    ctx.font = sansFont(900, ts); ctx.fillStyle = '#f4f4f8'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#e23b2e'; ctx.fillRect(140 * s, 242 * s, W - 280 * s, 5 * s);
    const px = 86 * s, py = 292 * s, pw = W - 172 * s, ph = 580 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    if (typeof ctx.filter === 'string') { ctx.filter = 'grayscale(1) contrast(1.4) brightness(0.86)'; drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4); ctx.filter = 'none'; }
    else drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.moveTo(px, py + (i * 96 + 10) * s); ctx.lineTo(px + pw, py + (i * 96 - 30) * s); ctx.lineTo(px + pw, py + (i * 96 - 6) * s); ctx.lineTo(px, py + (i * 96 + 34) * s); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = '#f4f4f8'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.strokeRect(px, py, pw, ph);
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 220 * s, 40 * s, 18 * s, (sz) => sansFont(800, sz));
    ctx.font = sansFont(800, cs); ctx.fillStyle = '#e8e8ee'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(cast, W / 2, 934 * s);
    const copy = (C.copy || '').trim() || pick('어둠 속에 숨은 진실', 'Some truths stay in the dark', '闇に隠された真実');
    const cps = fitOneLine(ctx, copy, W - 180 * s, 50 * s, 22 * s, (sz) => serifFont(700, sz));
    ctx.font = serifFont(700, cps); ctx.fillStyle = '#e23b2e'; ctx.fillText(copy, W / 2, 1012 * s);
    ctx.fillStyle = 'rgba(232,232,238,0.7)'; ctx.font = sansFont(700, 20 * s);
    drawTracked(ctx, pick('어둠이 걷히기 전, 진실을 마주하라', 'Face the truth before the dark lifts', '闇が晴れる前に、真実と向き合え'), W / 2, 1128 * s, 3 * s, 'center');
    ctx.fillStyle = 'rgba(232,232,238,0.45)'; ctx.font = sansFont(600, 18 * s);
    ctx.fillText(pick('전국 극장 대개봉 · 12월 19일', 'In theaters everywhere · Dec 19', '全国ロードショー · 12月19日'), W / 2, 1200 * s);
    ctx.fillStyle = 'rgba(226,59,46,0.8)'; ctx.font = sansFont(700, 20 * s); ctx.textAlign = 'right';
    ctx.fillText('00:19:96', W - 80 * s, H - 76 * s);
    drawPaperTexture(ctx, L, 8, 0.12, 0.03);
    drawEdgeAging(ctx, L, 0.6, '0,0,0');
  }

  /* ── 극장 포스터 스타일 ④ 액션 블록버스터: 폭발 방사선 + 사선 컷 사진 + 블록 타이틀 ── */
  function drawCinemaActionPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a1224'); bg.addColorStop(0.55, '#131c36'); bg.addColorStop(1, '#070a14');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, 560 * s);
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = a0 + Math.PI / 24;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,122,47,0.2)' : 'rgba(255,210,63,0.1)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * W * 1.2, Math.sin(a0) * W * 1.2); ctx.lineTo(Math.cos(a1) * W * 1.2, Math.sin(a1) * W * 1.2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#ff7a2f'; ctx.fillRect(0, 0, W, 14 * s); ctx.fillRect(0, H - 14 * s, W, 14 * s);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 === 0 ? '#ffd23f' : '#111'; ctx.beginPath(); const x = i * 76 * s; ctx.moveTo(x, 0); ctx.lineTo(x + 38 * s, 0); ctx.lineTo(x + 8 * s, 14 * s); ctx.lineTo(x - 30 * s, 14 * s); ctx.closePath(); ctx.fill(); }
    const title = (C.title || '').trim() || pick('최후의 작전', 'FINAL STRIKE', '最後の作戦');
    const ts = fitOneLine(ctx, title, W - 130 * s, 128 * s, 46 * s, (sz) => sansFont(900, sz));
    ctx.save(); ctx.translate(W / 2, 178 * s); ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.font = sansFont(900, ts); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#e5222c'; ctx.fillText(title, 6 * s, 7 * s);
    ctx.lineWidth = 8 * s; ctx.strokeStyle = '#ffd23f'; ctx.lineJoin = 'round'; ctx.strokeText(title, 0, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillText(title, 0, 0);
    ctx.restore();
    const py = 250 * s, ph = 610 * s;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(84 * s, py); ctx.lineTo(W - 60 * s, py - 26 * s); ctx.lineTo(W - 96 * s, py + ph); ctx.lineTo(48 * s, py + ph + 26 * s); ctx.closePath(); ctx.clip();
    drawGradedPhoto(ctx, 40 * s, py - 30 * s, W - 80 * s, ph + 60 * s, src, 0.4);
    ctx.fillStyle = 'rgba(255,122,47,0.14)'; ctx.fillRect(0, py, W, ph + 60 * s);
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(84 * s, py); ctx.lineTo(W - 60 * s, py - 26 * s); ctx.lineTo(W - 96 * s, py + ph); ctx.lineTo(48 * s, py + ph + 26 * s); ctx.closePath();
    ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = Math.max(2, 7 * s); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(W - 150 * s, py + 70 * s); ctx.rotate(0.14);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const ang = (i / 24) * Math.PI * 2, rr = i % 2 === 0 ? 86 * s : 58 * s; const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = sansFont(900, 25 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pick('대폭발!', 'BOOM!', '大爆破！'), 0, 2 * s);
    ctx.restore();
    const badge = (txt, x, y, rot, bgc, inkc) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = sansFont(900, 25 * s); const tw = ctx.measureText(txt).width + 44 * s; ctx.fillStyle = bgc; ctx.fillRect(-tw / 2, -25 * s, tw, 50 * s); ctx.fillStyle = inkc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 1 * s); ctx.restore(); };
    badge(pick('액션 블록버스터', 'ACTION BLOCKBUSTER', 'アクション大作'), 264 * s, 908 * s, -0.04, '#e5222c', '#ffffff');
    badge(pick('전율의 대개봉!', 'NOW EXPLODING!', '絶叫の大公開！'), W - 244 * s, 908 * s, 0.04, '#ffd23f', '#111');
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 180 * s, 42 * s, 18 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, cs); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(cast, W / 2, 988 * s);
    const copy = (C.copy || '').trim() || pick('피할 수 없다면 돌파하라!', 'No retreat. Only action.', '退けない。突き進め！');
    const cps = fitOneLine(ctx, copy, W - 130 * s, 56 * s, 24 * s, (sz) => sansFont(900, sz));
    ctx.font = sansFont(900, cps); ctx.lineWidth = 7 * s; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.strokeText(copy, W / 2, 1064 * s);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(copy, W / 2, 1064 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = sansFont(700, 21 * s);
    ctx.fillText(pick('IMAX 대개봉 · 12월 25일', 'IMAX BIG RELEASE · DEC 25', 'IMAX 大公開 · 12月25日'), W / 2, 1176 * s);
    ctx.fillStyle = '#ff7a2f'; ctx.fillRect(W / 2 - 220 * s, 1204 * s, 440 * s, 4 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = sansFont(600, 18 * s);
    ctx.fillText(pick('총제작비 초대형 프로젝트', 'A mega-scale blockbuster event', '超大型プロジェクト作品'), W / 2, 1250 * s);
    drawPaperTexture(ctx, L, 6, 0.1, 0.02);
  }

  /* ── 극장 포스터 스타일 ⑤ 독립영화제: 미니멀 크림 + 월계관 + 작은 사진 ── */
  function drawCinemaIndiePage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale, C = state.cinema;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fbf9f3'); bg.addColorStop(1, '#efe9dc'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.strokeRect(50 * s, 50 * s, W - 100 * s, H - 100 * s);
    ctx.fillStyle = '#1c1c1c'; ctx.font = sansFont(800, 20 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, pick('우리 동네 독립영화제 · 1996', 'NEIGHBORHOOD INDIE FILM FEST · 1996', '町のインディー映画祭 · 1996'), W / 2, 110 * s, 4 * s, 'center');
    const px = 190 * s, py = 186 * s, pw = W - 380 * s, ph = 560 * s;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    if (typeof ctx.filter === 'string') { ctx.filter = 'grayscale(1) contrast(1.08) brightness(1.04)'; drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4); ctx.filter = 'none'; }
    else drawGradedPhoto(ctx, px, py, pw, ph, src, 0.4);
    ctx.restore();
    ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1, 1.6 * s); ctx.strokeRect(px, py, pw, ph);
    const title = (C.title || '').trim() || pick('우리 동네 영화제', 'NEIGHBORHOOD FEST', '町の映画祭');
    const ts = fitOneLine(ctx, title, W - 330 * s, 76 * s, 32 * s, (sz) => serifFont(800, sz));
    ctx.font = serifFont(800, ts); ctx.fillStyle = '#1c1c1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, W / 2, 852 * s);
    const laurel = (dir) => {
      ctx.save(); ctx.translate(W / 2, 820 * s); ctx.scale(dir, 1);
      ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.beginPath(); ctx.arc(-140 * s, 0, 180 * s, Math.PI * 0.86, Math.PI * 1.34); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.9 + i * 0.05);
        const lx = -140 * s + Math.cos(a) * 180 * s, ly = Math.sin(a) * 180 * s;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.ellipse(0, -9 * s, 4.5 * s, 11 * s, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };
    laurel(1); laurel(-1);
    const cast = (C.cast || '').trim() || pick('주연 오늘의 주인공', 'Starring Today’s Star', '主演 今日の主役');
    const cs = fitOneLine(ctx, cast, W - 260 * s, 30 * s, 16 * s, (sz) => serifFont(600, sz));
    ctx.font = serifFont(600, cs); ctx.fillStyle = '#3a3a3a'; ctx.fillText(cast, W / 2, 942 * s);
    const copy = (C.copy || '').trim() || pick('작지만 진심인 이야기', 'Small story, big heart', '小さくても真心の物語');
    const cps = fitOneLine(ctx, copy, W - 220 * s, 38 * s, 18 * s, (sz) => serifFont(600, sz));
    ctx.font = serifFont(600, cps); ctx.fillStyle = '#555'; ctx.fillText(copy, W / 2, 1002 * s);
    ctx.fillStyle = '#1c1c1c'; ctx.fillRect(W / 2 - 60 * s, 1050 * s, 120 * s, 2 * s);
    ctx.font = sansFont(700, 20 * s); ctx.fillStyle = '#2a2a2a';
    drawTracked(ctx, pick('상영작 · 공식 초청', 'OFFICIAL SELECTION', '上映作品 · 公式招待'), W / 2, 1104 * s, 4 * s, 'center');
    ctx.font = serifFont(600, 20 * s); ctx.fillStyle = '#5a5a5a';
    ctx.fillText(pick('12월 20일 토요일 오후 7시 · 옛날극장', 'Dec 20, Sat 7 PM · Old Town Cinema', '12月20日(土) 午後7時 · 昔の映画館'), W / 2, 1170 * s);
    ctx.font = sansFont(600, 16 * s); ctx.fillStyle = '#777';
    ctx.fillText(pick('※ 실제 인물·단체와 관계없는 추억 전단지입니다', '※ A nostalgic flyer, unrelated to any real person or group.', '※ 実在の人物・団体とは関係のない思い出チラシです'), W / 2, 1280 * s);
    drawPaperTexture(ctx, L, 12, 0.07, 0.025);
    drawEdgeAging(ctx, L, 0.35, '110,95,70');
  }

  /* ════════════════════════════ CD 라벨 스티커 ════════════════════════════ */
  function holoConic(ctx, cx, cy, r, alpha) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const stripes = [
      ['rgba(255,120,170,', 200], ['rgba(255,214,120,', 235], ['rgba(130,235,190,', 270],
      ['rgba(120,200,255,', 305], ['rgba(180,150,255,', 340], ['rgba(255,120,170,', 380],
    ];
    for (let i = 0; i < stripes.length; i++) {
      const a0 = (stripes[i][1] * Math.PI) / 180;
      const a1 = a0 + 0.34;
      const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      g.addColorStop(0, stripes[i][0] + (alpha * 0.2) + ')');
      g.addColorStop(0.55, stripes[i][0] + (alpha * 0.85) + ')');
      g.addColorStop(1, stripes[i][0] + (alpha * 0.15) + ')');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath(); ctx.fill();
    }
    // 부채꼴 하이라이트
    for (let i = 0; i < 2; i++) {
      const a0 = (i === 0 ? 205 : 20) * Math.PI / 180;
      const g2 = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
      g2.addColorStop(0, 'rgba(255,255,255,0)');
      g2.addColorStop(0.6, 'rgba(255,255,255,' + (alpha * 0.72) + ')');
      g2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a0 + 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  const CD_STYLES = {
    winter: {
      label: '겨울 믹스테이프', desk1: '#23252d', desk2: '#0c0d12', haloA: 'rgba(140,170,255,0.16)', haloB: 'rgba(255,140,190,0.06)',
      caseBg: 'rgba(16,18,26,0.72)', disc: ['#f4f6fb', '#c8ccd6', '#9aa0ae'], hub: ['#f7f9fd', '#cdd2dc', '#8f95a3'],
      holo: 0.30, text: '#ffffff', textShadow: 'rgba(0,0,0,0.7)', photoTint: 'rgba(255,240,220,0.06)', photoAlpha: 1, specInk: 'rgba(226,232,246,0.86)',
    },
    holo: {
      label: 'Y2K 홀로그램', desk1: '#161044', desk2: '#05030f', haloA: 'rgba(90,240,255,0.3)', haloB: 'rgba(255,90,220,0.24)',
      caseBg: 'rgba(20,14,52,0.7)', disc: ['#f8f6ff', '#d5e4ff', '#a8b6e8'], hub: ['#ffffff', '#c9d6ff', '#8a9be0'],
      holo: 0.86, text: '#ffffff', textShadow: 'rgba(40,0,90,0.8)', photoTint: 'rgba(140,220,255,0.10)', photoAlpha: 1, specInk: 'rgba(190,245,255,0.92)',
    },
    crystal: {
      label: '투명 크리스탈', desk1: '#dfeef2', desk2: '#9cc3cc', haloA: 'rgba(255,255,255,0.5)', haloB: 'rgba(190,240,255,0.25)',
      caseBg: 'rgba(180,215,225,0.34)', disc: ['#ffffff', '#e6f4f8', '#b9d8e0'], hub: ['#ffffff', '#d6ebf0', '#9dbfc8'],
      holo: 0.22, text: '#1b4b58', textShadow: 'rgba(255,255,255,0.7)', photoTint: 'rgba(220,248,255,0.32)', photoAlpha: 0.62, specInk: 'rgba(31,77,92,0.8)',
    },
    mono: {
      label: '흑백 데모CD', desk1: '#2a2a2c', desk2: '#0e0e10', haloA: 'rgba(200,200,200,0.14)', haloB: 'rgba(140,140,140,0.08)',
      caseBg: 'rgba(18,18,20,0.78)', disc: ['#4a4a4c', '#262628', '#111113'], hub: ['#d8d8da', '#9a9a9e', '#5c5c60'],
      holo: 0, text: '#f4f4f4', textShadow: 'rgba(0,0,0,0.85)', photoTint: 'rgba(20,20,20,0.0)', photoAlpha: 1, specInk: 'rgba(220,220,220,0.84)',
    },
    gold: {
      label: '골드 베스트', desk1: '#2b2114', desk2: '#0e0a05', haloA: 'rgba(255,214,120,0.26)', haloB: 'rgba(255,160,60,0.12)',
      caseBg: 'rgba(26,18,8,0.76)', disc: ['#fff4c8', '#e6bc58', '#9a6a1e'], hub: ['#fff2c2', '#d8a94a', '#8a5c18'],
      holo: 0.24, text: '#fff6d8', textShadow: 'rgba(60,30,0,0.8)', photoTint: 'rgba(255,200,90,0.2)', photoAlpha: 1, specInk: 'rgba(255,238,196,0.9)',
    },
  };

  function drawCdPage(ctx, L, src) {
    const W = L.W, H = L.H, s = L.scale;
    const D = state.cd;
    const style = state.cd.style || 'winter';
    const cfg = CD_STYLES[style] || CD_STYLES.winter;
    // 1) 매트 테이블
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, cfg.desk1); bg.addColorStop(0.5, cfg.desk2); bg.addColorStop(1, cfg.desk2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const halo = ctx.createRadialGradient(W / 2, H * 0.46, 30 * s, W / 2, H * 0.5, W * 0.75);
    halo.addColorStop(0, cfg.haloA); halo.addColorStop(0.6, cfg.haloB); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    if (style === 'holo') {
      // Y2K: 네온 글로우 링 + 반짝이 별
      const gl = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.64);
      gl.addColorStop(0, 'rgba(90,240,255,0)'); gl.addColorStop(0.72, 'rgba(90,240,255,0.3)'); gl.addColorStop(0.86, 'rgba(255,90,220,0.26)'); gl.addColorStop(1, 'rgba(255,90,220,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      drawStar(ctx, 108 * s, 118 * s, 26 * s, '#8ff6ff', 4);
      drawStar(ctx, W - 104 * s, 150 * s, 20 * s, '#ff9be8', 4);
      drawStar(ctx, 92 * s, H - 120 * s, 18 * s, '#fff28a', 4);
      drawStar(ctx, W - 110 * s, H - 96 * s, 28 * s, '#8ff6ff', 4);
    } else if (style === 'crystal') {
      // 투명 크리스탈: 유리 반사 스트라이프
      ctx.save(); ctx.globalAlpha = 0.55;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); const x = 120 * s + i * 230 * s; ctx.moveTo(x, 0); ctx.lineTo(x + 70 * s, 0); ctx.lineTo(x - 180 * s, H); ctx.lineTo(x - 250 * s, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      drawStar(ctx, 110 * s, 130 * s, 22 * s, '#ffffff', 4);
      drawStar(ctx, W - 108 * s, H - 130 * s, 18 * s, '#ffffff', 4);
    } else if (style === 'mono') {
      // 흑백 데모: 거친 종이+테이프 느낌
      ctx.save(); ctx.globalAlpha = 0.5; drawStains(ctx, L, 33, 4, 0.12); ctx.restore();
    } else if (style === 'gold') {
      const sh = ctx.createLinearGradient(0, 0, W, H);
      sh.addColorStop(0, 'rgba(255,230,150,0.28)'); sh.addColorStop(0.45, 'rgba(255,200,90,0.05)'); sh.addColorStop(1, 'rgba(255,170,60,0.22)');
      ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
      drawStar(ctx, 108 * s, 118 * s, 22 * s, '#ffe9a8', 4);
      drawStar(ctx, W - 104 * s, 132 * s, 22 * s, '#ffe9a8', 4);
      drawStar(ctx, W - 120 * s, H - 112 * s, 16 * s, '#ffe9a8', 4);
    }
    drawPaperTexture(ctx, L, 4, 0.10, 0.03);

    // 2) 투명 CD 케이스 (사각 플라스틱)
    const jx = 62 * s, jy = 62 * s, jw = W - 124 * s, jh = H - 124 * s, jr = 30 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 40 * s; ctx.shadowOffsetY = 20 * s;
    ctx.fillStyle = cfg.caseBg; roundRect(ctx, jx, jy, jw, jh, jr); ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, jx, jy, jw, jh, jr); ctx.clip();
    const jg = ctx.createLinearGradient(jx, jy, jx + jw, jy + jh);
    jg.addColorStop(0, 'rgba(220,232,255,0.16)'); jg.addColorStop(0.4, 'rgba(255,255,255,0.04)');
    jg.addColorStop(0.65, 'rgba(10,12,20,0.4)'); jg.addColorStop(1, 'rgba(210,222,250,0.12)');
    ctx.fillStyle = jg; ctx.fillRect(jx, jy, jw, jh);
    // 대각선 케이스 반사
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(jx + 520 * s, jy); ctx.lineTo(jx + 640 * s, jy); ctx.lineTo(jx + 200 * s, jy + jh); ctx.lineTo(jx + 80 * s, jy + jh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(jx + 700 * s, jy); ctx.lineTo(jx + 744 * s, jy); ctx.lineTo(jx + 304 * s, jy + jh); ctx.lineTo(jx + 260 * s, jy + jh); ctx.closePath(); ctx.fill();
    // 케이스 모서리 힌지 홈
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, jx + 6 * s, jy + 240 * s, 16 * s, 90 * s, 8 * s); ctx.fill();
    roundRect(ctx, jx + 6 * s, jy + jh - 330 * s, 16 * s, 90 * s, 8 * s); ctx.fill();

    // 3) 원형 CD 디스크
    const cx = W / 2, cy = 520 * s, R = 372 * s;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30 * s; ctx.shadowOffsetY = 12 * s;
    ctx.fillStyle = cfg.disc[1]; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 디스크 베이스 + 미세 반사 링
    const silver = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    silver.addColorStop(0, cfg.disc[0]); silver.addColorStop(0.5, cfg.disc[1]); silver.addColorStop(1, cfg.disc[2]);
    ctx.fillStyle = silver; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    if (src) {
      // 라벨 인쇄 영역: 사진을 원형으로 (동심원 크롭)
      const c = ensureCanvas(photoCv, 640, 640);
      const pcx = photoCv.getContext('2d', { willReadFrequently: true });
      pcx.setTransform(1, 0, 0, 1, 0, 0); pcx.globalAlpha = 1; pcx.globalCompositeOperation = 'source-over';
      pcx.clearRect(0, 0, 640, 640);
      pcx.imageSmoothingEnabled = true; pcx.imageSmoothingQuality = 'high';
      drawCoverBias(pcx, src, 0, 0, 640, 640, 0.4);
      if (!pipe) buildPipeline();
      applyGrade(pcx, 640, 640);
      if (style === 'mono') {
        // 흑백 데모CD: 사진도 모노크롬
        const pimg = pcx.getImageData(0, 0, 640, 640); const pd = pimg.data;
        for (let i = 0; i < pd.length; i += 4) { const g = (pd[i] * 77 + pd[i + 1] * 150 + pd[i + 2] * 29) >> 8; pd[i] = g; pd[i + 1] = g; pd[i + 2] = g; }
        pcx.putImageData(pimg, 0, 0);
      }
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2); ctx.arc(cx, cy, R * 0.25, 0, Math.PI * 2, true); ctx.clip('evenodd');
      ctx.globalAlpha = cfg.photoAlpha;
      ctx.drawImage(photoCv, cx - R, cy - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
      // 은은한 틴트로 CD 인쇄 느낌
      ctx.fillStyle = cfg.photoTint; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 홀로그램/광택
    if (cfg.holo > 0.005) holoConic(ctx, cx, cy, R, cfg.holo);
    if (style === 'holo') {
      // Y2K: 강한 레인보우 시프트 + 크롬 링
      holoConic(ctx, cx, cy, R, 0.6);
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45;
      const rb = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rb.addColorStop(0, '#ff6ad5'); rb.addColorStop(0.35, '#ffe36a'); rb.addColorStop(0.65, '#62f3ff'); rb.addColorStop(1, '#9d7bff');
      ctx.fillStyle = rb; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, 5 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.stroke();
      drawStar(ctx, cx - R * 0.52, cy - R * 0.42, 22 * s, '#ffffff', 4);
      drawStar(ctx, cx + R * 0.58, cy + R * 0.3, 16 * s, '#a6fbff', 4);
      drawStar(ctx, cx + R * 0.2, cy - R * 0.72, 12 * s, '#ffd6f6', 4);
    } else if (style === 'crystal') {
      // 크리스탈: 유리처럼 밝은 반사 호
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5;
      const cg = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, 10 * s, cx, cy, R);
      cg.addColorStop(0, 'rgba(255,255,255,0.95)'); cg.addColorStop(0.4, 'rgba(200,245,255,0.2)'); cg.addColorStop(1, 'rgba(160,220,240,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.965, 0, Math.PI * 2); ctx.stroke();
    } else if (style === 'gold') {
      ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.5;
      const goldLight = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      goldLight.addColorStop(0, 'rgba(255,250,210,0.9)'); goldLight.addColorStop(0.45, 'rgba(255,204,90,0.15)'); goldLight.addColorStop(1, 'rgba(255,230,150,0.7)');
      ctx.fillStyle = goldLight; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,238,180,0.9)'; ctx.lineWidth = Math.max(2, 5 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.965, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,78,16,0.5)'; ctx.lineWidth = Math.max(1, 2 * s); ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke();
    } else if (style === 'mono') {
      // 흑백 데모: 손그리기 마커 테두리
      ctx.strokeStyle = 'rgba(245,245,245,0.85)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.setLineDash([14 * s, 9 * s]); ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    // 바깥 은색 림
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1.5, 4 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R - 2 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,24,34,0.45)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.955, 0, Math.PI * 2); ctx.stroke();
    // 미세한 반사 링들
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.48, 0, Math.PI * 2); ctx.stroke();

    // 가운데 허브 링 + 스핀들 구멍
    const hubR = R * 0.26, holeR = R * 0.115;
    const hub = ctx.createRadialGradient(cx - hubR * 0.3, cy - hubR * 0.3, hubR * 0.1, cx, cy, hubR);
    hub.addColorStop(0, cfg.hub[0]); hub.addColorStop(0.55, cfg.hub[1]); hub.addColorStop(1, cfg.hub[2]);
    ctx.fillStyle = hub; ctx.beginPath(); ctx.arc(cx, cy, hubR, 0, Math.PI * 2); ctx.fill();
    // 허브의 작은 클립 홈
    ctx.strokeStyle = 'rgba(90,96,110,0.55)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.arc(cx, cy, hubR * 0.74, 0.4, 1.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, hubR * 0.74, 0.4 + Math.PI, 1.3 + Math.PI); ctx.stroke();
    // 투명 스핀들 구멍 (케이스 배경 비침)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, holeR, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(14,16,24,0.92)'; ctx.fillRect(cx - holeR, cy - holeR, holeR * 2, holeR * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.arc(cx - holeR * 0.3, cy - holeR * 0.25, holeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(30,34,44,0.7)'; ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath(); ctx.arc(cx, cy, holeR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath(); ctx.arc(cx, cy, hubR, 0, Math.PI * 2); ctx.stroke();

    // 4) 디스크 위 인쇄 타이틀 (위쪽 호) + 한 줄 문구 (아래쪽 호)
    const title = (D.title || '').trim() || pick('겨울 믹스테이프', 'WINTER MIXTAPE', '冬ミックステープ');
    const line = (D.line || '').trim() || pick('2026.12 · 나만의 선곡', '2026.12 · My Winter Picks', '2026.12 · わたしの選曲');
    const arcR = R * 0.80;
    const titleFont = (sz) => style === 'mono' ? `700 ${Math.max(6, sz)}px Gaegu, "Nanum Myeongjo", serif` : style === 'gold' ? serifFont(800, sz) : sansFont(800, sz);
    const tTrack = 9 * s;
    let tsz = 50 * s;
    ctx.font = titleFont(tsz);
    const maxAng = 2.2;
    while (arcTextAngular(title, ctx, arcR, tTrack) > maxAng && tsz > 22 * s) { tsz -= 2 * s; ctx.font = titleFont(tsz); }
    ctx.shadowColor = cfg.textShadow; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 2 * s;
    ctx.fillStyle = cfg.text;
    drawArcText(ctx, title, cx, cy, arcR, -Math.PI / 2, tTrack, 'top');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    const lineR = R * 0.83;
    const lTrack = 4 * s;
    let lsz = 30 * s;
    const lineFont = (sz) => style === 'mono' ? `700 ${Math.max(6, sz)}px Gaegu, "Nanum Myeongjo", serif` : sansFont(700, sz);
    ctx.font = lineFont(lsz);
    while (arcTextAngular(line, ctx, lineR, lTrack) > 2.2 && lsz > 14 * s) { lsz -= 1 * s; ctx.font = lineFont(lsz); }
    ctx.fillStyle = cfg.text; ctx.shadowColor = cfg.textShadow; ctx.shadowBlur = 8 * s;
    drawArcText(ctx, line, cx, cy, lineR, Math.PI / 2, lTrack, 'bottom');
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';

    // 디스크 위 장식
    const starInk = style === 'crystal' ? 'rgba(27,75,88,0.6)' : style === 'mono' ? 'rgba(245,245,245,0.8)' : style === 'gold' ? 'rgba(255,246,214,0.9)' : 'rgba(255,255,255,0.75)';
    drawStar(ctx, cx - R * 0.42, cy - R * 0.12, 9 * s, starInk, 4);
    drawStar(ctx, cx + R * 0.42, cy - R * 0.12, 9 * s, starInk, 4);
    if (style === 'holo') {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.28);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, 3 * s);
      ctx.beginPath(); ctx.moveTo(-R * 0.92, R * 0.5); ctx.lineTo(-R * 0.5, R * 0.92); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.font = sansFont(900, 22 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      drawTracked(ctx, 'Y2K', cx, cy + R * 0.62, 3 * s, 'center');
    } else if (style === 'gold') {
      ctx.save(); ctx.translate(cx, cy - R * 0.56); ctx.rotate(-0.06);
      ctx.fillStyle = '#121212'; ctx.fillRect(-115 * s, -24 * s, 230 * s, 48 * s);
      ctx.strokeStyle = '#f5cd6e'; ctx.lineWidth = 2 * s; ctx.strokeRect(-115 * s, -24 * s, 230 * s, 48 * s);
      ctx.fillStyle = '#f5cd6e'; ctx.font = serifFont(800, 26 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      drawTracked(ctx, pick('베스트', 'BEST', 'ベスト'), 0, 1 * s, 5 * s, 'center');
      ctx.restore();
    } else if (style === 'mono') {
      ctx.save(); ctx.translate(cx + R * 0.44, cy + R * 0.46); ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(245,245,245,0.92)'; roundRect(ctx, -58 * s, -22 * s, 116 * s, 44 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#1a1a1c'; ctx.font = sansFont(900, 18 * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DEMO', 0, 1 * s);
      ctx.restore();
    }

    // 5) 케이스 하단 스펙 표기
    const spec = 'COMPACT DISC · RECORDABLE · 700MB · 80min';
    const spsz = fitOneLine(ctx, spec, W - 220 * s, 24 * s, 12 * s, (sz) => sansFont(700, sz));
    ctx.font = sansFont(700, spsz); ctx.fillStyle = cfg.specInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawTracked(ctx, spec, W / 2, 942 * s, 2.4 * s, 'center');
    // 케이스 테두리 하이라이트
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(1, 2 * s);
    roundRect(ctx, jx + 1 * s, jy + 1 * s, jw - 2 * s, jh - 2 * s, jr); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, 3 * s);
    roundRect(ctx, jx + 5 * s, jy + 5 * s, jw - 10 * s, jh - 10 * s, jr - 4 * s); ctx.stroke();

    drawPaperTexture(ctx, L, 7, 0.05, 0.015);
  }

  /* ════════════════════════════ 콜라주 / 분할 ════════════════════════════ */
  const CR = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const COLLAGE_LAYOUTS = [
    { id: 'full', name: '1칸', cells: [CR(0, 0, 1, 1)] },
    { id: 'col2', name: '세로 2분할', cells: [CR(0, 0, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'row2', name: '가로 2분할', cells: [CR(0, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
    { id: 'diag2', name: '사선 2분할', cells: [[[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]]] },
    { id: 'top2bot1', name: '상 2 + 하 1', cells: [CR(0, 0, 0.5, 0.5), CR(0.5, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
    { id: 'top1bot2', name: '상 1 + 하 2', cells: [CR(0, 0, 1, 0.5), CR(0, 0.5, 0.5, 1), CR(0.5, 0.5, 1, 1)] },
    { id: 'left1right2', name: '좌 1 + 우 2', cells: [CR(0, 0, 0.5, 1), CR(0.5, 0, 1, 0.5), CR(0.5, 0.5, 1, 1)] },
    { id: 'left2right1', name: '좌 2 + 우 1', cells: [CR(0, 0, 0.5, 0.5), CR(0, 0.5, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'rows3', name: '가로 3단', cells: [CR(0, 0, 1, 1 / 3), CR(0, 1 / 3, 1, 2 / 3), CR(0, 2 / 3, 1, 1)] },
    { id: 'cols3', name: '세로 3단', cells: [CR(0, 0, 1 / 3, 1), CR(1 / 3, 0, 2 / 3, 1), CR(2 / 3, 0, 1, 1)] },
    { id: 'lambda3', name: '사선 3분할 (Λ)', cells: [[[0, 0], [0.5, 0], [0, 1]], [[0.5, 0], [1, 0], [1, 1]], [[0, 1], [0.5, 0], [1, 1]]] },
    { id: 'rows4', name: '가로 4단', cells: [CR(0, 0, 1, 0.25), CR(0, 0.25, 1, 0.5), CR(0, 0.5, 1, 0.75), CR(0, 0.75, 1, 1)] },
    { id: 'cols4', name: '세로 4단', cells: [CR(0, 0, 0.25, 1), CR(0.25, 0, 0.5, 1), CR(0.5, 0, 0.75, 1), CR(0.75, 0, 1, 1)] },
    { id: 'left3right1', name: '좌 3 + 우 1', cells: [CR(0, 0, 0.5, 1 / 3), CR(0, 1 / 3, 0.5, 2 / 3), CR(0, 2 / 3, 0.5, 1), CR(0.5, 0, 1, 1)] },
    { id: 'top3bot1', name: '상 3 + 하 1', cells: [CR(0, 0, 1 / 3, 0.5), CR(1 / 3, 0, 2 / 3, 0.5), CR(2 / 3, 0, 1, 0.5), CR(0, 0.5, 1, 1)] },
  ];
  function currentCollageLayout() {
    return COLLAGE_LAYOUTS.find((l) => l.id === state.collage.layout) || COLLAGE_LAYOUTS[0];
  }
  function collageOn() { return state.collage.layout !== 'full'; }
  function insetPolygon(pts, d) {
    const n = pts.length;
    if (d <= 0.001) return pts.map((p) => [p[0], p[1]]);
    let cx = 0, cy = 0; pts.forEach((p) => { cx += p[0]; cy += p[1]; }); cx /= n; cy /= n;
    const lines = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      let ex = b[0] - a[0], ey = b[1] - a[1];
      const len = Math.hypot(ex, ey) || 1; ex /= len; ey /= len;
      let nx = -ey, ny = ex;
      if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      lines.push({ px: a[0] + nx * d, py: a[1] + ny * d, ex, ey });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const l1 = lines[(i - 1 + n) % n], l2 = lines[i];
      const det = l1.ex * l2.ey - l1.ey * l2.ex;
      if (Math.abs(det) < 1e-6) { out.push([l2.px, l2.py]); continue; }
      const t = ((l2.px - l1.px) * l2.ey - (l2.py - l1.py) * l2.ex) / det;
      out.push([l1.px + l1.ex * t, l1.py + l1.ey * t]);
    }
    return out;
  }
  function pathPolygon(ctx, pts, r) {
    const n = pts.length;
    ctx.beginPath();
    if (!(r > 0.01)) {
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath(); return;
    }
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i], nx = pts[(i + 1) % n], prev = pts[(i - 1 + n) % n];
      const l1 = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      const l2 = Math.hypot(nx[0] - p[0], nx[1] - p[1]);
      const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
      ctx.arcTo(p[0], p[1], nx[0], nx[1], rr);
    }
    ctx.closePath();
  }
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      const hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }
  function collageSources(n) {
    const cur = getSource();
    const baseIdx = state.source.kind === 'sample' ? state.source.index : 0;
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = state.collage.custom[i];
      if (c && c.el) { out.push(c); continue; }
      if (i === 0) { out.push(cur); continue; }
      const im = sampleImgs[(baseIdx + i) % SAMPLES.length];
      if (im && im.complete && im.naturalWidth) out.push({ el: im, w: im.naturalWidth, h: im.naturalHeight });
      else out.push(cur);
    }
    return out;
  }
  function drawCollageWork(wctx, pw, ph) {
    const layout = currentCollageLayout();
    const k = pw / 540; // 슬라이더 값은 540 기준(미리보기) 픽셀
    const gap = state.collage.gap * k;
    const rad = state.collage.radius * k;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1; wctx.globalCompositeOperation = 'source-over';
    wctx.fillStyle = state.collage.color;
    wctx.fillRect(0, 0, pw, ph);
    const srcs = collageSources(layout.cells.length);
    const ix = gap, iy = gap, iw = Math.max(1, pw - gap * 2), ih = Math.max(1, ph - gap * 2);
    layout.cells.forEach((poly, i) => {
      const mapped = poly.map(([u, v]) => [ix + u * iw, iy + v * ih]);
      const pts = insetPolygon(mapped, gap / 2);
      const src = srcs[i];
      if (!src) return;
      let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      pts.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
      if (maxX - minX < 1 || maxY - minY < 1) return;
      wctx.save();
      pathPolygon(wctx, pts, rad);
      wctx.clip();
      drawCover(wctx, src, minX, minY, maxX - minX, maxY - minY, false);
      wctx.restore();
    });
  }

  function drawSpecialFrame(ctx2d, L, src) {
    if (state.ratio === 'newspaper') drawNewspaperPage(ctx2d, L, src);
    else if (state.ratio === 'bromide') drawBromidePage(ctx2d, L, src);
    else if (state.ratio === 'magazine') drawMagazinePage(ctx2d, L, src);
    else if (state.ratio === 'cassette') drawCassettePage(ctx2d, L, src);
    else if (state.ratio === 'cinema') drawCinemaPosterPage(ctx2d, L, src);
    else if (state.ratio === 'cd') drawCdPage(ctx2d, L, src);
  }

  /* ════════════════════════════ 간편 지우개 (로컬 인페인팅) ════════════════════════════ */
  const ERASER_MAX_UNDO = 10;
  const eraseMaskCv = $('eraseMask');
  const eraseMaskCtx = eraseMaskCv.getContext('2d');
  const eraser = {
    open: false,
    brush: 30,          // CSS px 반지름
    strokes: [],        // [{ pts:[{u,v}], ru }] — 원본 정규화 좌표
    drawing: null,
    pointerId: null,
    editedCv: null,
    ew: 0, eh: 0,
    undo: [],           // [{ x, y, img: ImageData }]
    edits: 0,
    edited: false,
  };
  let pendingCollageCell = -1;

  function baseEditDims(raw) {
    const k = Math.min(1, 1200 / Math.max(raw.w, raw.h));
    return { ew: Math.max(2, Math.round(raw.w * k)), eh: Math.max(2, Math.round(raw.h * k)) };
  }
  function ensureEditedFromRaw(raw, dims) {
    if (eraser.editedCv && eraser.ew === dims.ew && eraser.eh === dims.eh) return;
    eraser.editedCv = ensureCanvas(eraser.editedCv || makeCanvas(), dims.ew, dims.eh);
    eraser.ew = dims.ew; eraser.eh = dims.eh;
    const c = eraser.editedCv.getContext('2d', { willReadFrequently: true });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, dims.ew, dims.eh);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(raw.el, 0, 0, raw.w, raw.h, 0, 0, dims.ew, dims.eh);
  }
  function srcToCanvasMapper() {
    const raw = getRawSource();
    if (!raw) return null;
    const L = layoutFor(state.ratio, PREVIEW_SCALE);
    const sc = Math.max(L.pw / raw.w, L.ph / raw.h);
    const cw = L.pw / sc, ch = L.ph / sc;
    const sx = (raw.w - cw) / 2, sy = (raw.h - ch) / 2;
    return {
      L, raw, sc, sx, sy,
      toCanvas(u, v) { return [L.px + (u * raw.w - sx) * sc, L.py + (v * raw.h - sy) * sc]; },
      rToCanvas(ru) { return ru * raw.w * sc; },
    };
  }
  function drawMaskOverlay() {
    const W = preview.width, H = preview.height;
    ensureCanvas(eraseMaskCv, W, H);
    eraseMaskCtx.setTransform(1, 0, 0, 1, 0, 0);
    eraseMaskCtx.clearRect(0, 0, W, H);
    if (!eraser.open) return;
    const mp = srcToCanvasMapper();
    if (!mp) return;
    const L = mp.L;
    eraseMaskCtx.save();
    eraseMaskCtx.beginPath();
    eraseMaskCtx.rect(L.px, L.py, L.pw, L.ph);
    eraseMaskCtx.clip();
    eraseMaskCtx.lineCap = 'round'; eraseMaskCtx.lineJoin = 'round';
    const drawStroke = (st, wMul, color) => {
      const wpx = Math.max(1, mp.rToCanvas(st.ru) * 2 * wMul);
      eraseMaskCtx.strokeStyle = color; eraseMaskCtx.fillStyle = color; eraseMaskCtx.lineWidth = wpx;
      const pts = st.pts;
      if (pts.length === 1) {
        const p0 = mp.toCanvas(pts[0].u, pts[0].v);
        eraseMaskCtx.beginPath(); eraseMaskCtx.arc(p0[0], p0[1], wpx / 2, 0, Math.PI * 2); eraseMaskCtx.fill();
        return;
      }
      eraseMaskCtx.beginPath();
      pts.forEach((p, i) => {
        const c = mp.toCanvas(p.u, p.v);
        if (i === 0) eraseMaskCtx.moveTo(c[0], c[1]); else eraseMaskCtx.lineTo(c[0], c[1]);
      });
      eraseMaskCtx.stroke();
    };
    for (const st of eraser.strokes) {
      drawStroke(st, 1, 'rgba(255,255,255,0.34)');
      drawStroke(st, 0.94, 'rgba(255,122,47,0.55)');
    }
    eraseMaskCtx.restore();
  }
  function eventToSource(e) {
    const mp = srcToCanvasMapper();
    if (!mp) return null;
    const rect = eraseMaskCv.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const cx = (e.clientX - rect.left) * (preview.width / rect.width);
    const cy = (e.clientY - rect.top) * (preview.height / rect.height);
    const L = mp.L;
    const wx = cx - L.px, wy = cy - L.py;
    const inPhoto = wx >= 0 && wy >= 0 && wx <= L.pw && wy <= L.ph;
    let u = (mp.sx + wx / mp.sc) / mp.raw.w;
    let v = (mp.sy + wy / mp.sc) / mp.raw.h;
    u = clamp(u, 0, 1); v = clamp(v, 0, 1);
    const cssToCanvas = preview.width / rect.width;
    const rCanvas = eraser.brush * cssToCanvas;
    const ru = (rCanvas / mp.sc) / mp.raw.w;
    return { u, v, ru, inPhoto };
  }
  eraseMaskCv.addEventListener('pointerdown', (e) => {
    if (!eraser.open && !tapGlow.open) return;
    e.preventDefault();
    if (pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz.pointers.size === 2) {
      // 두 손가락: 그리기·톡톡 취소 → 핀치 줌
      if (eraser.drawing) {
        const idx = eraser.strokes.indexOf(eraser.drawing);
        if (idx >= 0) eraser.strokes.splice(idx, 1);
        eraser.drawing = null; eraser.pointerId = null;
        drawMaskOverlay(); updateEraserUI();
      }
      if (tapGlow.drawing) { tapGlow.drawing = null; tapGlow.pointerId = null; }
      pzStartPinch();
      return;
    }
    if (pz.pointers.size > 2) return;
    if (eraser.open) {
      const p = eventToSource(e);
      if (!p || !p.inPhoto) return;
      try { eraseMaskCv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      eraser.pointerId = e.pointerId;
      eraser.drawing = { pts: [{ u: p.u, v: p.v }], ru: p.ru };
      eraser.strokes.push(eraser.drawing);
      drawMaskOverlay();
      updateEraserUI();
    } else if (tapGlow.open) {
      const p = eventToSourceWithBrush(e, tapGlow.brush);
      if (!p || !p.inPhoto) return;
      tapStrokeStart(e, p);
    }
  });
  eraseMaskCv.addEventListener('pointermove', (e) => {
    if (!eraser.open && !tapGlow.open) return;
    if (!pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz.pinch && pz.pointers.size >= 2) {
      e.preventDefault();
      pzMovePinch();
      return;
    }
    if (eraser.open && eraser.drawing && e.pointerId === eraser.pointerId) {
      e.preventDefault();
      const p = eventToSource(e);
      if (!p) return;
      const mp = srcToCanvasMapper();
      if (!mp) return;
      const pts = eraser.drawing.pts;
      const last = pts[pts.length - 1];
      const a = mp.toCanvas(last.u, last.v), b = mp.toCanvas(p.u, p.v);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.5) return;
      pts.push({ u: p.u, v: p.v });
      drawMaskOverlay();
    } else if (tapGlow.open && tapGlow.drawing && e.pointerId === tapGlow.pointerId) {
      e.preventDefault();
      const dr = tapGlow.drawing;
      const dist = Math.hypot(e.clientX - dr.lastX, e.clientY - dr.lastY);
      if (dist >= Math.max(8, tapGlow.brush * 0.42)) tapApplyFromEvent(e, null);
    }
  });
  const endEraseStroke = (e) => {
    if (e && e.pointerId !== undefined && pz.pointers.has(e.pointerId)) {
      pz.pointers.delete(e.pointerId);
      if (pz.pointers.size < 2) pz.pinch = null;
    }
    if (eraser.drawing) {
      if (e && e.pointerId !== undefined && e.pointerId !== eraser.pointerId) return;
      eraser.drawing = null; eraser.pointerId = null;
      updateEraserUI();
    }
    if (tapGlow.drawing) {
      if (e && e.pointerId !== undefined && e.pointerId !== tapGlow.drawing.pointerId) return;
      tapStrokeEnd(e);
    }
  };
  eraseMaskCv.addEventListener('pointerup', endEraseStroke);
  eraseMaskCv.addEventListener('pointercancel', endEraseStroke);

  function rasterizeEraseMask(ew, eh) {
    const mcv = ensureCanvas(maskWorkCv, ew, eh);
    const mx = maskWorkCtx;
    mx.setTransform(1, 0, 0, 1, 0, 0);
    mx.fillStyle = '#000'; mx.fillRect(0, 0, ew, eh);
    mx.lineCap = 'round'; mx.lineJoin = 'round';
    mx.strokeStyle = '#fff'; mx.fillStyle = '#fff';
    for (const st of eraser.strokes) {
      const r = Math.max(1, st.ru * ew);
      mx.lineWidth = r * 2;
      const pts = st.pts;
      if (pts.length === 1) {
        mx.beginPath(); mx.arc(pts[0].u * ew, pts[0].v * eh, r, 0, Math.PI * 2); mx.fill();
      } else {
        mx.beginPath();
        pts.forEach((p, i) => { const x = p.u * ew, y = p.v * eh; if (i === 0) mx.moveTo(x, y); else mx.lineTo(x, y); });
        mx.stroke();
      }
    }
    const d = mx.getImageData(0, 0, ew, eh).data;
    const mask = new Uint8Array(ew * eh);
    let x0 = ew, y0 = eh, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < eh; y++) {
      for (let x = 0; x < ew; x++, i++) {
        if (d[i * 4] > 72) {
          mask[i] = 1;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;
    return { mask, x0, y0, x1, y1 };
  }

  // 마스크 경계에서 안쪽으로 점진적으로 채우는 멀티패스 인페인팅
  // (BFS 거리 순 onion-peel 가중 평균 → 라플라시안 확산 스무딩 → 경계 고주파 텍스처 노이즈 블렌딩)
  function inpaintMask(imgData, W, H, mask, bx0, by0, bx1, by1) {
    const pad = 18;
    const x0 = Math.max(0, bx0 - pad), y0 = Math.max(0, by0 - pad);
    const x1 = Math.min(W, bx1 + 1 + pad), y1 = Math.min(H, by1 + 1 + pad);
    const rw = x1 - x0, rh = y1 - y0, N = rw * rh;
    const buf = new Float32Array(N * 3);
    const m = new Uint8Array(N);
    const px = imgData.data;
    for (let y = 0; y < rh; y++) {
      const sy = y0 + y, srcRow = sy * W + x0;
      for (let x = 0; x < rw; x++) {
        const si = srcRow + x, di = y * rw + x;
        buf[di * 3] = px[si * 4]; buf[di * 3 + 1] = px[si * 4 + 1]; buf[di * 3 + 2] = px[si * 4 + 2];
        m[di] = mask[si];
      }
    }
    const dist = new Int32Array(N);
    let order = new Int32Array(N);
    let tail = 0;
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const i = y * rw + x;
        if (!m[i]) continue;
        let touch = false;
        for (let dy = -1; dy <= 1 && !touch; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
            if (!m[ny * rw + nx]) { touch = true; break; }
          }
        }
        if (touch) { dist[i] = 1; order[tail++] = i; }
      }
    }
    for (let h = 0; h < tail; h++) {
      const i = order[h], x = i % rw, y = (i / rw) | 0, nd = dist[i] + 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
        const j = ny * rw + nx;
        if (m[j] && dist[j] === 0) { dist[j] = nd; order[tail++] = j; }
      }
    }
    const total = tail;
    if (!total) {
      // 마스크가 화면 전체를 덮은 경우: 남은 원본 평균색으로 채움
      let ar = 0, ag = 0, ab = 0, an = 0;
      for (let i = 0; i < N; i++) if (!m[i]) { ar += buf[i * 3]; ag += buf[i * 3 + 1]; ab += buf[i * 3 + 2]; an++; }
      const fr = an ? ar / an : 128, fg = an ? ag / an : 124, fb = an ? ab / an : 118;
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
        const i = y * rw + x; if (!m[i]) continue;
        const si = ((y0 + y) * W + (x0 + x)) * 4;
        px[si] = fr; px[si + 1] = fg; px[si + 2] = fb;
      }
      return 0;
    }
    let maxDist = 1;
    for (let k = 0; k < total; k++) if (dist[order[k]] > maxDist) maxDist = dist[order[k]];

    // 1) onion-peel: 경계에서 안쪽으로 거리 역수 가중 평균
    const filled = new Uint8Array(N);
    for (let k = 0; k < total; k++) {
      const i = order[k], x = i % rw, y = (i / rw) | 0;
      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy; if (ny < 0 || ny >= rh) continue;
        for (let dx = -2; dx <= 2; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx; if (nx < 0 || nx >= rw) continue;
          const j = ny * rw + nx;
          if (m[j] && !filled[j]) continue;
          const w = 1 / (dx * dx + dy * dy);
          const j3 = j * 3;
          sr += buf[j3] * w; sg += buf[j3 + 1] * w; sb += buf[j3 + 2] * w; sw += w;
        }
      }
      if (sw > 0) { const i3 = i * 3; buf[i3] = sr / sw; buf[i3 + 1] = sg / sw; buf[i3 + 2] = sb / sw; }
      filled[i] = 1;
    }
    // 2) 라플라시안 확산 스무딩 (멀티패스)
    const sweeps = clamp(Math.round(maxDist * 0.9), 4, 28);
    for (let sw2 = 0; sw2 < sweeps; sw2++) {
      const fwd = (sw2 & 1) === 0;
      for (let t = 0; t < total; t++) {
        const i = order[fwd ? t : total - 1 - t];
        const x = i % rw, y = (i / rw) | 0;
        let sr = 0, sg = 0, sb = 0, sw = 0;
        if (x > 0) { const j = (i - 1) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (x < rw - 1) { const j = (i + 1) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (y > 0) { const j = (i - rw) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (y < rh - 1) { const j = (i + rw) * 3; sr += buf[j]; sg += buf[j + 1]; sb += buf[j + 2]; sw++; }
        if (sw) { const i3 = i * 3; buf[i3] = sr / sw; buf[i3 + 1] = sg / sw; buf[i3 + 2] = sb / sw; }
      }
    }
    // 3) 경계 고주파 에너지 측정 → 텍스처 노이즈 블렌딩
    let ringR = 0, ringG = 0, ringB = 0, ringN = 0;
    for (let y = 1; y < rh - 1; y++) {
      for (let x = 1; x < rw - 1; x++) {
        const i = y * rw + x;
        if (m[i]) continue;
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < rw && ny < rh && m[ny * rw + nx]) { near = true; break; }
        }
        if (!near) continue;
        const i3 = i * 3;
        for (let c = 0; c < 3; c++) {
          let av = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) av += buf[((y + dy) * rw + (x + dx)) * 3 + c];
          const resid = buf[i3 + c] - av / 9;
          if (c === 0) ringR += resid * resid; else if (c === 1) ringG += resid * resid; else ringB += resid * resid;
        }
        ringN++;
      }
    }
    const ampR = ringN ? Math.sqrt(ringR / ringN) * 0.9 : 0;
    const ampG = ringN ? Math.sqrt(ringG / ringN) * 0.9 : 0;
    const ampB = ringN ? Math.sqrt(ringB / ringN) * 0.9 : 0;
    let seed = (((bx0 + 7) * 73856093) ^ ((by0 + 13) * 19349663) ^ (total * 83492791) ^ ((bx1 - bx0 + 1) * 2654435761)) >>> 0 || 1;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
    const gauss = () => { const u1 = rnd(), u2 = rnd(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.283185307 * u2); };
    for (let k = 0; k < total; k++) {
      const i = order[k], i3 = i * 3;
      const g1 = gauss();
      buf[i3] += g1 * ampR;
      buf[i3 + 1] += g1 * ampG + gauss() * ampG * 0.18;
      buf[i3 + 2] += g1 * ampB + gauss() * ampB * 0.16;
    }
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const i = y * rw + x;
        if (!m[i]) continue;
        const si = ((y0 + y) * W + (x0 + x)) * 4, i3 = i * 3;
        px[si] = clamp(buf[i3] + 0.5, 0, 255) | 0;
        px[si + 1] = clamp(buf[i3 + 1] + 0.5, 0, 255) | 0;
        px[si + 2] = clamp(buf[i3 + 2] + 0.5, 0, 255) | 0;
      }
    }
    return total;
  }

  async function applyErase() {
    if (eraser.drawing) return;
    if (!eraser.strokes.length) { toast(t('toast.erasePaintFirst')); return; }
    if (state.live) { toast(t('toast.eraseLive')); return; }
    const raw = getRawSource();
    if (!raw) { toast(t('toast.photoNotLoaded')); return; }
    const btn = $('eraseApply');
    btn.disabled = true; btn.textContent = t('toast.erasing');
    await new Promise((res) => setTimeout(res, 24));
    try {
      const dims = baseEditDims(raw);
      ensureEditedFromRaw(raw, dims);
      const ras = rasterizeEraseMask(eraser.ew, eraser.eh);
      if (!ras) { toast(t('toast.eraseTooSmall')); return; }
      const ectx = eraser.editedCv.getContext('2d', { willReadFrequently: true });
      const img = ectx.getImageData(0, 0, eraser.ew, eraser.eh);
      const padS = 18;
      const sx0 = Math.max(0, ras.x0 - padS), sy0 = Math.max(0, ras.y0 - padS);
      const sx1 = Math.min(eraser.ew, ras.x1 + 1 + padS), sy1 = Math.min(eraser.eh, ras.y1 + 1 + padS);
      const snap = ectx.getImageData(sx0, sy0, sx1 - sx0, sy1 - sy0);
      const n = inpaintMask(img, eraser.ew, eraser.eh, ras.mask, ras.x0, ras.y0, ras.x1, ras.y1);
      ectx.putImageData(img, 0, 0);
      eraser.undo.push({ x: sx0, y: sy0, img: snap });
      if (eraser.undo.length > ERASER_MAX_UNDO) eraser.undo.shift();
      eraser.edits++;
      eraser.edited = true;
      eraser.strokes = [];
      drawMaskOverlay();
      updateEraserUI();
      schedulePreview();
      updateEraserDot();
      toast(t('toast.erased', n.toLocaleString()));
    } catch (err) {
      toast(t('toast.eraseFailed'));
    } finally {
      btn.disabled = false; btn.textContent = t('eraser.apply');
      updateEraserUI();
    }
  }

  function undoErase() {
    if (eraser.drawing) return;
    if (eraser.strokes.length) {
      eraser.strokes.pop();
      drawMaskOverlay(); updateEraserUI();
      return;
    }
    if (!eraser.undo.length) { toast(t('toast.eraseNoUndo')); return; }
    const snap = eraser.undo.pop();
    if (eraser.editedCv) {
      const ectx = eraser.editedCv.getContext('2d');
      ectx.putImageData(snap.img, snap.x, snap.y);
    }
    eraser.edits = Math.max(0, eraser.edits - 1);
    eraser.edited = eraser.edits > 0;
    if (!eraser.edited) { eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0; }
    schedulePreview();
    updateEraserUI();
    updateEraserDot();
    toast(t('toast.undone'));
  }
  function resetEraseEdits(close) {
    eraser.undo = []; eraser.edits = 0; eraser.edited = false;
    eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0;
    eraser.strokes = []; eraser.drawing = null; eraser.pointerId = null;
    state.collage.custom = {};
    if (close && eraser.open) closeEraser();
    drawMaskOverlay(); updateEraserUI(); updateEraserDot();
  }
  function updateEraserDot() {
    const dot = eraserToolBtn ? eraserToolBtn.querySelector('.tool-dot') : null;
    if (dot) dot.hidden = !eraser.edited;
  }
  function brushLabel(v) { return v < 24 ? t('eraser.small') : v > 46 ? t('eraser.large') : t('eraser.medium'); }
  function updateEraserUI() {
    if (!brushRange || !brushVal) return;
    brushRange.value = eraser.brush;
    brushVal.textContent = t('brush.fmt', brushLabel(eraser.brush), eraser.brush);
    setRangeFill(brushRange);
    eraseUndo.disabled = !(eraser.strokes.length || eraser.undo.length);
    eraseReset.disabled = !(eraser.edits > 0 || eraser.strokes.length);
    eraseApply.disabled = !eraser.strokes.length;
  }

  function openEraser() {
    if (state.live) { toast(t('toast.eraseLiveFirst')); return; }
    if (SPECIAL_FRAMES[state.ratio] || collageOn()) { toast(t('toast.eraseFrameBlocked'), 3200); return; }
    if (!getRawSource()) { toast(t('toast.photoNotLoaded')); return; }
    if (tapGlow.open) closeTapGlow();
    closeSheet(); closeRoll();
    eraser.open = true;
    eraser.strokes = []; eraser.drawing = null; eraser.pointerId = null;
    vf.classList.add('is-erasing');
    app.classList.add('eraser-open');
    eraserSheet.hidden = false;
    eraserToolBtn.classList.add('is-active');
    eraserToolBtn.setAttribute('aria-pressed', 'true');
    requestAnimationFrame(() => { fitViewfinder(); drawMaskOverlay(); applyZoomTransform(); });
    updateEraserUI();
    applyZoomTransform();
  }
  function closeEraser() {
    if (!eraser.open) return;
    eraser.open = false; eraser.drawing = null; eraser.pointerId = null; eraser.strokes = [];
    pz.pointers.clear(); pz.pinch = null; pz.drag = null;
    vf.classList.remove('is-erasing');
    app.classList.remove('eraser-open');
    eraserSheet.hidden = true;
    eraserToolBtn.classList.remove('is-active');
    eraserToolBtn.setAttribute('aria-pressed', 'false');
    drawMaskOverlay();
    fitViewfinder(); schedulePreview();
    applyZoomTransform();
  }
  eraserToolBtn.addEventListener('click', () => { if (eraser.open) closeEraser(); else openEraser(); });
  eraserClose.addEventListener('click', closeEraser);
  eraseCloseBtn.addEventListener('click', closeEraser);
  brushRange.addEventListener('input', () => { eraser.brush = Number(brushRange.value); updateEraserUI(); });
  eraseUndo.addEventListener('click', undoErase);
  eraseReset.addEventListener('click', () => {
    if (!(eraser.edits > 0 || eraser.strokes.length)) return;
    resetEraseEdits(false);
    schedulePreview();
    toast(t('toast.eraseReset'));
  });
  eraseApply.addEventListener('click', applyErase);

  /* ════════════════════════════ 핀치 줌 (편집 화면 1×~3× · 표시용) ════════════════════════════ */
  const zoom = { z: 1, tx: 0, ty: 0 };
  const pz = { pointers: new Map(), pinch: null, drag: null };

  function zoomAllowed() {
    return eraser.open || tapGlow.open || (sheetOpen && activeTab === 'grade') || zoom.z > 1.001;
  }
  function applyZoomTransform() {
    const tf = (zoom.z === 1 && zoom.tx === 0 && zoom.ty === 0)
      ? '' : `translate(${zoom.tx.toFixed(2)}px, ${zoom.ty.toFixed(2)}px) scale(${zoom.z.toFixed(4)})`;
    preview.style.transform = tf;
    eraseMaskCv.style.transform = tf;
    const allowed = zoomAllowed();
    if (vfZoomEl) vfZoomEl.hidden = !allowed;
    vf.classList.toggle('zoom-active', allowed);
    zoomButtons.forEach((b) => {
      const n = Number(b.dataset.zoom);
      const on = Math.abs(zoom.z - n) < 0.02;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', n === 1 ? t('zoom.reset') : t('zoom.to', n));
    });
  }
  function clampZoomPan() {
    const rect = vf.getBoundingClientRect();
    const w = rect.width || preview.clientWidth || 300, h = rect.height || preview.clientHeight || 400;
    const mx = w * (zoom.z - 1) / 2, my = h * (zoom.z - 1) / 2;
    zoom.tx = clamp(zoom.tx, -mx, mx);
    zoom.ty = clamp(zoom.ty, -my, my);
    if (zoom.z <= 1.001) { zoom.z = 1; zoom.tx = 0; zoom.ty = 0; }
  }
  function setZoom(n) {
    zoom.z = clamp(n, 1, 3);
    zoom.tx = 0; zoom.ty = 0;
    clampZoomPan();
    applyZoomTransform();
  }
  function resetZoom() { zoom.z = 1; zoom.tx = 0; zoom.ty = 0; applyZoomTransform(); }
  zoomButtons.forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const n = Number(b.dataset.zoom);
    if (n === 1) resetZoom(); else setZoom(n);
  }));

  function pzDist() { const a = Array.from(pz.pointers.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  function pzMid() { const a = Array.from(pz.pointers.values()); return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
  function pzStartPinch() {
    const m = pzMid();
    pz.pinch = { d0: Math.max(20, pzDist()), z0: zoom.z, tx0: zoom.tx, ty0: zoom.ty, mx: m.x, my: m.y };
  }
  function pzMovePinch() {
    if (!pz.pinch || pz.pointers.size < 2) return;
    const m = pzMid(), d = Math.max(20, pzDist());
    const z = clamp(pz.pinch.z0 * (d / pz.pinch.d0), 1, 3);
    const rect = vf.getBoundingClientRect();
    const c = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const st = pz.pinch;
    const qx = (st.mx - c.x - st.tx0) / st.z0;
    const qy = (st.my - c.y - st.ty0) / st.z0;
    zoom.z = z;
    zoom.tx = m.x - c.x - z * qx;
    zoom.ty = m.y - c.y - z * qy;
    clampZoomPan();
    applyZoomTransform();
  }
  // 보정(grade) 시트·줌 상태에서 미리보기 핀치/드래그 이동
  preview.addEventListener('pointerdown', (e) => {
    if (eraser.open || tapGlow.open) return;
    if (!((sheetOpen && activeTab === 'grade') || zoom.z > 1.001)) return;
    if (pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { preview.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    if (pz.pointers.size === 2) { pz.drag = null; pzStartPinch(); }
    else if (pz.pointers.size === 1 && zoom.z > 1.001) {
      pz.drag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, tx0: zoom.tx, ty0: zoom.ty };
    }
  });
  preview.addEventListener('pointermove', (e) => {
    if (!pz.pointers.has(e.pointerId)) return;
    pz.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz.pinch && pz.pointers.size >= 2) { e.preventDefault(); pzMovePinch(); return; }
    if (pz.drag && pz.drag.pointerId === e.pointerId) {
      zoom.tx = pz.drag.tx0 + (e.clientX - pz.drag.x);
      zoom.ty = pz.drag.ty0 + (e.clientY - pz.drag.y);
      clampZoomPan();
      applyZoomTransform();
    }
  });
  const previewPzEnd = (e) => {
    if (!pz.pointers.has(e.pointerId)) return;
    pz.pointers.delete(e.pointerId);
    if (pz.pointers.size < 2) pz.pinch = null;
    if (pz.drag && pz.drag.pointerId === e.pointerId) pz.drag = null;
  };
  preview.addEventListener('pointerup', previewPzEnd);
  preview.addEventListener('pointercancel', previewPzEnd);

  /* ════════════════════════════ 톡톡 보정 (파운데이션 퍼프 브러쉬 · 로컬 픽셀) ════════════════════════════ */
  const tapGlow = {
    open: false, brush: 34, strength: 60,
    drawing: null, pointerId: null,
    undo: [], baseCv: null,
  };

  function tapUpdateUI() {
    if (!tapBrushRange || !tapBrushVal || !tapStrengthRange) return;
    tapBrushRange.value = tapGlow.brush;
    tapBrushVal.textContent = String(tapGlow.brush);
    setRangeFill(tapBrushRange);
    tapStrengthRange.value = tapGlow.strength;
    tapStrengthVal.textContent = tapGlow.strength + '%';
    setRangeFill(tapStrengthRange);
    if (tapUndoBtn) tapUndoBtn.disabled = tapGlow.undo.length === 0;
    if (tapResetBtn) tapResetBtn.disabled = tapGlow.undo.length === 0 && !tapGlow.drawing;
  }
  function openTapGlow() {
    if (state.live) { toast(t('toast.tapLive')); return; }
    if (SPECIAL_FRAMES[state.ratio] || collageOn()) { toast(t('toast.tapBlocked'), 3200); return; }
    if (!getRawSource()) { toast(t('toast.tapNoPhoto')); return; }
    closeSheet(); closeEraser(); closeRoll();
    tapGlow.baseCv = null;
    if (eraser.edited && eraser.editedCv && eraser.ew && eraser.eh) {
      tapGlow.baseCv = makeCanvas();
      ensureCanvas(tapGlow.baseCv, eraser.ew, eraser.eh);
      tapGlow.baseCv.getContext('2d').drawImage(eraser.editedCv, 0, 0);
    }
    tapGlow.undo = [];
    tapGlow.drawing = null; tapGlow.pointerId = null;
    pz.pointers.clear(); pz.pinch = null; pz.drag = null;
    tapGlow.open = true;
    vf.classList.add('is-tapglow');
    app.classList.add('tap-open');
    tapGlowSheet.hidden = false;
    if (tapGlowEntry) tapGlowEntry.classList.add('is-active');
    requestAnimationFrame(() => { fitViewfinder(); drawMaskOverlay(); applyZoomTransform(); });
    tapUpdateUI();
  }
  function closeTapGlow(msg) {
    if (!tapGlow.open) return;
    if (tapGlow.drawing) tapStrokeEnd(null);
    tapGlow.open = false;
    tapGlow.drawing = null; tapGlow.pointerId = null;
    pz.pointers.clear(); pz.pinch = null; pz.drag = null;
    vf.classList.remove('is-tapglow');
    app.classList.remove('tap-open');
    tapGlowSheet.hidden = true;
    if (tapGlowEntry) tapGlowEntry.classList.remove('is-active');
    drawMaskOverlay();
    fitViewfinder(); schedulePreview();
    applyZoomTransform();
    if (msg) toast(msg);
  }
  function spawnPuff(clientX, clientY, brush) {
    if (!puffLayer) return;
    const rect = vf.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'puff';
    el.style.left = (clientX - rect.left).toFixed(1) + 'px';
    el.style.top = (clientY - rect.top).toFixed(1) + 'px';
    el.style.setProperty('--pz', Math.max(30, Math.round(brush * 2.1)) + 'px');
    el.innerHTML = '<i class="puff-core"></i><i class="puff-ring"></i><i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i><i class="spark s4"></i>';
    puffLayer.appendChild(el);
    setTimeout(() => { try { el.remove(); } catch (err) { /* 무시 */ } }, 520);
  }
  function eventToSourceWithBrush(e, brushCss) {
    const mp = srcToCanvasMapper();
    if (!mp) return null;
    const rect = eraseMaskCv.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const cx = (e.clientX - rect.left) * (preview.width / rect.width);
    const cy = (e.clientY - rect.top) * (preview.height / rect.height);
    const L = mp.L;
    const wx = cx - L.px, wy = cy - L.py;
    const inPhoto = wx >= 0 && wy >= 0 && wx <= L.pw && wy <= L.ph;
    const u = clamp((mp.sx + wx / mp.sc) / mp.raw.w, 0, 1);
    const v = clamp((mp.sy + wy / mp.sc) / mp.raw.h, 0, 1);
    const cssToCanvas = preview.width / rect.width;
    const rCanvas = brushCss * cssToCanvas;
    const ru = (rCanvas / mp.sc) / mp.raw.w;
    return { u, v, ru, inPhoto };
  }

  /* 터치한 원형 영역만 페더로 부드럽게: 로컬 소프트 블러 + 화사한 톤업(밝기·노란끼 완화) */
  function applyTapPuffAt(u, v, ru) {
    const raw = getRawSource();
    if (!raw) return 0;
    const dims = baseEditDims(raw);
    ensureEditedFromRaw(raw, dims);
    const ew = eraser.ew, eh = eraser.eh;
    const cx = u * ew, cy = v * eh;
    const R = Math.max(3, ru * ew);
    const pad = Math.max(4, Math.round(R * 0.25));
    const x0 = Math.max(0, Math.floor(cx - R) - pad), y0 = Math.max(0, Math.floor(cy - R) - pad);
    const x1 = Math.min(ew, Math.ceil(cx + R) + pad), y1 = Math.min(eh, Math.ceil(cy + R) + pad);
    const rw = x1 - x0, rh = y1 - y0;
    if (rw < 2 || rh < 2) return 0;
    const ectx = eraser.editedCv.getContext('2d', { willReadFrequently: true });
    const img = ectx.getImageData(x0, y0, rw, rh);
    const d = img.data;
    const n = rw * rh;
    const pR = new Float32Array(n), pG = new Float32Array(n), pB = new Float32Array(n);
    for (let j = 0, i = 0; j < n; j++, i += 4) { pR[j] = d[i]; pG[j] = d[i + 1]; pB[j] = d[i + 2]; }
    const rb = Math.max(1, Math.round(R * 0.2));
    const tmp = new Float32Array(n);
    const blur2 = (p) => {
      const a = new Float32Array(n), b = new Float32Array(n);
      boxBlurPlane(p, rw, rh, rb, tmp, a);
      boxBlurPlane(a, rw, rh, rb, tmp, b);
      return b;
    };
    const bR = blur2(pR), bG = blur2(pG), bB = blur2(pB);
    const s = clamp(tapGlow.strength / 100, 0.05, 1);
    let touched = 0;
    for (let yy = 0; yy < rh; yy++) {
      const py = y0 + yy;
      for (let xx = 0; xx < rw; xx++) {
        const dx = (x0 + xx) - cx, dy = py - cy;
        const dd = Math.hypot(dx, dy);
        if (dd >= R) continue;
        const tt = 1 - dd / R;
        const k = tt * tt * (3 - 2 * tt);          // 부드러운 페더(smoothstep)
        const j = yy * rw + xx, i = j * 4;
        // 1) 소프트 블러 — 피부결 매끈
        const soft = k * s * 0.9;
        let r1 = pR[j] + (bR[j] - pR[j]) * soft;
        let g1 = pG[j] + (bG[j] - pG[j]) * soft;
        let b1 = pB[j] + (bB[j] - pB[j]) * soft;
        // 2) 화사한 톤업 — 밝기 리프트 + 노란끼 완화(푸른 채널 미세 보강)
        const lift = (0.09 + 0.16 * s) * k;
        r1 += (255 - r1) * lift * 0.96;
        g1 += (255 - g1) * lift * 0.98;
        b1 += (255 - b1) * lift * 1.07 + 2.8 * k * s;
        d[i] = r1 < 0 ? 0 : r1 > 255 ? 255 : r1;
        d[i + 1] = g1 < 0 ? 0 : g1 > 255 ? 255 : g1;
        d[i + 2] = b1 < 0 ? 0 : b1 > 255 ? 255 : b1;
        touched++;
      }
    }
    ectx.putImageData(img, x0, y0);
    return touched;
  }

  function tapApplyFromEvent(e, p) {
    const dr = tapGlow.drawing;
    if (!dr) return;
    const src = p || eventToSourceWithBrush(e, tapGlow.brush);
    if (!src || !src.inPhoto) return;
    const touched = applyTapPuffAt(src.u, src.v, src.ru);
    if (!touched) return;
    eraser.edited = true;
    dr.changed = true;
    dr.lastX = e.clientX; dr.lastY = e.clientY;
    spawnPuff(e.clientX, e.clientY, tapGlow.brush);
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { /* 무시 */ }
    schedulePreview();
    updateEraserDot();
  }
  function tapStrokeStart(e, p) {
    const raw = getRawSource();
    if (!raw) return;
    try { eraseMaskCv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    const dims = baseEditDims(raw);
    ensureEditedFromRaw(raw, dims);
    const ectx = eraser.editedCv.getContext('2d', { willReadFrequently: true });
    const snap = ectx.getImageData(0, 0, eraser.ew, eraser.eh);
    tapGlow.pointerId = e.pointerId;
    tapGlow.drawing = { pointerId: e.pointerId, snap, lastX: e.clientX, lastY: e.clientY, changed: false };
    tapApplyFromEvent(e, p);
    tapUpdateUI();
  }
  function tapStrokeEnd(e) {
    const dr = tapGlow.drawing;
    if (!dr) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dr.pointerId) return;
    tapGlow.drawing = null; tapGlow.pointerId = null;
    if (dr.changed) {
      tapGlow.undo.push(dr.snap);
      if (tapGlow.undo.length > 8) tapGlow.undo.shift();
      eraser.edits++;
      eraser.edited = true;
      updateEraserDot();
      schedulePreview();
    }
    tapUpdateUI();
  }
  function tapUndoLast() {
    if (tapGlow.drawing) return;
    if (!tapGlow.undo.length) { toast(t('toast.tapNoUndo')); return; }
    const snap = tapGlow.undo.pop();
    if (eraser.editedCv) eraser.editedCv.getContext('2d').putImageData(snap, 0, 0);
    eraser.edits = Math.max(0, eraser.edits - 1);
    if (!tapGlow.undo.length && !tapGlow.baseCv && eraser.edits === 0 && !eraser.undo.length) {
      eraser.edited = false; eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0;
    }
    schedulePreview(); updateEraserDot(); tapUpdateUI();
    toast(t('toast.tapUndo'));
  }
  function tapResetAll() {
    if (!tapGlow.undo.length && !tapGlow.drawing) return;
    tapGlow.drawing = null; tapGlow.pointerId = null;
    if (tapGlow.baseCv) {
      ensureEditedFromRaw(getRawSource(), { ew: tapGlow.baseCv.width, eh: tapGlow.baseCv.height });
      const ectx = eraser.editedCv.getContext('2d');
      ectx.clearRect(0, 0, eraser.ew, eraser.eh);
      ectx.drawImage(tapGlow.baseCv, 0, 0);
      eraser.edited = true;
      eraser.edits = Math.max(1, eraser.edits - tapGlow.undo.length);
    } else {
      eraser.edited = false; eraser.editedCv = null; eraser.ew = 0; eraser.eh = 0; eraser.edits = 0; eraser.undo = [];
    }
    tapGlow.undo = [];
    schedulePreview(); updateEraserDot(); tapUpdateUI();
    toast(t('toast.tapReset'));
  }
  if (tapGlowEntry) tapGlowEntry.addEventListener('click', openTapGlow);
  if (tapGlowClose) tapGlowClose.addEventListener('click', () => closeTapGlow());
  if (tapCloseBtn) tapCloseBtn.addEventListener('click', () => closeTapGlow());
  if (tapDoneBtn) tapDoneBtn.addEventListener('click', () => closeTapGlow(t('toast.tapApplied')));
  if (tapUndoBtn) tapUndoBtn.addEventListener('click', tapUndoLast);
  if (tapResetBtn) tapResetBtn.addEventListener('click', tapResetAll);
  if (tapBrushRange) tapBrushRange.addEventListener('input', () => { tapGlow.brush = Number(tapBrushRange.value); tapUpdateUI(); });
  if (tapStrengthRange) tapStrengthRange.addEventListener('input', () => { tapGlow.strength = Number(tapStrengthRange.value); tapUpdateUI(); });

  /* ════════════════════════════ v7: 워터마크 3종 (서명 · 로고 각인 · 위치 QR) ════════════════════════════
     모두 브라우저 안(Canvas)에서만 그린다. QR도 repo 안의 로컬 라이브러리(vendor/qrcode.js)로 만들고 외부 API를 쓰지 않는다. */
  let qrMatCache = { key: '', qr: null };
  function wmQrMatrix(text) {
    if (!text) return null;
    if (qrMatCache.key === text) return qrMatCache.qr;
    try {
      const qc = window.qrcode;
      if (!qc) return null;
      if (qc.stringToBytesFuncs && qc.stringToBytesFuncs['UTF-8']) qc.stringToBytes = qc.stringToBytesFuncs['UTF-8'];
      const qr = qc(0, 'M');
      qr.addData(text, 'Byte');
      qr.make();
      qrMatCache = { key: text, qr };
      return qr;
    } catch (e) { return null; }
  }

  function parseCoordText(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(/[°]/g, ' ').replace(/\s+/g, ' ');
    if (!s) return { empty: true, lat: null, lng: null };
    const m = s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (!m) return { empty: false, lat: null, lng: null };
    const lat = Number(m[1]), lng = Number(m[2]);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return { empty: false, lat: null, lng: null };
    return { empty: false, lat, lng };
  }

  function qrPayload() {
    const q = state.wm.qr;
    if (!q || !q.on) return null;
    const label = String(q.label || '').trim();
    const hasCoords = typeof q.lat === 'number' && isFinite(q.lat) && typeof q.lng === 'number' && isFinite(q.lng);
    if (!label && !hasCoords) return null;
    const latS = hasCoords ? q.lat.toFixed(6) : '';
    const lngS = hasCoords ? q.lng.toFixed(6) : '';
    const disp = label || `${q.lat.toFixed(4)}, ${q.lng.toFixed(4)}`;
    const map = q.map === 'kakao' || q.map === 'naver' ? q.map : 'google';
    let url;
    if (map === 'kakao') {
      const kn = label || disp.replace(/[,\s]+/g, ' ').trim();
      url = hasCoords ? `https://map.kakao.com/link/map/${encodeURIComponent(kn)},${latS},${lngS}` : `https://map.kakao.com/link/search/${encodeURIComponent(label)}`;
    } else if (map === 'naver') {
      url = hasCoords ? `https://map.naver.com/p?c=${lngS},${latS},16` : `https://map.naver.com/p/search/${encodeURIComponent(label)}`;
    } else {
      url = hasCoords ? `https://www.google.com/maps?q=${latS},${lngS}` : `https://www.google.com/maps?q=${encodeURIComponent(label)}`;
    }
    return { url, label: disp, map };
  }

  /* drawStamp와 같은 식으로 오렌지 날짜 스탬프가 차지하는 사각형을 구한다 (겹침 자동 분리용) */
  function wmStampRect(L) {
    const str = stampText(state.stamp);
    if (!str) return null;
    const h = L.pw * 0.044, w = h * 0.55, gap = h * 0.17, space = h * 0.5, primeW = h * 0.2;
    let cx = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === "'") cx += primeW + gap * 0.3;
      else if (ch === ' ') cx += space;
      else cx += w + gap;
    }
    const totalW = cx - gap;
    const right = L.px + L.pw - L.pw * 0.055;
    const bottom = L.py + L.ph - L.ph * 0.05;
    return { x: right - totalW, y: bottom - h, w: totalW, h: h };
  }

  /* 모서리 배치 — 날짜 스탬프(BR) > 사용자가 고른 서명 > 위치 QR(자동) > 로고 각인(자동, 가장 작음) 순으로
     빈 모서리를 골라 서로 겹치지 않게 한다. 서명을 우하에 두면 스탬프 위로 비켜 쌓는다. */
  function wmLayoutFor(L) {
    const wm = state.wm;
    const sigText = String(wm.sig.text || '').trim();
    const sigOn = !!wm.sig.on && !!sigText;
    const qrData = qrPayload();
    const qrOn = !!(qrData && qrData.url);
    const stampRect = wmStampRect(L);
    const out = { stamp: stampRect, stampCorner: stampRect ? 'br' : '', sig: null, qr: null, logo: null };
    const used = {};
    if (stampRect) used.br = 'stamp';
    if (sigOn) {
      const c = wm.sig.pos || 'bl';
      out.sig = { corner: c, text: sigText, style: wm.sig.style, size: wm.sig.size, opacity: wm.sig.opacity };
      used[c] = used[c] ? used[c] + '+sig' : 'sig';
    }
    if (qrOn) {
      let c = ['bl', 'tl', 'tr', 'br'].find((x) => !used[x]);
      if (!c) c = 'tl';
      out.qr = { corner: c, url: qrData.url, label: qrData.label, map: qrData.map };
      used[c] = 'qr';
    }
    if (wm.logoOn) {
      const c = ['bl', 'br', 'tl', 'tr'].find((x) => !used[x]);
      if (c) { out.logo = { corner: c }; used[c] = 'logo'; }
    }
    return out;
  }

  function wmCornerPoint(corner, L, w, h, mx, my) {
    const x0 = L.px, y0 = L.py, pw = L.pw, ph = L.ph;
    if (corner === 'tl') return { x: x0 + mx, y: y0 + my };
    if (corner === 'tr') return { x: x0 + pw - mx - w, y: y0 + my };
    if (corner === 'br') return { x: x0 + pw - mx - w, y: y0 + ph - my - h };
    return { x: x0 + mx, y: y0 + ph - my - h };
  }

  /* ② 앱 기본 감성 로고 각인 — 작은 카메라 글리프 + 레트로ON '98 (반투명 크림 각인) */
  function drawWmLogo(ctx2d, L, layout, k) {
    const corner = layout.logo.corner;
    const brand = lang === 'ja' ? 'レトロON' : lang === 'en' ? 'RetroON' : '레트로ON';
    const year = "'98";
    const iconW = 28 * k, iconH = 22 * k;
    const fs = Math.max(9, 21 * k);
    const yearFs = Math.max(8, 19 * k);
    const trk = 1.1 * k;
    ctx2d.save();
    ctx2d.font = sansFont(700, fs);
    const chars = Array.from(brand);
    const bw = chars.reduce((a, ch) => a + ctx2d.measureText(ch).width, 0) + trk * Math.max(0, chars.length - 1);
    ctx2d.font = sansFont(800, yearFs);
    const yw = ctx2d.measureText(year).width;
    const gap1 = 9 * k, gap2 = 7 * k;
    const totalW = iconW + gap1 + bw + gap2 + yw;
    const mx = 56 * k;
    const cy = (corner === 'tl' || corner === 'tr') ? L.py + 76 * k : L.py + L.ph - 78 * k;
    const x = (corner === 'br' || corner === 'tr') ? L.px + L.pw - mx - totalW : L.px + mx;

    ctx2d.globalAlpha = 0.86;
    ctx2d.shadowColor = 'rgba(0,0,0,0.55)';
    ctx2d.shadowBlur = Math.max(2, 5 * k);
    ctx2d.shadowOffsetY = 1.2 * k;
    const gx = x, gy = cy - iconH * 0.5;
    ctx2d.strokeStyle = 'rgba(244,239,230,0.86)';
    ctx2d.lineWidth = Math.max(1, 1.9 * k);
    ctx2d.lineJoin = 'round';
    ctx2d.lineCap = 'round';
    roundRect(ctx2d, gx, gy + 5 * k, iconW, 17 * k, 4.5 * k); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.moveTo(gx + 7.5 * k, gy + 5.2 * k); ctx2d.lineTo(gx + 10 * k, gy + 1.6 * k); ctx2d.lineTo(gx + 17.5 * k, gy + 1.6 * k); ctx2d.lineTo(gx + 20 * k, gy + 5.2 * k); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.arc(gx + 13.5 * k, gy + 13.4 * k, 5.3 * k, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.arc(gx + 13.5 * k, gy + 13.4 * k, 2.1 * k, 0, Math.PI * 2); ctx2d.fillStyle = 'rgba(244,239,230,0.8)'; ctx2d.fill();
    ctx2d.beginPath(); ctx2d.arc(gx + 23 * k, gy + 8.4 * k, 1.4 * k, 0, Math.PI * 2); ctx2d.fillStyle = '#FF9A4C'; ctx2d.fill();

    ctx2d.font = sansFont(700, fs);
    ctx2d.textBaseline = 'middle';
    ctx2d.fillStyle = 'rgba(244,239,230,0.86)';
    drawTracked(ctx2d, brand, x + iconW + gap1, cy + 0.8 * k, trk, 'left');
    ctx2d.font = sansFont(800, yearFs);
    ctx2d.fillStyle = 'rgba(255,154,76,0.94)';
    ctx2d.textAlign = 'left';
    ctx2d.fillText(year, x + iconW + gap1 + bw + gap2, cy + 0.8 * k);
    ctx2d.restore();
    layout.logo.rect = { x: x, y: cy - iconH / 2, w: totalW, h: iconH };
  }

  /* ① 나만의 서명 워터마크 — 타자기체 / 손글씨 / 오렌지 작은 도장 */
  function drawWmSignature(ctx2d, L, layout, k) {
    const sg = layout.sig;
    const pct = clamp(Number(sg.size) || 100, 60, 160) / 100;
    const alpha = clamp(Number(sg.opacity) || 85, 20, 100) / 100;
    const mx = 58 * k;
    const p = L.px, q = L.py, pw = L.pw, ph = L.ph;
    const corner = sg.corner;
    const fontFor = (size) => {
      if (sg.style === 'script') return `700 ${Math.max(8, size)}px Gaegu,"Nanum Pen Script","Comic Sans MS",cursive`;
      if (sg.style === 'stamp') return sansFont(800, size);
      return `600 ${Math.max(8, size)}px "Courier New",Courier,"Liberation Mono","DejaVu Sans Mono",ui-monospace,monospace`;
    };
    const baseFs = sg.style === 'script' ? 48 : sg.style === 'stamp' ? 27 : 30;
    let fs = baseFs * k * pct;
    const maxW = pw * 0.52;
    ctx2d.save();
    ctx2d.font = fontFor(fs);
    const chars = Array.from(sg.text);
    const trk = sg.style === 'typewriter' ? 1.6 * k : 0;
    const measureTw = () => chars.reduce((a, ch) => a + ctx2d.measureText(ch).width, 0) + trk * Math.max(0, chars.length - 1);
    const extra = sg.style === 'stamp' ? fs * 0.55 * 2 : 0;
    const avail = Math.max(40 * k, maxW - extra);
    let tw = measureTw();
    if (tw > avail) {
      fs = Math.max(8, fs * (avail / tw));
      ctx2d.font = fontFor(fs);
      tw = measureTw();
    }
    const padX = fs * 0.55, padY = fs * 0.34;
    const boxW = sg.style === 'stamp' ? tw + padX * 2 : tw;
    const boxH = sg.style === 'stamp' ? fs + padY * 2 : fs * 1.15;
    let cy = (corner === 'tl' || corner === 'tr') ? q + 92 * k : q + ph - 92 * k;
    if (corner === 'br' && layout.stamp) cy = layout.stamp.y - 18 * k - boxH / 2;
    let cx = (corner === 'bl' || corner === 'tl') ? p + mx + boxW / 2 : p + pw - mx - boxW / 2;
    cx = clamp(cx, p + mx + boxW / 2, Math.max(p + mx + boxW / 2, p + pw - mx - boxW / 2));

    ctx2d.globalAlpha = alpha;
    ctx2d.shadowColor = 'rgba(0,0,0,0.55)';
    ctx2d.shadowBlur = Math.max(2, 5 * k);
    ctx2d.shadowOffsetY = 1.6 * k;
    ctx2d.textBaseline = 'middle';
    if (sg.style === 'stamp') {
      ctx2d.translate(cx, cy);
      ctx2d.rotate(-5 * Math.PI / 180);
      const col = '#FF8B2C';
      ctx2d.strokeStyle = col;
      ctx2d.fillStyle = col;
      ctx2d.lineWidth = Math.max(1.4, fs * 0.1);
      roundRect(ctx2d, -boxW / 2, -boxH / 2, boxW, boxH, fs * 0.3); ctx2d.stroke();
      ctx2d.lineWidth = Math.max(0.8, fs * 0.042);
      ctx2d.globalAlpha = alpha * 0.78;
      roundRect(ctx2d, -boxW / 2 + fs * 0.2, -boxH / 2 + fs * 0.2, boxW - fs * 0.4, boxH - fs * 0.4, fs * 0.18); ctx2d.stroke();
      ctx2d.globalAlpha = alpha;
      ctx2d.font = fontFor(fs);
      ctx2d.textAlign = 'center';
      ctx2d.fillText(sg.text, 0, fs * 0.06);
    } else if (sg.style === 'script') {
      ctx2d.translate(cx, cy);
      ctx2d.rotate(-3.5 * Math.PI / 180);
      ctx2d.font = fontFor(fs);
      ctx2d.fillStyle = 'rgba(255,244,224,0.96)';
      ctx2d.textAlign = 'center';
      ctx2d.fillText(sg.text, 0, fs * 0.02);
    } else {
      ctx2d.font = fontFor(fs);
      ctx2d.fillStyle = 'rgba(246,238,224,0.95)';
      drawTracked(ctx2d, sg.text, cx, cy, trk, 'center');
    }
    ctx2d.restore();
    layout.sig.rect = { x: cx - boxW / 2, y: cy - boxH / 2, w: boxW, h: boxH };
  }

  function fitEllipsis(ctx2d, text, maxW) {
    let t = String(text);
    if (ctx2d.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx2d.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  function drawMapPin(ctx2d, x, cy, size, color) {
    ctx2d.save();
    ctx2d.fillStyle = color;
    const r = size * 0.34;
    const cyc = cy - size * 0.1;
    ctx2d.beginPath();
    ctx2d.arc(x, cyc, r, Math.PI * 0.78, Math.PI * 0.22, false);
    ctx2d.lineTo(x, cy + size * 0.48);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.beginPath();
    ctx2d.arc(x, cyc, r * 0.42, 0, Math.PI * 2);
    ctx2d.fillStyle = 'rgba(255,253,248,0.96)';
    ctx2d.fill();
    ctx2d.restore();
  }

  /* ③ 감성 위치 QR 워터마크 — 흰색 반투명 폴라로이드 스티커 + 짧은 장소 라벨(핀 아이콘) */
  function drawWmQr(ctx2d, L, layout, k) {
    const qr = wmQrMatrix(layout.qr.url);
    if (!qr) { layout.qr = null; return; }
    const n = qr.getModuleCount();
    const quiet = 4;
    const total = n + quiet * 2;
    const target = 268 * k;
    let cell = Math.floor(target / total);
    const minCell = k >= 0.9 ? 4 : 2;
    if (cell < minCell) cell = minCell;
    const qSize = cell * total;
    const padTop = Math.round(10 * k), padSide = Math.round(10 * k), padBottom = Math.round(8 * k);
    const labelH = Math.round(40 * k);
    const gapLabel = Math.round(6 * k);
    const sw = qSize + padSide * 2;
    const sh = padTop + qSize + gapLabel + labelH + padBottom;
    const mx = 46 * k, my = 46 * k;
    const pos = wmCornerPoint(layout.qr.corner, L, sw, sh, mx, my);
    const x = Math.round(pos.x), y = Math.round(pos.y);
    const radius = Math.max(2, Math.round(11 * k));

    ctx2d.save();
    ctx2d.shadowColor = 'rgba(0,0,0,0.42)';
    ctx2d.shadowBlur = Math.max(3, 14 * k);
    ctx2d.shadowOffsetY = Math.max(1, 5 * k);
    ctx2d.fillStyle = 'rgba(251,248,241,0.93)';
    roundRect(ctx2d, x, y, sw, sh, radius);
    ctx2d.fill();
    ctx2d.shadowColor = 'transparent';
    ctx2d.shadowBlur = 0;
    ctx2d.shadowOffsetY = 0;
    const qx = x + padSide, qy = y + padTop;
    ctx2d.fillStyle = 'rgba(255,254,250,0.97)';
    roundRect(ctx2d, qx, qy, qSize, qSize, Math.max(1, Math.round(4 * k)));
    ctx2d.fill();
    ctx2d.fillStyle = 'rgba(16,14,12,0.98)';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx2d.fillRect(qx + (quiet + c) * cell, qy + (quiet + r) * cell, cell, cell);
      }
    }
    ctx2d.strokeStyle = 'rgba(40,32,24,0.10)';
    ctx2d.lineWidth = Math.max(0.7, 1 * k);
    roundRect(ctx2d, x + 0.5 * k, y + 0.5 * k, sw - 1 * k, sh - 1 * k, radius);
    ctx2d.stroke();
    const fs = Math.max(8, Math.round(20 * k));
    ctx2d.font = sansFont(700, fs);
    ctx2d.textBaseline = 'middle';
    const ly = qy + qSize + gapLabel + labelH / 2 + 0.5 * k;
    const pinSize = fs * 1.15;
    const gapPin = Math.max(2, 5 * k);
    const maxLabelW = sw - padSide * 2 - pinSize - gapPin;
    const label = fitEllipsis(ctx2d, layout.qr.label || '', maxLabelW);
    const lw = ctx2d.measureText(label).width;
    const totalW = pinSize + gapPin + lw;
    const lx = x + (sw - totalW) / 2;
    drawMapPin(ctx2d, lx + pinSize / 2, ly - 0.5 * k, pinSize, 'rgba(255,122,47,0.95)');
    ctx2d.fillStyle = 'rgba(42,36,30,0.93)';
    ctx2d.textAlign = 'left';
    ctx2d.fillText(label, lx + pinSize + gapPin, ly + 0.5 * k);
    ctx2d.restore();
    layout.qr.rect = { x: x, y: y, w: sw, h: sh, qx: qx, qy: qy, qSize: qSize, cell: cell, modules: n };
  }

  function publishWmData(L, layout) {
    try {
      const el = preview;
      if (!el) return;
      el.dataset.logo = layout.logo ? 'on' : 'off';
      el.dataset.logoCorner = layout.logo ? layout.logo.corner : '';
      el.dataset.sigCorner = layout.sig ? layout.sig.corner : '';
      el.dataset.sigStyle = layout.sig ? layout.sig.style : '';
      el.dataset.qrOn = layout.qr ? 'on' : 'off';
      el.dataset.qrCorner = layout.qr ? layout.qr.corner : '';
      el.dataset.qrUrl = layout.qr ? layout.qr.url : '';
      el.dataset.qrLabel = layout.qr ? layout.qr.label : '';
      el.dataset.wm = JSON.stringify({
        stamp: layout.stampCorner || '', sig: layout.sig ? layout.sig.corner : '',
        qr: layout.qr ? layout.qr.corner : '', logo: layout.logo ? layout.logo.corner : '',
      });
      const sc = L.scale || 1;
      el.dataset.qrRect = layout.qr && layout.qr.rect ? [layout.qr.rect.x, layout.qr.rect.y, layout.qr.rect.w, layout.qr.rect.h].map((v) => Math.round(v / sc)).join(',') : '';
      el.dataset.wmRects = JSON.stringify({
        stamp: layout.stamp ? [layout.stamp.x, layout.stamp.y, layout.stamp.w, layout.stamp.h].map((v) => Math.round(v / sc)) : null,
        sig: layout.sig && layout.sig.rect ? [layout.sig.rect.x, layout.sig.rect.y, layout.sig.rect.w, layout.sig.rect.h].map((v) => Math.round(v / sc)) : null,
        qr: layout.qr && layout.qr.rect ? [layout.qr.rect.x, layout.qr.rect.y, layout.qr.rect.w, layout.qr.rect.h].map((v) => Math.round(v / sc)) : null,
        logo: layout.logo && layout.logo.rect ? [layout.logo.rect.x, layout.logo.rect.y, layout.logo.rect.w, layout.logo.rect.h].map((v) => Math.round(v / sc)) : null,
      });
      if (layout.qr) document.documentElement.setAttribute('data-qr-url', layout.qr.url);
      else document.documentElement.removeAttribute('data-qr-url');
    } catch (e) { /* 무시 */ }
  }

  function drawWatermarks(ctx2d, L) {
    const k = L.pw / 1080;
    const layout = wmLayoutFor(L);
    if (layout.sig) drawWmSignature(ctx2d, L, layout, k);
    if (layout.qr) drawWmQr(ctx2d, L, layout, k);
    if (layout.logo) drawWmLogo(ctx2d, L, layout, k);
    publishWmData(L, layout);
  }

  /* ════════════════════════════ 메인 렌더 ════════════════════════════ */
  function renderScene(out, scale, opts) {
    const options = opts || {};
    const compare = options.compare !== undefined ? options.compare : state.compare;
    const L = layoutFor(state.ratio, scale);
    if (out.width !== L.W) out.width = L.W;
    if (out.height !== L.H) out.height = L.H;
    const ctx2d = out.getContext('2d');
    ctx2d.setTransform(1, 0, 0, 1, 0, 0);
    ctx2d.globalAlpha = 1;
    ctx2d.globalCompositeOperation = 'source-over';
    ctx2d.clearRect(0, 0, L.W, L.H);

    if (!compare && SPECIAL_FRAMES[state.ratio]) {
      drawSpecialFrame(ctx2d, L, getSource());
      drawWatermarks(ctx2d, L);
      return;
    }

    if (L.polaroid) drawPolaroidPaper(ctx2d, L);

    const src = compare ? getRawSource() : getSource();
    const work = ensureCanvas(workCv, L.pw, L.ph);
    const wctx = workCtx;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalAlpha = 1;
    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, L.pw, L.ph);

    if (src) {
      if (collageOn() && !compare) drawCollageWork(wctx, L.pw, L.ph);
      else drawCover(wctx, src, 0, 0, L.pw, L.ph, src.mirror);
      if (!compare) { applyGrade(wctx, L.pw, L.ph); applyYouth(wctx, L.pw, L.ph); }
    } else {
      // 사진을 아직 못 불러온 순간의 안내
      wctx.fillStyle = '#18181c';
      wctx.fillRect(0, 0, L.pw, L.ph);
      wctx.fillStyle = '#8e887d';
      wctx.font = `600 ${Math.round(L.pw * 0.045)}px Pretendard, sans-serif`;
      wctx.textAlign = 'center';
      wctx.textBaseline = 'middle';
      wctx.fillText(pick('사진을 불러오는 중…', 'Loading photo…', '写真を読み込み中…'), L.pw / 2, L.ph / 2);
    }

    ctx2d.drawImage(work, L.px, L.py);

    if (src && !compare) {
      drawBloom(ctx2d, work, L);
      drawHalation(ctx2d, work, L);
      drawLeak(ctx2d, L);
      drawVignette(ctx2d, L);
      drawGrain(ctx2d, L);
      drawStamp(ctx2d, L);
    }
    if (L.polaroid) drawPolaroidMemo(ctx2d, L);
    if (src && !compare) drawWatermarks(ctx2d, L);
  }

  function fitViewfinder() {
    const L = layoutFor(state.ratio, 1);
    const ratio = L.W / L.H;
    const stageW = stage.clientWidth || 358;
    const stageH = stage.clientHeight || 440;
    let w = stageW, h = w / ratio;
    if (h > stageH) { h = stageH; w = h * ratio; }
    vf.style.width = Math.round(w) + 'px';
    vf.style.height = Math.round(h) + 'px';
    vf.classList.toggle('is-polaroid', state.ratio === 'polaroid');
    vf.classList.toggle('is-paper', !!SPECIAL_FRAMES[state.ratio]);
  }

  let previewRaf = 0;
  function schedulePreview() {
    if (state.live) return;
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = 0;
      drawPreview();
    });
  }
  function drawPreview() {
    buildPipeline();
    const scale = state.live ? LIVE_SCALE : PREVIEW_SCALE;
    renderScene(preview, scale, null);
    fitViewfinder();
    if (eraser.open) drawMaskOverlay();
  }

  /* ════════════════════════════ UI 동기화 ════════════════════════════ */
  function setRangeFill(el) {
    const min = Number(el.min), max = Number(el.max), v = Number(el.value);
    const p = max === min ? 0 : ((v - min) / (max - min)) * 100;
    el.style.setProperty('--fill', p.toFixed(1) + '%');
  }

  function updateCompareUI() {
    compareBtn.setAttribute('aria-pressed', state.compare ? 'true' : 'false');
  }

  function updateLiveUI() {
    liveBadge.hidden = !state.live;
    sourceBtn.hidden = state.live;
    sampleDots.hidden = state.live || state.source.kind !== 'sample';
    cameraBtnLabel.textContent = state.live ? t('camera.flip') : t('camera.label');
    cameraBtn.setAttribute('aria-label', state.live ? t('camera.flipAria') : t('camera.aria'));
    shutterBtn.classList.toggle('is-live', state.live);
    shutterBtn.setAttribute('aria-label', state.live ? t('shutter.captureAria') : t('shutter.aria'));
    if (state.live) {
      shutterInner.innerHTML = '';
      shutterLabel.textContent = '';
    } else {
      shutterInner.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></svg>';
      shutterLabel.textContent = t('shutter.label');
    }
  }

  function updateSourceUI() {
    const s = state.source;
    if (s.kind === 'sample') {
      const smp = SAMPLES[s.index];
      sourceLabel.textContent = t('source.sample', s.index + 1, SAMPLES.length, sampleName(smp));
      sourceBtn.setAttribute('aria-label', t('source.nextAria'));
    } else if (s.kind === 'album') {
      sourceLabel.textContent = t('source.album');
      sourceBtn.setAttribute('aria-label', t('source.backAria'));
    } else {
      sourceLabel.textContent = t('source.captured');
      sourceBtn.setAttribute('aria-label', t('source.backAria'));
    }
    sampleDots.innerHTML = '';
    if (s.kind === 'sample') {
      sampleDots.hidden = state.live;
      SAMPLES.forEach((_, i) => {
        const d = document.createElement('i');
        if (i === s.index) d.className = 'on';
        sampleDots.appendChild(d);
      });
    } else {
      sampleDots.hidden = true;
    }
  }

  function syncStyleStrip(strip, dataKey, current) {
    if (!strip) return;
    Array.from(strip.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset[dataKey] === current;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function updateToolDots() {
    const f = currentFilter();
    const fxDirty = state.fx.grain !== f.fx.grain || state.fx.vignette !== f.fx.vignette || state.fx.bloom !== f.fx.bloom || state.fx.leak !== f.fx.leak || (state.fx.halation || 0) !== (f.fx.halation == null ? 30 : f.fx.halation);
    const grDirty = !!(state.grade.exposure || state.grade.contrast || state.grade.saturation || state.grade.temperature || state.grade.youth);
    const wmDirty = (state.wm.sig.on && !!String(state.wm.sig.text || '').trim()) || !!state.wm.qr.on || !state.wm.logoOn;
    const stampDot = state.stamp !== '98' || wmDirty;
    const frameDot = state.ratio !== '3:4' || !!state.memo.trim() || collageOn();
    const map = { fx: fxDirty, grade: grDirty, stamp: stampDot, frame: frameDot };
    toolButtons.forEach((b) => {
      const dot = b.querySelector('.tool-dot');
      if (dot) dot.hidden = !map[b.dataset.sheet];
    });
    updateEraserDot();
  }

  function syncRadioSeg(seg, attr, val) {
    if (!seg) return;
    Array.from(seg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset[attr] === val;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  /* v7 워터마크 컨트롤 상태 반영 */
  function updateWmUI() {
    const wm = state.wm;
    if (wmSigToggle) wmSigToggle.setAttribute('aria-checked', wm.sig.on ? 'true' : 'false');
    if (wmSigInput && wmSigInput.value !== wm.sig.text) wmSigInput.value = wm.sig.text;
    if (wmSigCount) wmSigCount.textContent = wm.sig.text.length + '/24';
    syncRadioSeg(wmSigStyleSeg, 'style', wm.sig.style);
    syncRadioSeg(wmSigPosSeg, 'pos', wm.sig.pos);
    if (wmSigSizeRange) { wmSigSizeRange.value = wm.sig.size; wmSigSizeVal.textContent = wm.sig.size + '%'; setRangeFill(wmSigSizeRange); }
    if (wmSigOpacityRange) { wmSigOpacityRange.value = wm.sig.opacity; wmSigOpacityVal.textContent = wm.sig.opacity + '%'; setRangeFill(wmSigOpacityRange); }
    if (wmLogoOffToggle) wmLogoOffToggle.setAttribute('aria-checked', wm.logoOn ? 'false' : 'true');
    if (wmLogoTryNote) wmLogoTryNote.textContent = logoOffTasteUsed ? t('wm.logo.used') : t('wm.logo.try');
    if (wmQrToggle) wmQrToggle.setAttribute('aria-checked', wm.qr.on ? 'true' : 'false');
    syncRadioSeg(wmQrMapSeg, 'map', wm.qr.map || 'google');
    if (wmQrLabelInput && wmQrLabelInput.value !== wm.qr.label) wmQrLabelInput.value = wm.qr.label;
    if (wmQrCoordInput && wmQrCoordInput.value !== wm.qr.coordText) wmQrCoordInput.value = wm.qr.coordText;
    if (wmQrUrlPreview) {
      const pl = qrPayload();
      if (pl && pl.url) { wmQrUrlPreview.textContent = pl.url; wmQrUrlPreview.hidden = false; }
      else { wmQrUrlPreview.textContent = ''; wmQrUrlPreview.hidden = true; }
    }
  }

  function syncUI() {
    // 필름 칩
    Array.from(filterStrip.querySelectorAll('.fchip')).forEach((b) => {
      const on = b.dataset.id === state.filterId;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 효과 슬라이더
    grainRange.value = state.fx.grain; grainVal.textContent = state.fx.grain + '%'; setRangeFill(grainRange);
    if (halationRange) {
      const hv = state.fx.halation == null ? 0 : state.fx.halation;
      halationRange.value = hv; halationVal.textContent = hv + '%'; setRangeFill(halationRange);
    }
    vignetteRange.value = state.fx.vignette; vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange);
    bloomRange.value = state.fx.bloom; bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange);
    leakVal.textContent = t('fx.leak.' + state.fx.leak);
    Array.from(leakSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.leak === state.fx.leak;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 보정 슬라이더
    youthRange.value = state.grade.youth; youthVal.textContent = state.grade.youth + '%'; setRangeFill(youthRange);
    exposureRange.value = state.grade.exposure;
    exposureVal.textContent = (state.grade.exposure / 50 >= 0 ? '+' : '') + (state.grade.exposure / 50).toFixed(2) + ' EV';
    setRangeFill(exposureRange);
    contrastRange.value = state.grade.contrast; contrastVal.textContent = (state.grade.contrast > 0 ? '+' : '') + state.grade.contrast; setRangeFill(contrastRange);
    saturationRange.value = state.grade.saturation; saturationVal.textContent = (state.grade.saturation > 0 ? '+' : '') + state.grade.saturation; setRangeFill(saturationRange);
    temperatureRange.value = state.grade.temperature; temperatureVal.textContent = (state.grade.temperature > 0 ? '+' : '') + state.grade.temperature; setRangeFill(temperatureRange);
    // 날짜
    todayDemo.textContent = todayStampString();
    Array.from(stampOpts.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.stamp === state.stamp;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // 프레임 · 에디션 · 분할
    ratioButtons.forEach((b) => {
      const on = !collageOn() && b.dataset.ratio === state.ratio;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    memoWrap.hidden = state.ratio !== 'polaroid';
    if (memoInput.value !== state.memo) memoInput.value = state.memo;
    memoCount.textContent = state.memo.length + '/24';
    newsWrap.hidden = state.ratio !== 'newspaper';
    bromideWrap.hidden = state.ratio !== 'bromide';
    magWrap.hidden = state.ratio !== 'magazine';
    cassetteWrap.hidden = state.ratio !== 'cassette';
    cinemaWrap.hidden = state.ratio !== 'cinema';
    cdWrap.hidden = state.ratio !== 'cd';
    ftabButtons.forEach((b) => {
      const on = b.dataset.ftab === state.frameTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    fgroups.forEach((g) => {
      const on = g.dataset.fgroup === state.frameTab;
      g.classList.toggle('is-active', on);
      g.hidden = !on;
    });
    // 에디션 스타일 칩 5종
    syncStyleStrip(newsStyleStrip, 'nstyle', state.news.style);
    if (newsStyleVal) newsStyleVal.textContent = t('news.style.' + (state.news.style || 'classic'));
    if (newsDecadeCtl) newsDecadeCtl.hidden = (state.news.style || 'classic') !== 'classic';
    if (newsPrintCtl) newsPrintCtl.hidden = (state.news.style || 'classic') !== 'classic';
    syncStyleStrip(cinemaStyleStrip, 'fstyle', state.cinema.style || 'classic');
    if (cinemaStyleVal) cinemaStyleVal.textContent = t('cinema.style.' + (state.cinema.style || 'classic'));
    syncStyleStrip(cdStyleStrip, 'dstyle', state.cd.style || 'winter');
    if (cdStyleVal) cdStyleVal.textContent = t('cd.style.' + (state.cd.style || 'winter'));
    // 신문
    const dc = NEWS_DECADES[state.news.decade] || NEWS_DECADES['1980'];
    newsDecadeVal.textContent = pick(dc.label, dc.labelEn || dc.label, dc.labelJa || dc.label);
    Array.from(newsDecadeSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.decade === state.news.decade;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    newsPrintVal.textContent = t(state.news.print === 'color' ? 'news.print.color' : 'news.print.mono');
    Array.from(newsPrintSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.print === state.news.print;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (newsMasthead.value !== state.news.masthead) newsMasthead.value = state.news.masthead;
    if (newsHeadline.value !== state.news.headline) newsHeadline.value = state.news.headline;
    if (newsCaption.value !== state.news.caption) newsCaption.value = state.news.caption;
    newsMastheadCount.textContent = state.news.masthead.length + '/' + (newsMasthead.maxLength || 10);
    newsHeadlineCount.textContent = state.news.headline.length + '/26';
    newsCaptionCount.textContent = state.news.caption.length + '/30';
    // 브로마이드
    bromideStyleVal.textContent = t('bromide.' + state.bromide.style);
    Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.bstyle === state.bromide.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (bromideTitle.value !== state.bromide.title) bromideTitle.value = state.bromide.title;
    if (bromideSub.value !== state.bromide.sub) bromideSub.value = state.bromide.sub;
    bromideTitleCount.textContent = state.bromide.title.length + '/14';
    bromideSubCount.textContent = state.bromide.sub.length + '/20';
    // 잡지
    magStyleVal.textContent = t('mag.' + state.magazine.style);
    Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.mstyle === state.magazine.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (magMasthead.value !== state.magazine.masthead) magMasthead.value = state.magazine.masthead;
    if (magTitle.value !== state.magazine.title) magTitle.value = state.magazine.title;
    magMastheadCount.textContent = state.magazine.masthead.length + '/10';
    magTitleCount.textContent = state.magazine.title.length + '/18';
    // 카세트
    cassetteStyleVal.textContent = t('cassette.' + state.cassette.style);
    Array.from(cassetteStyleSeg.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.cstyle === state.cassette.style;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (cassetteTitle.value !== state.cassette.title) cassetteTitle.value = state.cassette.title;
    if (cassetteArtist.value !== state.cassette.artist) cassetteArtist.value = state.cassette.artist;
    cassetteTitleCount.textContent = state.cassette.title.length + '/16';
    cassetteArtistCount.textContent = state.cassette.artist.length + '/20';
    // 극장 포스터
    if (cinemaTitle.value !== state.cinema.title) cinemaTitle.value = state.cinema.title;
    if (cinemaCast.value !== state.cinema.cast) cinemaCast.value = state.cinema.cast;
    if (cinemaCopy.value !== state.cinema.copy) cinemaCopy.value = state.cinema.copy;
    cinemaTitleCount.textContent = state.cinema.title.length + '/16';
    cinemaCastCount.textContent = state.cinema.cast.length + '/24';
    cinemaCopyCount.textContent = state.cinema.copy.length + '/28';
    // CD 라벨
    if (cdTitle.value !== state.cd.title) cdTitle.value = state.cd.title;
    if (cdLine.value !== state.cd.line) cdLine.value = state.cd.line;
    cdTitleCount.textContent = state.cd.title.length + '/18';
    cdLineCount.textContent = state.cd.line.length + '/28';
    // 분할
    Array.from(collageGrid.querySelectorAll('.cbtn')).forEach((b) => {
      const on = b.dataset.layout === state.collage.layout;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    collageName.textContent = collageLayoutName(currentCollageLayout());
    gapRange.value = state.collage.gap; gapVal.textContent = state.collage.gap + 'px'; setRangeFill(gapRange);
    radiusRange.value = state.collage.radius; radiusVal.textContent = state.collage.radius + 'px'; setRangeFill(radiusRange);
    Array.from(borderSwatches.querySelectorAll('button')).forEach((b) => {
      const on = b.dataset.color === state.collage.color;
      b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    borderColorVal.textContent = t('border.' + (BORDER_VAL_KEY[state.collage.color] || 'white'));
    // 타임머신 탭(티저) — 시트를 조금 더 열어 화보 6장과 안내 카드가 한눈에 보이게
    const tmTab = sheetOpen && state.frameTab === 'timemachine';
    sheet.classList.toggle('tm-tab', tmTab);
    app.classList.toggle('tm-tab', tmTab);
    // 형식
    formatBtn.textContent = state.format.toUpperCase();
    updateWmUI();
    updateToolDots();
    updateCompareUI();
  }

  /* ════════════════════════════ 필름 필터 ════════════════════════════ */
  function buildFilters() {
    filterStrip.innerHTML = '';
    let sepAdded = false;
    FILTERS.forEach((f) => {
      if (f.pro && !sepAdded) {
        sepAdded = true;
        const sep = document.createElement('span');
        sep.className = 'fsep';
        sep.textContent = 'PRO';
        sep.setAttribute('aria-hidden', 'true');
        filterStrip.appendChild(sep);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip';
      b.dataset.id = f.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', f.id === state.filterId ? 'true' : 'false');
      const nm = filterName(f);
      b.setAttribute('aria-label', t('filter.aria', nm, f.pro));
      b.style.setProperty('--s1', f.sw[0]);
      b.style.setProperty('--s2', f.sw[1]);
      b.style.setProperty('--s3', f.sw[2]);
      b.innerHTML = `<span class="fsw" aria-hidden="true"></span><span class="fn">${nm}</span>${f.pro ? '<span class="pro" aria-hidden="true">PRO</span>' : ''}`;
      b.addEventListener('click', () => selectFilter(f.id, true));
      filterStrip.appendChild(b);
    });
  }

  function applyFilterDefaults(f) {
    state.fx = { grain: f.fx.grain, leak: f.fx.leak, vignette: f.fx.vignette, bloom: f.fx.bloom, halation: f.fx.halation == null ? 30 : f.fx.halation };
    state.leakSide = f.fx.leak === 'random' ? randomLeakSide('') : f.fx.leak;
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 };
  }

  function selectFilter(id, scroll) {
    const f = FILTERS.find((x) => x.id === id);
    if (!f) return;
    state.filterId = id;
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    applyFilterDefaults(f);
    syncUI();
    if (scroll) {
      const chip = filterStrip.querySelector(`.fchip[data-id="${id}"]`);
      if (chip && chip.scrollIntoView) {
        try { chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) { chip.scrollIntoView(); }
      }
    }
    schedulePreview();
  }

  /* ════════════════════════════ 바텀시트 ════════════════════════════ */
  let sheetOpen = false;
  let activeTab = 'fx';

  function switchTab(tab) {
    const tb = tab || 'fx';
    activeTab = tb;
    sheetTitle.textContent = t('sheet.' + tb) === ('sheet.' + tb) ? t('sheet.default') : t('sheet.' + tb);
    stabButtons.forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panelEls.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tab));
    if (sheet) sheet.classList.toggle('stamp-tab', tab === 'stamp');
    if (app) app.classList.toggle('stamp-tab', tab === 'stamp');
    if (sheetBody) sheetBody.scrollTop = 0;
    // 보정(편집·핀치 줌) 탭에서는 스테이지를 직접 만질 수 있게 배경 레이어가 포인터를 통과시킨다
    if (sheetBackdrop) sheetBackdrop.classList.toggle('pass-stage', tab === 'grade');
    applyZoomTransform();
  }

  function openSheet(tab) {
    if (tapGlow.open) closeTapGlow();
    closeEraser();
    closeRoll();
    switchTab(tab || 'fx');
    app.classList.add('sheet-open');
    sheet.hidden = false;
    sheetBackdrop.hidden = false;
    sheetOpen = true;
    requestAnimationFrame(() => fitViewfinder());
    applyZoomTransform();
  }
  function closeSheet() {
    if (!sheetOpen) return;
    sheet.hidden = true;
    sheetBackdrop.hidden = true;
    sheetOpen = false;
    app.classList.remove('sheet-open');
    sheet.classList.remove('tm-tab');
    app.classList.remove('tm-tab');
    sheet.classList.remove('stamp-tab');
    app.classList.remove('stamp-tab');
    requestAnimationFrame(() => fitViewfinder());
    applyZoomTransform();
  }

  toolButtons.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.sheet === 'frame') {
      state.frameTab = SPECIAL_FRAMES[state.ratio] ? 'edition' : (collageOn() ? 'collage' : 'basic');
      syncUI();
    }
    openSheet(b.dataset.sheet);
  }));
  stabButtons.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  sheetClose.addEventListener('click', closeSheet);
  sheetBackdrop.addEventListener('click', closeSheet);

  /* ════════════════════════════ 효과·보정 컨트롤 ════════════════════════════ */
  grainRange.addEventListener('input', () => { state.fx.grain = Number(grainRange.value); grainVal.textContent = state.fx.grain + '%'; setRangeFill(grainRange); updateToolDots(); schedulePreview(); });
  if (halationRange) halationRange.addEventListener('input', () => { state.fx.halation = Number(halationRange.value); halationVal.textContent = state.fx.halation + '%'; setRangeFill(halationRange); updateToolDots(); schedulePreview(); });
  vignetteRange.addEventListener('input', () => { state.fx.vignette = Number(vignetteRange.value); vignetteVal.textContent = state.fx.vignette + '%'; setRangeFill(vignetteRange); updateToolDots(); schedulePreview(); });
  bloomRange.addEventListener('input', () => { state.fx.bloom = Number(bloomRange.value); bloomVal.textContent = state.fx.bloom + '%'; setRangeFill(bloomRange); updateToolDots(); schedulePreview(); });

  Array.from(leakSeg.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      const v = b.dataset.leak;
      state.fx.leak = v;
      if (v === 'random') state.leakSide = randomLeakSide(state.leakSide);
      else state.leakSide = v;
      syncUI();
      schedulePreview();
    });
  });

  exposureRange.addEventListener('input', () => { state.grade.exposure = Number(exposureRange.value); exposureVal.textContent = (state.grade.exposure / 50 >= 0 ? '+' : '') + (state.grade.exposure / 50).toFixed(2) + ' EV'; setRangeFill(exposureRange); updateToolDots(); schedulePreview(); });
  contrastRange.addEventListener('input', () => { state.grade.contrast = Number(contrastRange.value); contrastVal.textContent = (state.grade.contrast > 0 ? '+' : '') + state.grade.contrast; setRangeFill(contrastRange); updateToolDots(); schedulePreview(); });
  saturationRange.addEventListener('input', () => { state.grade.saturation = Number(saturationRange.value); saturationVal.textContent = (state.grade.saturation > 0 ? '+' : '') + state.grade.saturation; setRangeFill(saturationRange); updateToolDots(); schedulePreview(); });
  temperatureRange.addEventListener('input', () => { state.grade.temperature = Number(temperatureRange.value); temperatureVal.textContent = (state.grade.temperature > 0 ? '+' : '') + state.grade.temperature; setRangeFill(temperatureRange); updateToolDots(); schedulePreview(); });

  resetGrade.addEventListener('click', () => {
    state.grade = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, youth: 0 };
    syncUI();
    schedulePreview();
  });
  youthRange.addEventListener('input', () => {
    state.grade.youth = Number(youthRange.value);
    youthVal.textContent = state.grade.youth + '%';
    setRangeFill(youthRange);
    updateToolDots();
    schedulePreview();
  });

  Array.from(stampOpts.querySelectorAll('button')).forEach((b) => {
    b.addEventListener('click', () => {
      state.stamp = b.dataset.stamp;
      savePrefs();
      syncUI();
      schedulePreview();
    });
  });

  /* ── v7 워터마크 3종 컨트롤 (서명 · 로고 각인 · 위치 QR) ── */
  function wmRefresh(save) {
    if (save) savePrefs();
    updateWmUI();
    updateToolDots();
    schedulePreview();
  }
  if (wmSigInput) wmSigInput.addEventListener('input', () => {
    const v = wmSigInput.value.slice(0, 24);
    state.wm.sig.text = v;
    state.wm.sig.on = !!v.trim();
    if (wmSigToggle) wmSigToggle.setAttribute('aria-checked', state.wm.sig.on ? 'true' : 'false');
    if (wmSigCount) wmSigCount.textContent = v.length + '/24';
    savePrefs();
    updateToolDots();
    schedulePreview();
  });
  if (wmSigToggle) wmSigToggle.addEventListener('click', () => {
    if (state.wm.sig.on) {
      state.wm.sig.on = false;
      wmRefresh(true);
      toast(t('toast.sigOff'));
    } else {
      if (!String(state.wm.sig.text || '').trim()) {
        toast(t('toast.sigEmpty'));
        try { wmSigInput.focus(); } catch (e) { /* 무시 */ }
        return;
      }
      state.wm.sig.on = true;
      wmRefresh(true);
      toast(t('toast.sigOn'));
    }
  });
  if (wmSigStyleSeg) Array.from(wmSigStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.wm.sig.style = b.dataset.style || 'typewriter';
    wmRefresh(true);
  }));
  if (wmSigPosSeg) Array.from(wmSigPosSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.wm.sig.pos = b.dataset.pos || 'bl';
    wmRefresh(true);
  }));
  if (wmSigSizeRange) wmSigSizeRange.addEventListener('input', () => {
    state.wm.sig.size = clamp(Number(wmSigSizeRange.value) || 100, 60, 160);
    if (wmSigSizeVal) wmSigSizeVal.textContent = state.wm.sig.size + '%';
    setRangeFill(wmSigSizeRange);
    wmRefresh(true);
  });
  if (wmSigOpacityRange) wmSigOpacityRange.addEventListener('input', () => {
    state.wm.sig.opacity = clamp(Number(wmSigOpacityRange.value) || 85, 20, 100);
    if (wmSigOpacityVal) wmSigOpacityVal.textContent = state.wm.sig.opacity + '%';
    setRangeFill(wmSigOpacityRange);
    wmRefresh(true);
  });

  /* ② 로고 각인 끄기 — 기본 ON, 끄기는 PRO 혜택(맛보기 1장) */
  if (wmLogoOffToggle) wmLogoOffToggle.addEventListener('click', () => {
    if (!state.wm.logoOn) {
      state.wm.logoOn = true;
      updateWmUI(); updateToolDots(); schedulePreview();
      return;
    }
    if (logoOffTasteUsed) {
      openProModal(null, 'logo');
      toast(t('toast.logoPro'), 3200);
      return;
    }
    state.wm.logoOn = false;
    updateWmUI(); updateToolDots(); schedulePreview();
    toast(t('toast.logoTaste'), 3200);
  });

  /* ③ 위치 QR — 기본 OFF · 장소명/좌표 직접 입력 또는 GPS */
  function qrHasData() {
    const qr = state.wm.qr;
    return !!(String(qr.label || '').trim() || (typeof qr.lat === 'number' && typeof qr.lng === 'number' && isFinite(qr.lat) && isFinite(qr.lng)));
  }
  function qrMapName(map) { return t('wm.qr.map.' + (map === 'kakao' || map === 'naver' ? map : 'google')); }
  function qrApplyFromInputs() {
    const qr = state.wm.qr;
    qr.label = wmQrLabelInput ? wmQrLabelInput.value.slice(0, 20) : '';
    const rawCoord = wmQrCoordInput ? wmQrCoordInput.value.slice(0, 24) : '';
    qr.coordText = rawCoord;
    const pc = parseCoordText(rawCoord);
    qr.lat = pc.lat;
    qr.lng = pc.lng;
    if (qr.on && !qrHasData()) qr.on = false;
    updateWmUI();
    updateToolDots();
    schedulePreview();
  }
  if (wmQrLabelInput) wmQrLabelInput.addEventListener('input', qrApplyFromInputs);
  if (wmQrCoordInput) wmQrCoordInput.addEventListener('input', qrApplyFromInputs);
  if (wmQrToggle) wmQrToggle.addEventListener('click', () => {
    const qr = state.wm.qr;
    if (qr.on) {
      qr.on = false;
      updateWmUI(); updateToolDots(); schedulePreview();
      toast(t('toast.qrOff'));
      return;
    }
    if (!qrHasData()) {
      const pc = parseCoordText(qr.coordText || '');
      toast((!pc.empty && pc.lat === null) ? t('toast.qrBadCoord') : t('toast.qrNeed'), 3200);
      return;
    }
    qr.on = true;
    updateWmUI(); updateToolDots(); schedulePreview();
    toast(t('toast.qrOn', qrMapName(qr.map || 'google')), 3000);
  });
  if (wmQrMapSeg) Array.from(wmQrMapSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.map;
    state.wm.qr.map = (m === 'kakao' || m === 'naver') ? m : 'google';
    updateWmUI(); updateToolDots(); schedulePreview();
  }));
  if (wmQrGpsBtn) wmQrGpsBtn.addEventListener('click', () => {
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) {
      toast(t('toast.qrGpsUnsupported'), 3200);
      return;
    }
    wmQrGpsBtn.disabled = true;
    const done = () => { try { wmQrGpsBtn.disabled = false; } catch (e) { /* 무시 */ } };
    try {
      navigator.geolocation.getCurrentPosition((pos) => {
        done();
        const c = pos && pos.coords;
        if (!c || !isFinite(c.latitude) || !isFinite(c.longitude)) { toast(t('toast.qrGpsFail'), 3200); return; }
        const qr = state.wm.qr;
        qr.lat = Number(c.latitude);
        qr.lng = Number(c.longitude);
        qr.coordText = qr.lat.toFixed(5) + ', ' + qr.lng.toFixed(5);
        qr.on = true;
        updateWmUI(); updateToolDots(); schedulePreview();
        toast(t('toast.qrGpsOn'), 3200);
      }, (err) => {
        done();
        const denied = err && err.code === 1;
        toast(denied ? t('toast.qrGpsDenied') : t('toast.qrGpsFail'), 3600);
      }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 });
    } catch (e) { done(); toast(t('toast.qrGpsFail'), 3200); }
  });

  /* 프레임 컨트롤은 아래 '에디션·분할 컨트롤'에서 배선한다 */

  memoInput.addEventListener('input', () => {
    state.memo = memoInput.value.slice(0, 24);
    memoCount.textContent = state.memo.length + '/24';
    savePrefs();
    updateToolDots();
    schedulePreview();
  });

  /* ════════════════════════════ 에디션 · 분할 컨트롤 ════════════════════════════ */
  function selectRatio(r) {
    if (!BASE_DIMS[r]) return;
    state.ratio = r;
    state.collage.layout = 'full';
    if (state.ratio === 'polaroid') state.frameTab = 'basic';
    if (zoom.z !== 1) resetZoom();
    savePrefs();
    updateSourceUI();
    syncUI();
    fitViewfinder();
    schedulePreview();
  }
  function bindStyleStrip(strip, dataKey, edition, field) {
    if (!strip) return;
    Array.from(strip.querySelectorAll('button')).forEach((b) => {
      b.addEventListener('click', () => {
        const st = b.dataset[dataKey];
        if (!st) return;
        state[edition][field] = st;
        applyStylePresets(edition, st);
        savePrefs();
        syncUI();
        schedulePreview();
      });
    });
  }
  bindStyleStrip(newsStyleStrip, 'nstyle', 'news', 'style');
  bindStyleStrip(bromideStyleSeg, 'bstyle', 'bromide', 'style');
  bindStyleStrip(magStyleSeg, 'mstyle', 'magazine', 'style');
  bindStyleStrip(cassetteStyleSeg, 'cstyle', 'cassette', 'style');
  bindStyleStrip(cinemaStyleStrip, 'fstyle', 'cinema', 'style');
  bindStyleStrip(cdStyleStrip, 'dstyle', 'cd', 'style');
  ratioButtons.forEach((b) => b.addEventListener('click', () => selectRatio(b.dataset.ratio)));
  ftabButtons.forEach((b) => b.addEventListener('click', () => {
    state.frameTab = b.dataset.ftab;   // 타임머신 탭은 티저 화면만 바꾸고 메인 사진·프레임은 그대로 둔다
    syncUI();
    requestAnimationFrame(() => fitViewfinder());
  }));

  function onTextInput(el, getter, setter, counter, max) {
    el.addEventListener('input', () => {
      const lim = el.hasAttribute('data-max-ko') ? (el.maxLength || max) : max;
      const v = el.value.slice(0, lim);
      setter(v);
      if (counter) counter.textContent = v.length + '/' + lim;
      savePrefs();
      updateToolDots();
      schedulePreview();
    });
  }
  Array.from(newsDecadeSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.news.decade = b.dataset.decade; savePrefs(); syncUI(); schedulePreview(); }));
  Array.from(newsPrintSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.news.print = b.dataset.print; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(newsMasthead, null, (v) => { state.news.masthead = v; }, newsMastheadCount, 10);
  onTextInput(newsHeadline, null, (v) => { state.news.headline = v; }, newsHeadlineCount, 26);
  onTextInput(newsCaption, null, (v) => { state.news.caption = v; }, newsCaptionCount, 30);
  Array.from(newsHeadlineChips.querySelectorAll('button')).forEach((b, i) => b.addEventListener('click', () => {
    const chip = NEWS_CHIPS[i];
    state.news.headline = chip ? chip.hl[lang] : b.dataset.hl;
    state.news.sub = chip ? chip.sub[lang] : (b.dataset.sub || state.news.sub);
    savePrefs(); syncUI(); schedulePreview();
  }));

  Array.from(bromideStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.bromide.style = b.dataset.bstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(bromideTitle, null, (v) => { state.bromide.title = v; }, bromideTitleCount, 14);
  onTextInput(bromideSub, null, (v) => { state.bromide.sub = v; }, bromideSubCount, 20);

  Array.from(magStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.magazine.style = b.dataset.mstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(magMasthead, null, (v) => { state.magazine.masthead = v; }, magMastheadCount, 10);
  onTextInput(magTitle, null, (v) => { state.magazine.title = v; }, magTitleCount, 18);
  Array.from(magTitleChips.querySelectorAll('button')).forEach((b, i) => b.addEventListener('click', () => {
    const chip = MAG_CHIPS[i];
    state.magazine.title = chip ? chip[lang] : b.dataset.mt;
    savePrefs(); syncUI(); schedulePreview();
  }));

  Array.from(cassetteStyleSeg.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => { state.cassette.style = b.dataset.cstyle; savePrefs(); syncUI(); schedulePreview(); }));
  onTextInput(cassetteTitle, null, (v) => { state.cassette.title = v; }, cassetteTitleCount, 16);
  onTextInput(cassetteArtist, null, (v) => { state.cassette.artist = v; }, cassetteArtistCount, 20);

  onTextInput(cinemaTitle, null, (v) => { state.cinema.title = v; }, cinemaTitleCount, 16);
  onTextInput(cinemaCast, null, (v) => { state.cinema.cast = v; }, cinemaCastCount, 24);
  onTextInput(cinemaCopy, null, (v) => { state.cinema.copy = v; }, cinemaCopyCount, 28);

  onTextInput(cdTitle, null, (v) => { state.cd.title = v; }, cdTitleCount, 18);
  onTextInput(cdLine, null, (v) => { state.cd.line = v; }, cdLineCount, 28);

  function buildCollageGrid() {
    collageGrid.innerHTML = '';
    COLLAGE_LAYOUTS.forEach((lay) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cbtn'; b.dataset.layout = lay.id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', lay.id === state.collage.layout ? 'true' : 'false');
      const lnm = collageLayoutName(lay);
      b.setAttribute('aria-label', lnm); b.title = lnm;
      const S = 40, pad = 2.4;
      const polys = lay.cells.map((poly) => {
        const pts = poly.map(([u, v]) => `${(pad + u * (S - pad * 2)).toFixed(1)},${(pad + v * (S - pad * 2)).toFixed(1)}`).join(' ');
        return `<polygon class="cp" points="${pts}"/>`;
      }).join('');
      b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${polys}</svg>`;
      b.addEventListener('click', () => selectCollageLayout(lay.id));
      collageGrid.appendChild(b);
    });
  }
  function selectCollageLayout(id) {
    const lay = COLLAGE_LAYOUTS.find((l) => l.id === id);
    if (!lay) return;
    if (id === 'full') {
      state.collage.layout = 'full';
    } else {
      state.collage.layout = id;
      if (state.ratio !== '3:4' && state.ratio !== '1:1') state.ratio = '3:4';
    }
    savePrefs();
    syncUI();
    fitViewfinder();
    schedulePreview();
  }
  gapRange.addEventListener('input', () => { state.collage.gap = Number(gapRange.value); gapVal.textContent = state.collage.gap + 'px'; setRangeFill(gapRange); updateToolDots(); schedulePreview(); });
  radiusRange.addEventListener('input', () => { state.collage.radius = Number(radiusRange.value); radiusVal.textContent = state.collage.radius + 'px'; setRangeFill(radiusRange); schedulePreview(); });
  Array.from(borderSwatches.querySelectorAll('button')).forEach((b) => b.addEventListener('click', () => {
    state.collage.color = b.dataset.color;
    syncUI(); schedulePreview();
  }));

  /* ── 타임머신 (PRO AI · 준비 중 티저 — 누르면 안내 토스트만) ── */
  function tmSoon() { toast(t('toast.tmSoon')); }

  function buildTmGrid() {
    tmGrid.innerHTML = '';
    TM_SCENES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tm-btn'; b.dataset.tm = s.id;
      const nm = tmSceneName(s);
      b.setAttribute('aria-label', t('tm.soonAria', nm)); b.title = nm;
      const im = document.createElement('img');
      im.src = s.src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      const sp = document.createElement('span'); sp.textContent = nm;
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener('click', tmSoon);
      tmGrid.appendChild(b);
    });
  }

  if (tmCard) tmCard.addEventListener('click', tmSoon);
  if (comicCard) comicCard.addEventListener('click', () => { toast(t('toast.comicSoon')); });

  // 콜라주 칸 탭 → 그 칸 사진 교체
  preview.addEventListener('click', (e) => {
    if (!collageOn() || eraser.open || state.live) return;
    if (state.ratio !== '3:4' && state.ratio !== '1:1') return;
    const rect = preview.getBoundingClientRect();
    const L = layoutFor(state.ratio, PREVIEW_SCALE);
    const cx = (e.clientX - rect.left) * (preview.width / rect.width);
    const cy = (e.clientY - rect.top) * (preview.height / rect.height);
    const u = (cx - L.px) / L.pw, v = (cy - L.py) / L.ph;
    if (u < 0 || v < 0 || u > 1 || v > 1) return;
    const layout = currentCollageLayout();
    let hit = -1;
    layout.cells.forEach((poly, i) => { if (hit < 0 && pointInPoly(u, v, poly)) hit = i; });
    if (hit < 0) return;
    pendingCollageCell = hit;
    collageInput.click();
  });
  collageInput.addEventListener('change', async () => {
    const file = collageInput.files && collageInput.files[0];
    collageInput.value = '';
    const cellIdx = pendingCollageCell;
    pendingCollageCell = -1;
    if (!file || cellIdx < 0) return;
    if (file.type && !file.type.startsWith('image/')) { toast(t('toast.onlyImages')); return; }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('load')); img.src = url; });
      state.collage.custom[cellIdx] = { el: img, w: img.naturalWidth, h: img.naturalHeight };
      schedulePreview();
      toast(t('toast.collageReplaced', cellIdx + 1));
    } catch (err) {
      toast(t('toast.openFailed'));
    }
  });

  /* ════════════════════════════ 비교(원본 ↔ 보정) ════════════════════════════ */
  let cmpActive = false, cmpDownAt = 0, cmpPrev = false;
  compareBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    cmpActive = true;
    cmpDownAt = performance.now();
    cmpPrev = state.compare;
    state.compare = !state.compare;
    updateCompareUI();
    schedulePreview();
  });
  const endCompare = () => {
    if (!cmpActive) return;
    cmpActive = false;
    const dt = performance.now() - cmpDownAt;
    if (dt >= 320) { state.compare = cmpPrev; }   // 꾹 누르기 = 누르는 동안만 반대쪽 보기
    updateCompareUI();
    schedulePreview();
  };
  compareBtn.addEventListener('pointerup', endCompare);
  compareBtn.addEventListener('pointercancel', endCompare);
  compareBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  compareBtn.addEventListener('click', (e) => {
    if (e.detail === 0) {  // 키보드(Enter/Space)로 눌렀을 때
      toggleCompare();
    }
  });
  function toggleCompare() {
    state.compare = !state.compare;
    updateCompareUI();
    schedulePreview();
  }

  /* ════════════════════════════ 소스 전환 ════════════════════════════ */
  function cycleSource() {
    if (state.source.kind === 'sample') {
      state.source = { kind: 'sample', index: (state.source.index + 1) % SAMPLES.length };
    } else {
      state.source = { kind: 'sample', index: 0 };
    }
    if (state.live) stopCamera(false);
    resetEraseEdits(false);
    updateSourceUI();
    updateLiveUI();
    allSamplesReady().then(() => drawPreview());
    toast(t('toast.sampleChanged'));
  }
  sourceBtn.addEventListener('click', cycleSource);

  albumBtn.addEventListener('click', () => {
    if (state.live) stopCamera(false);
    fileInput.click();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      toast(t('toast.onlyImages'));
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('load'));
        img.src = url;
      });
      state.source = { kind: 'album', img, name: file.name || t('source.album') };
      resetEraseEdits(false);
      updateSourceUI();
      drawPreview();
      toast(t('toast.albumLoaded'));
    } catch (e) {
      toast(t('toast.openFailed'));
    }
  });

  /* ════════════════════════════ 카메라 ════════════════════════════ */
  let stream = null;
  let liveRaf = 0, liveLast = 0;

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast(t('toast.cameraUnsupported'));
      return;
    }
    try {
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facing === 'user' ? 'user' : { ideal: 'environment' }, width: { ideal: 1440 }, height: { ideal: 1440 } },
        audio: false,
      });
      video.srcObject = stream;
      try { await video.play(); } catch (e) { /* 자동 재생이 막혀도 다음 단계에서 처리 */ }
      state.live = true;
      state.compare = false;
      updateCompareUI();
      updateLiveUI();
      fitViewfinder();
      liveLast = 0;
      cancelAnimationFrame(liveRaf);
      liveRaf = requestAnimationFrame(liveTick);
    } catch (err) {
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      state.live = false;
      updateLiveUI();
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      toast(denied ? t('toast.cameraDenied') : t('toast.cameraFailed'), 3400);
    }
  }

  function stopCamera(restore) {
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    try { video.pause(); } catch (e) { /* 무시 */ }
    video.srcObject = null;
    state.live = false;
    cancelAnimationFrame(liveRaf);
    liveRaf = 0;
    updateLiveUI();
    updateSourceUI();
    if (restore !== false) { fitViewfinder(); schedulePreview(); }
  }

  function liveTick(t) {
    if (!state.live) return;
    if (t - liveLast >= 44) {
      liveLast = t;
      if (video.readyState >= 2) {
        buildPipeline();
        renderScene(preview, LIVE_SCALE, null);
      }
    }
    liveRaf = requestAnimationFrame(liveTick);
  }

  function captureFrame() {
    if (!state.live || !video.videoWidth) { toast(t('toast.cameraNotReady')); return; }
    const L = layoutFor(state.ratio, 1);
    const c = makeCanvas();
    c.width = L.pw;
    c.height = L.ph;
    const cx = c.getContext('2d');
    drawCover(cx, { el: video, w: video.videoWidth, h: video.videoHeight }, 0, 0, c.width, c.height, state.facing === 'user');
    stopCamera(false);
    state.source = { kind: 'captured', canvas: c };
    resetEraseEdits(false);
    playShutterSound();
    updateSourceUI();
    flash();
    drawPreview();
    toast(t('toast.captured'));
  }

  cameraBtn.addEventListener('click', () => {
    if (state.live) {
      state.facing = state.facing === 'user' ? 'environment' : 'user';
      startCamera();
    } else {
      startCamera();
    }
  });
  liveClose.addEventListener('click', () => {
    stopCamera(true);
    toast(t('toast.cameraOff'));
  });

  /* ════════════════════════════ 저장 & PRO ════════════════════════════ */
  /* 매직 넘버 검증: JPG = FF D8 FF, PNG = 89 50 4E 47 0D 0A 1A 0A */
  function bytesMatchMagic(b, mime) {
    if (!b || b.length < 8) return false;
    if (mime === 'image/png') {
      return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47 && b[4] === 0x0D && b[5] === 0x0A && b[6] === 0x1A && b[7] === 0x0A;
    }
    return b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
  }
  function dataUrlToBytes(dataUrl) {
    const i = dataUrl.indexOf(',');
    if (i < 0) return null;
    const bin = atob(dataUrl.slice(i + 1));
    const arr = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    return arr;
  }
  function bytesToDataUrl(bytes, mime) {
    let s = '';
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return `data:${mime};base64,` + btoa(s);
  }

  /* Canvas → 실제 바이트. JPG/PNG 매직 넘버까지 확인하고 MIME을 명시한 Blob을 만든다.
     (toBlob이 빈 파일·다른 형식을 내면 toDataURL 경로로 폴백) */
  async function encodeCanvas(canvas, mime, q) {
    const type = mime === 'image/png' ? 'image/png' : 'image/jpeg';
    let bytes = null;
    if (typeof canvas.toBlob === 'function') {
      try {
        const b = await new Promise((resolve) => {
          let done = false;
          const fin = (v) => { if (!done) { done = true; resolve(v); } };
          try { canvas.toBlob((bb) => fin(bb), type, q); } catch (e) { fin(null); }
          setTimeout(() => fin(null), 5000);
        });
        if (b && b.size > 0) bytes = new Uint8Array(await b.arrayBuffer());
      } catch (e) { bytes = null; }
    }
    if (!bytes || !bytesMatchMagic(bytes, type)) {
      try { bytes = dataUrlToBytes(canvas.toDataURL(type, q)); } catch (e) { bytes = null; }
    }
    if (!bytes || !bytesMatchMagic(bytes, type)) return null;
    const blob = new Blob([bytes], { type });
    const dataUrl = bytesToDataUrl(bytes, type);
    return { blob, bytes, dataUrl, type, ext: type === 'image/png' ? 'png' : 'jpg' };
  }

  function stampForFile(d) {
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    // 안드로이드 다운로드 매니저가 파일을 다 받을 때까지 blob URL을 유지한다 (즉시 revoke 금지 → 0바이트/깨진 파일 방지)
    setTimeout(() => {
      try { a.remove(); } catch (e) { /* 무시 */ }
      URL.revokeObjectURL(url);
    }, 60000);
  }

  /* blob: 다운로드가 막히는 인앱 웹뷰용 data: URL 다운로드 폴백 */
  function triggerDataUrlDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { a.remove(); } catch (e) { /* 무시 */ } }, 2000);
  }

  /* ── 저장 완료 미리보기 모달: 길게 눌러 저장 · 공유하기 ── */
  let savedInfo = null;
  function openSavedModal(enc, filename, w, h) {
    savedInfo = { dataUrl: enc.dataUrl, blob: enc.blob, filename, mime: enc.type };
    if (savedImg) savedImg.src = enc.dataUrl;
    if (savedMeta) savedMeta.textContent = `${enc.ext.toUpperCase()} · ${w}×${h} · ${(enc.blob.size / 1024).toFixed(0)}KB · ${filename}`;
    if (savedBackdrop) savedBackdrop.hidden = false;
  }
  function closeSaved() { if (savedBackdrop) savedBackdrop.hidden = true; }
  if (savedClose) savedClose.addEventListener('click', closeSaved);
  if (savedBackdrop) savedBackdrop.addEventListener('click', (e) => { if (e.target === savedBackdrop) closeSaved(); });
  if (savedDownload) savedDownload.addEventListener('click', () => {
    if (!savedInfo) return;
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua) && savedInfo.dataUrl) triggerDataUrlDownload(savedInfo.dataUrl, savedInfo.filename);
    else triggerDownload(savedInfo.blob, savedInfo.filename);
    toast(t('toast.savedAgain'), 3200);
  });
  if (savedShare) savedShare.addEventListener('click', async () => {
    if (!savedInfo) return;
    try {
      const file = new File([savedInfo.blob], savedInfo.filename, { type: savedInfo.mime });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: t('toast.shareTitle') });
        toast(t('toast.shareOpened'), 3200);
      } else {
        toast(t('toast.shareUnsupported'), 3800);
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast(t('toast.shareFailed'), 3600);
    }
  });

  async function handleShutter() {
    shutterKick();
    if (state.live) { captureFrame(); return; }
    if (state.compare) { state.compare = false; updateCompareUI(); schedulePreview(); }
    const f = currentFilter();
    if (f.pro) {
      if (!proTasteUsed) {
        setTasteUsed(true);
        await doSave(f, true);
      } else {
        openProModal(f);
      }
      return;
    }
    await doSave(f, false);
  }
  shutterBtn.addEventListener('click', handleShutter);

  async function doSave(filter, isTaste) {
    shutterBtn.classList.remove('is-saving');
    void shutterBtn.offsetWidth;
    shutterBtn.classList.add('is-saving');
    playShutterSound();
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* 무시 */ }

    const out = makeCanvas();
    noiseIdx = (noiseIdx + 1) % noiseTiles.length;
    renderScene(out, 1, { compare: false });
    const logoOffSaved = !state.wm.logoOn;

    const isPng = state.format === 'png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const enc = await encodeCanvas(out, mime, isPng ? undefined : 0.93);
    if (!enc) { toast(t('toast.saveFailed')); return; }
    const blob = enc.blob;

    const now = new Date();
    const filename = `retroon_${stampForFile(now)}.${enc.ext}`;   // 특수문자·한글·공백 없는 고정 파일명
    triggerDownload(blob, filename);

    // 필름롤 썸네일
    const tw = 320;
    const th = makeCanvas();
    th.width = tw;
    th.height = Math.max(1, Math.round(tw * out.height / out.width));
    const tx = th.getContext('2d');
    tx.imageSmoothingEnabled = true;
    tx.imageSmoothingQuality = 'high';
    tx.drawImage(out, 0, 0, th.width, th.height);
    let thumb = '';
    try { thumb = th.toDataURL('image/jpeg', 0.8); } catch (e) { thumb = ''; }

    const item = {
      id: String(now.getTime()) + '-' + Math.floor(Math.random() * 1e5),
      blob,
      thumb,
      w: out.width,
      h: out.height,
      filterId: filter.id,
      filterName: filterName(filter),
      ratio: state.ratio,
      memo: state.ratio === 'polaroid' ? state.memo.trim() : '',
      stamp: state.stamp,
      createdAt: now.getTime(),
    };
    try { await rollAdd(item); } catch (e) { memRoll.unshift(item); if (memRoll.length > MAX_ROLL) memRoll.length = MAX_ROLL; }
    await refreshRoll();
    flash();
    openSavedModal(enc, filename, out.width, out.height);
    if (logoOffSaved) {
      logoOffTasteUsed = true;
      try { localStorage.setItem(LS_LOGO_TASTE, '1'); } catch (e) { /* 무시 */ }
      state.wm.logoOn = true;
      updateWmUI();
      updateToolDots();
      schedulePreview();
    }
    const dims = out.width + '×' + out.height;
    const fmtTag = isPng ? 'PNG' : 'JPG';
    if (isTaste) {
      toast(t('toast.proTaste', fmtTag, dims), 3600);
    } else if (logoOffSaved) {
      toast(t('toast.logoSavedTaste', fmtTag, dims), 3800);
    } else {
      toast(t('toast.saved', fmtTag, dims));
    }
  }

  function renderProList() {
    const proFilters = FILTERS.filter((x) => x.pro);
    proList.innerHTML = proFilters.map((x) => `<span class="pro-chip"><i style="--s1:${x.sw[0]};--s2:${x.sw[1]};--s3:${x.sw[2]}"></i>${filterName(x)}</span>`).join('');
  }
  function openProModal(f, source) {
    renderProList();
    const fromLogo = source === 'logo';
    const proTitleEl = $('proTitle');
    if (proTitleEl) proTitleEl.innerHTML = fromLogo ? t('pro.titleLogo') : t('pro.title');
    if (proTryNote) proTryNote.hidden = fromLogo;
    if (proLogoNote) proLogoNote.hidden = !fromLogo;
    proBackdrop.hidden = false;
    setTimeout(() => { try { proLater.focus(); } catch (e) { /* 무시 */ } }, 30);
  }
  function closePro() { proBackdrop.hidden = true; }
  proClose.addEventListener('click', closePro);
  proLater.addEventListener('click', closePro);
  proBackdrop.addEventListener('click', (e) => { if (e.target === proBackdrop) closePro(); });

  /* ── 셔터음 (Web Audio 합성) ── */
  let audioCtx = null;
  function playShutterSound() {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const burst = (start, dur, freq, vol) => {
        const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.1;
        const gn = audioCtx.createGain();
        gn.gain.setValueAtTime(vol, start);
        gn.gain.exponentialRampToValueAtTime(0.001, start + dur);
        src.connect(bp); bp.connect(gn); gn.connect(audioCtx.destination);
        src.start(start); src.stop(start + dur);
      };
      burst(t, 0.045, 2600, 0.45);         // 찰칵 — 첫 번째 셔터
      burst(t + 0.065, 0.06, 1150, 0.3);   // 둘째 날
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(180, t);
      og.gain.setValueAtTime(0.12, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(og); og.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.035);
    } catch (e) { /* 소리가 막혀 있어도 저장은 계속 */ }
  }
  function updateSoundUI() {
    soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', state.sound ? t('sound.ariaOff') : t('sound.ariaOn'));
    soundBtn.title = state.sound ? t('sound.titleOn') : t('sound.titleOff');
  }
  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    savePrefs();
    updateSoundUI();
    if (state.sound) playShutterSound();
    toast(state.sound ? t('toast.soundOn') : t('toast.soundOff'));
  });

  /* ════════════════════════════ 저장 형식 ════════════════════════════ */
  formatBtn.addEventListener('click', () => {
    state.format = state.format === 'jpg' ? 'png' : 'jpg';
    savePrefs();
    formatBtn.textContent = state.format.toUpperCase();
    toast(t('toast.formatChanged', state.format.toUpperCase()));
  });

  /* ════════════════════════════ 필름롤 (IndexedDB) ════════════════════════════ */
  const DB_NAME = 'retroon-roll', DB_STORE = 'photos';
  let dbPromise = null;
  let memRoll = [];
  let rollItems = [];

  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('no-idb'));
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(DB_STORE)) {
            const os = db.createObjectStore(DB_STORE, { keyPath: 'id' });
            os.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('idb'));
      }).catch((err) => { dbPromise = null; throw err; });
    }
    return dbPromise;
  }
  async function rollAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
      req.onerror = () => reject(req.error || new Error('idb-read'));
    });
  }
  async function rollAdd(item) {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb-write'));
      tx.onabort = () => reject(tx.error || new Error('idb-abort'));
    });
    // 오래된 사진 정리
    try {
      const all = await rollAll();
      if (all.length > MAX_ROLL) {
        const extra = all.slice(MAX_ROLL);
        await new Promise((resolve) => {
          const tx = db.transaction(DB_STORE, 'readwrite');
          const os = tx.objectStore(DB_STORE);
          extra.forEach((it) => os.delete(it.id));
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      }
    } catch (e) { /* 정리 실패는 무시 */ }
  }
  async function rollDelete(id) {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('idb-del'));
      tx.onabort = () => reject(tx.error || new Error('idb-abort'));
    });
  }

  async function refreshRoll() {
    let items = [];
    try { items = await rollAll(); } catch (e) { items = memRoll.slice(); }
    rollItems = items;
    if (rollCount) {
      rollCount.textContent = items.length;
      rollCount.hidden = items.length === 0;
    }
    rollTotal.textContent = t('roll.total', items.length);
    rollGrid.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'roll-item';
      b.dataset.id = it.id;
      b.setAttribute('aria-label', t('roll.itemAria', filterNameOfItem(it)));
      if (it.thumb) {
        const im = document.createElement('img');
        im.src = it.thumb;
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
      }
      const sp = document.createElement('span');
      sp.className = 'rfname';
      sp.textContent = filterNameOfItem(it);
      b.appendChild(sp);
      b.addEventListener('click', () => openViewer(it));
      rollGrid.appendChild(b);
    });
    rollEmpty.hidden = items.length > 0;
    rollGrid.hidden = items.length === 0;
  }

  let rollOpen = false;
  function openRoll() {
    closeSheet();
    closeEraser();
    rollOpen = true;
    rollBackdrop.hidden = false;
    rollSheet.hidden = false;
    refreshRoll();
  }
  function closeRoll() {
    if (!rollOpen) return;
    rollOpen = false;
    rollBackdrop.hidden = true;
    rollSheet.hidden = true;
  }
  rollBtn.addEventListener('click', openRoll);
  rollClose.addEventListener('click', closeRoll);
  rollBackdrop.addEventListener('click', closeRoll);

  /* ── 필름롤 사진 보기 ── */
  let viewerItem = null, viewerUrl = null, deleteArmed = false, deleteTimer = 0;
  function disarmDelete() {
    deleteArmed = false;
    clearTimeout(deleteTimer);
    viewerDelete.classList.remove('armed');
    viewerDelete.textContent = t('viewer.delete');
  }
  function viewerMetaText(it) {
    const d = new Date(it.createdAt);
    const ratioTxt = [t('viewerRatio.' + it.ratio), it.ratio].find((x) => x && x.indexOf('viewerRatio.') !== 0) || it.ratio;
    return `${filterNameOfItem(it)} · ${ratioTxt} · ${it.w}×${it.h} · ${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}${it.memo ? ' · “' + it.memo + '”' : ''}`;
  }
  function renderViewerMeta() {
    if (viewerItem) viewerMeta.textContent = viewerMetaText(viewerItem);
  }
  function openViewer(it) {
    viewerItem = it;
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    viewerUrl = it.blob ? URL.createObjectURL(it.blob) : it.thumb;
    viewerImg.src = viewerUrl;
    renderViewerMeta();
    disarmDelete();
    viewerBackdrop.hidden = false;
  }
  function closeViewer() {
    viewerBackdrop.hidden = true;
    viewerItem = null;
    disarmDelete();
    viewerImg.removeAttribute('src');
    if (viewerUrl) { URL.revokeObjectURL(viewerUrl); viewerUrl = null; }
  }
  viewerClose.addEventListener('click', closeViewer);
  viewerBackdrop.addEventListener('click', (e) => { if (e.target === viewerBackdrop) closeViewer(); });
  viewerDownload.addEventListener('click', () => {
    if (!viewerItem) return;
    if (viewerItem.blob) {
      const ext = (viewerItem.blob.type || 'image/jpeg').includes('png') ? 'png' : 'jpg';
      triggerDownload(viewerItem.blob, `retroon_${stampForFile(new Date(viewerItem.createdAt))}.${ext}`);
      toast(t('toast.photoSavedDevice'));
    } else {
      toast(t('toast.cannotResave'));
    }
  });
  viewerDelete.addEventListener('click', async () => {
    if (!viewerItem) return;
    if (!deleteArmed) {
      deleteArmed = true;
      viewerDelete.classList.add('armed');
      viewerDelete.textContent = t('viewer.deleteArmed');
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(disarmDelete, 2800);
      return;
    }
    const id = viewerItem.id;
    try { await rollDelete(id); } catch (e) { memRoll = memRoll.filter((x) => x.id !== id); }
    closeViewer();
    await refreshRoll();
    toast(t('toast.rollRemoved'));
  });

  /* ════════════════════════════ 키보드 ════════════════════════════ */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (savedBackdrop && !savedBackdrop.hidden) { closeSaved(); return; }
      if (!viewerBackdrop.hidden) { closeViewer(); return; }
      if (!proBackdrop.hidden) { closePro(); return; }
      if (rollOpen) { closeRoll(); return; }
      if (tapGlow.open) { closeTapGlow(); return; }
      if (eraser.open) { closeEraser(); return; }
      if (sheetOpen) closeSheet();
    }
  });

  /* ════════════════════════════ 언어 전환 (KO → EN → JA) ════════════════════════════ */
  function resolveLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'ko' || q === 'ja') return { lang: q, fromQuery: true };
    } catch (e) { /* 무시 */ }
    try {
      const s = localStorage.getItem(LS_LANG);
      if (s === 'en' || s === 'ko' || s === 'ja') return { lang: s, fromQuery: false };
    } catch (e) { /* 무시 */ }
    const nav = String(navigator.language || 'en').toLowerCase();
    if (nav.indexOf('ko') === 0) return { lang: 'ko', fromQuery: false };
    if (nav.indexOf('ja') === 0) return { lang: 'ja', fromQuery: false };
    return { lang: 'en', fromQuery: false };
  }

  /* 사용자가 직접 수정하지 않은 기본 프리셋(어느 언어·스타일의 기본값이든)만 현재 언어·스타일 기본값으로 바뀐다 */
  function applyPresetLanguage(l) {
    Object.keys(EDITION_BASE_STYLE).forEach((sec) => {
      const st = (state[sec] && state[sec].style) || EDITION_BASE_STYLE[sec];
      const table = STYLE_PRESETS[l] || STYLE_PRESETS.ko;
      const def = (table[sec] && table[sec][st]) || STYLE_PRESETS.ko[sec][EDITION_BASE_STYLE[sec]];
      Object.keys(def).forEach((key) => {
        const cur = String(state[sec][key] || '').trim();
        if (!cur || isPresetText(sec, key, cur)) state[sec][key] = def[key];
      });
    });
  }

  function setMetaAttr(attr, key, val) {
    const el = document.querySelector('meta[' + attr + '="' + key + '"]');
    if (el) el.setAttribute('content', val);
  }

  function applyStaticLanguage() {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    setMetaAttr('name', 'description', t('meta.desc'));
    setMetaAttr('property', 'og:title', t('meta.title'));
    setMetaAttr('property', 'og:description', t('meta.ogDesc'));
    setMetaAttr('name', 'apple-mobile-web-app-title', lang === 'ko' ? '레트로ON' : lang === 'ja' ? 'レトロON' : 'RetroON');
    if (brandNameEl) brandNameEl.innerHTML = lang === 'ko' ? '레트로<em>ON</em>' : lang === 'ja' ? 'レトロ<em>ON</em>' : 'Retro<em>ON</em>';
    if (brandEl) brandEl.setAttribute('aria-label', lang === 'ko' ? '레트로ON' : lang === 'ja' ? 'レトロON' : 'RetroON');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.getAttribute('data-i18n-title')); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => { el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))); });
    document.querySelectorAll('[data-max-ko]').forEach((el) => {
      const v = Number(el.getAttribute(lang === 'ja' ? 'data-max-ja' : lang === 'en' ? 'data-max-en' : 'data-max-ko'));
      if (v > 0) el.maxLength = v;
    });
    if (langBtn) {
      langBtn.textContent = lang.toUpperCase();
      langBtn.setAttribute('aria-label', t('lang.aria'));
      langBtn.title = t('lang.title');
      langBtn.setAttribute('data-lang', lang);
    }
  }

  function applyDynamicLanguage() {
    buildFilters();
    buildCollageGrid();
    buildTmGrid();
    switchTab(activeTab);
    syncUI();
    updateSourceUI();
    updateLiveUI();
    updateCompareUI();
    updateSoundUI();
    updateEraserUI();
    refreshRoll();
    if (proBackdrop && !proBackdrop.hidden) renderProList();
    renderViewerMeta();
  }

  function setLang(next) {
    if (next !== 'ko' && next !== 'en' && next !== 'ja') return;
    lang = next;
    try { localStorage.setItem(LS_LANG, lang); } catch (e) { /* 무시 */ }
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', lang);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch (e) { /* 무시 */ }
    applyPresetLanguage(lang);
    applyStaticLanguage();
    applyDynamicLanguage();
    if (state.live) updateLiveUI(); else drawPreview();
  }

  if (langBtn) langBtn.addEventListener('click', () => {
    setLang(LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]);
  });

  /* ════════════════════════════ 샘플 로딩 & 시작 ════════════════════════════ */
  function allSamplesReady() {
    if (samplesReady) return Promise.resolve();
    return Promise.all(sampleImgs.map((img) => new Promise((resolve) => {
      if (img.complete && img.naturalWidth) { resolve(); return; }
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 6000);
    }))).then(() => { samplesReady = true; });
  }

  function init() {
    const resolved = resolveLang();
    lang = resolved.lang;
    if (resolved.fromQuery) { try { localStorage.setItem(LS_LANG, lang); } catch (e) { /* 무시 */ } }
    loadPrefs();
    applyPresetLanguage(lang);
    applyFilterDefaults(currentFilter());
    applyStaticLanguage();
    applyDynamicLanguage();
    fitViewfinder();
    drawPreview();

    allSamplesReady().then(() => { if (!state.live) drawPreview(); });

    if (document.fonts && document.fonts.load) {
      try {
        document.fonts.load('700 48px Gaegu', '가나다라마바사 2026 겨울 Winter Memories 冬の思い出');
        Promise.all([
          document.fonts.load('800 48px "Nanum Myeongjo"', '추억일보 드디어 해냈다 겨울의 기적 DAILY RETRO WHAT A DAY 思い出日報 冬の奇跡'),
          document.fonts.load('700 48px "Nanum Myeongjo"', '1986년 12월 19일 특종 단독 昭和61年 独占'),
          document.fonts.load('400 24px "Nanum Myeongjo"', '어느덧 한 해가 저물어 간다 The year is quietly 気がつけば'),
        ]).then(() => { if (!state.live) schedulePreview(); }).catch(() => {});
      } catch (e) { /* 무시 */ }
    }

    window.addEventListener('resize', () => { fitViewfinder(); clampZoomPan(); applyZoomTransform(); });
    window.addEventListener('orientationchange', () => { setTimeout(() => { fitViewfinder(); clampZoomPan(); applyZoomTransform(); }, 250); });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }
  }

  init();
})();
