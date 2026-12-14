/* ============================================================
   교회 지도 데이터 · 천안시 서북구 실데이터
   ------------------------------------------------------------
   · 수록 원칙: 대한예수교장로회(합동/통합), 기독교대한감리회,
     기독교한국침례회, 기독교대한성결교회, 한국기독교장로회 등
     한국 교회협의회(NCCK)·한국기독교총연합회(KCC)에 속한
     정통 교단 소속만 수록합니다.
   · 이단·사이비로 규정된 단체(구체적 기준과 목록은 PLAN.md 5장)와
     교단이 확인되지 않은 독립 교회는 수록하지 않습니다.
   · 주소·교단·전화는 공개 교회 주소록과 교회 홈페이지로 대조했고,
     예배 시간은 교회 홈페이지·주보로 확인한 것만 넣었습니다.
     확인하지 못한 항목은 null 로 두고 화면에서 "전화 확인"으로
     표시합니다(추정값을 넣지 않습니다).
   · 좌표는 도로명주소 지오코딩(Kakao/Google) 값입니다.
   ============================================================ */
window.BIBLE_APP_DATA = window.BIBLE_APP_DATA || {};

window.BIBLE_APP_DATA.churches = {
  meta: {
    region: '충남 천안시 서북구',
    checkedAt: '2026-12-15',
    note: '정통 교단 소속 교회만 수록했습니다. 예배 시간은 확인된 것만 표시하며, "전화 확인"은 교회에 문의해 주세요.'
  },
  // 필터 칩 정의(순서 = 화면 노출 순서)
  tags: [
    { id: 'family', label: '가족적인' },
    { id: 'kids', label: '유년부·주일학교' },
    { id: 'dawn', label: '새벽기도' },
    { id: 'youth', label: '청년부' },
    { id: 'pm', label: '오후예배' },
    { id: 'weekday', label: '평일기도회' },
    { id: 'parking', label: '주차 안내' },
    { id: 'station', label: '역 근처' },
    { id: 'big', label: '대형교회' },
    { id: 'heritage', label: '전통·역사' }
  ],
  districts: ['성정동', '두정동', '부대동', '백석동', '불당동', '쌍용동'],
  items: [
    {
      id: 'raon',
      name: '라온성은교회',
      district: '성정동',
      address: '충남 천안시 서북구 풍천원2길 20-1',
      denomination: '대한예수교장로회(합동)',
      denominationShort: '예장합동',
      family: '장로교',
      pastor: '김남일',
      phone: null,
      website: 'https://www.rosechurch.kr',
      lat: 36.8243300797188,
      lng: 127.14542629565,
      worship: [
        { label: '주일 1부', time: '11:00' },
        { label: '주일 2부', time: '13:30' },
        { label: '다음세대', time: '09:30' },
        { label: '수요예배', time: '19:30' },
        { label: '새벽기도', time: '05:30' }
      ],
      worshipVerified: true,
      tags: ['family', 'kids', 'dawn', 'parking'],
      features: [
        '2026 표어 「그리스도의 향기로 승리하는 교회!」 (고후 2:14)',
        '홈페이지에서 라온 TV 주일설교·라온주보·라온유년부 게시판을 볼 수 있습니다.',
        '개척 6년 차 교회로 유년부 활동이 활발합니다.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '라온성은교회 홈페이지', url: 'https://www.rosechurch.kr' },
        { label: '라온주보 제8-41호(2026-12-13) 예배 안내' }
      ]
    },
    {
      id: 'seobu',
      name: '천안서부교회',
      district: '성정동',
      address: '충남 천안시 서북구 성정중4길 9',
      denomination: '대한예수교장로회(통합)',
      denominationShort: '예장통합',
      family: '장로교',
      pastor: '윤마태',
      phone: '041-553-4205',
      website: 'http://www.westchurch.or.kr',
      lat: 36.8276314667948,
      lng: 127.134400876766,
      worship: [
        { label: '주일 1부', time: '07:00' },
        { label: '주일 2부', time: '09:00' },
        { label: '주일 3부', time: '11:00' },
        { label: '새벽기도(월~토)', time: '05:30' },
        { label: '수요예배', time: '11:00' },
        { label: '유치부·아동부·청소년부', time: '10:50' },
        { label: '청년부', time: '13:30' }
      ],
      worshipVerified: true,
      tags: ['kids', 'dawn', 'youth', 'weekday', 'station'],
      features: [
        '주일 예배가 1·2·3부로 나뉘어 시간 선택이 넓습니다.',
        '교회 표어 「성령의 능력으로 부흥하는 교회」 (겔 37:14 / 행 9:31)',
        '두정 하이마트·늘푸른극동아파트에서 도보 3~4분 거리입니다.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '천안서부교회 홈페이지', url: 'http://www.westchurch.or.kr' },
        { label: '전국교회지도 예배 안내', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'malsseum',
      name: '말씀교회',
      district: '성정동',
      address: '충남 천안시 서북구 성정4길 5',
      denomination: '대한예수교장로회(합동)',
      denominationShort: '예장합동',
      family: '장로교',
      pastor: '진광언',
      phone: '041-577-0175',
      website: 'https://krchurch.kr/bible',
      lat: 36.8141862384187,
      lng: 127.137052317147,
      worship: [
        { label: '주일 오전', time: '11:00' },
        { label: '주일 오후', time: '14:00' },
        { label: '수요예배', time: '19:00' },
        { label: '평일 기도회(월·화·목·금)', time: '18:30' }
      ],
      worshipVerified: true,
      tags: ['pm', 'weekday', 'station'],
      features: [
        '성정동 주공5단지 인근, 성정시장에서 도보 4분 거리입니다.',
        '평일 저녁 기도회를 주 4회 엽니다.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '말씀교회 홈페이지', url: 'https://krchurch.kr/bible' },
        { label: '전국교회지도 예배 안내', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'jungang',
      name: '천안중앙교회',
      district: '부대동',
      address: '충남 천안시 서북구 부대중앙길 27',
      denomination: '대한예수교장로회(통합)',
      denominationShort: '예장통합',
      family: '장로교',
      pastor: '신문수',
      phone: '041-529-9191',
      website: 'https://www.caja.or.kr',
      lat: 36.8414511845789,
      lng: 127.150009684874,
      worship: [
        { label: '주일 1부', time: '07:20' },
        { label: '주일 2부', time: '09:00' },
        { label: '주일 3부', time: '11:30' },
        { label: '청년예배', time: '14:00' },
        { label: '찬양예배', time: '19:00' },
        { label: '새벽기도(월~토)', time: '05:30' },
        { label: '수요 1부', time: '10:00' },
        { label: '수요 2부', time: '19:30' },
        { label: '금요기도회', time: '20:00' }
      ],
      worshipVerified: true,
      tags: ['youth', 'dawn', 'big', 'heritage', 'station'],
      features: [
        '1948년 세워진 천안 지역 최초의 장로교회입니다.',
        '두정역에서 도보 8분, 대예배실·문화관·바울성전 등 부속 건물을 함께 씁니다.',
        '예배가 하루 여러 차례 있어 직장인도 시간을 맞추기 쉽습니다.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '천안중앙교회 홈페이지', url: 'https://www.caja.or.kr' },
        { label: '전국교회지도 예배 안내', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'haneul',
      name: '하늘중앙교회',
      district: '백석동',
      address: '충남 천안시 서북구 노태산로 21',
      denomination: '기독교대한감리회',
      denominationShort: '기감',
      family: '감리교',
      pastor: '유영완',
      phone: '041-558-9191',
      website: 'http://heavencc.net',
      lat: 36.8262473996239,
      lng: 127.126822055235,
      worship: [
        { label: '주일 오전', time: '11:00' },
        { label: '주일 오후', time: '13:30' },
        { label: '수요예배', time: '19:30' }
      ],
      worshipVerified: true,
      tags: ['kids', 'dawn', 'big'],
      features: [
        '기독교대한감리회 충청연회 천안남지방 소속으로 1906년에 설립된 교회입니다.',
        '새벽기도회 영상이 매일 유튜브에 올라옵니다.',
        '두정부경아파트에서 도보 2분 거리입니다.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '하늘중앙교회 홈페이지', url: 'http://heavencc.net' },
        { label: '기독교대한감리회 역사정보자료실 교회주소록', url: 'https://his.kmc.or.kr/address/church' }
      ]
    },
    {
      id: 'cheonan-cheonseong',
      name: '천안천성교회',
      district: '백석동',
      address: '충남 천안시 서북구 시청로 172',
      denomination: '대한예수교장로회(통합)',
      denominationShort: '예장통합',
      family: '장로교',
      pastor: null,
      phone: '041-522-0091',
      website: 'https://www.cacsch.co.kr',
      lat: 36.8167092,
      lng: 127.1169686,
      worship: [
        { label: '주일 1부', time: '07:30' },
        { label: '주일 2부', time: '09:30' },
        { label: '주일 3부', time: '11:30' },
        { label: '새벽기도', time: '05:30' },
        { label: '수요오전예배', time: '11:00' },
        { label: '금요기도회', time: '20:00' },
        { label: '유년부·초등부', time: '11:30' },
        { label: '청소년부', time: '09:30' },
        { label: '청년부', time: '13:30' }
      ],
      worshipVerified: true,
      tags: ['kids', 'youth', 'dawn', 'weekday'],
      features: [
        '천안시청·서북구보건소에서 도보 5분 거리입니다(백석동 906).',
        '할렐루야 성전과 바울성전을 함께 사용합니다.',
        '부서별(유년부·초등부·청소년부·청년부) 예배가 따로 있습니다.'
      ],
      updated: '2026-12-15',
      sources: [
        { label: '천안천성교회 홈페이지', url: 'https://www.cacsch.co.kr' },
        { label: '전국교회지도 예배 안내(2026.10.30 홈페이지 확인)', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'joobok',
      name: '주복교회',
      district: '두정동',
      address: '충남 천안시 서북구 두정상가6길 18',
      denomination: '대한예수교장로회(통합)',
      denominationShort: '예장통합',
      family: '장로교',
      pastor: '서범석',
      phone: '041-557-0142',
      website: 'http://joobok.or.kr',
      lat: 36.8313246212355,
      lng: 127.144569992766,
      worship: [
        { label: '유치부', time: '11:00' }
      ],
      worshipVerified: false,
      tags: ['kids', 'station'],
      features: [
        '두정역 효성해링턴플레이스 건너편, 도보 3분 거리입니다.',
        '주일 설교 영상이 유튜브에 매주 올라옵니다.',
        '본예배 시간은 교회로 문의해 주세요.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '주복교회 홈페이지', url: 'http://joobok.or.kr' },
        { label: '전국교회지도', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'baekseok-jeil',
      name: '백석제일교회',
      district: '백석동',
      address: '충남 천안시 서북구 백석로 17-15',
      denomination: '기독교대한감리회',
      denominationShort: '기감',
      family: '감리교',
      pastor: '심규환',
      phone: '041-554-7755',
      website: null,
      lat: 36.8238774699546,
      lng: 127.114211522682,
      worship: [],
      worshipVerified: false,
      tags: ['station'],
      features: [
        '천안종합운동장에서 도보 3분, 벽산블루밍아파트에서 도보 6분 거리입니다.',
        '예배 시간은 교회로 문의해 주세요.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '전국교회지도', url: 'https://koreachurchmap.com/' }
      ]
    },
    {
      id: 'maneun',
      name: '만은교회',
      district: '쌍용동',
      address: '충남 천안시 서북구 나사렛대길 14-11',
      denomination: '한국기독교장로회',
      denominationShort: '기장',
      family: '장로교',
      pastor: '백승삼',
      phone: '041-575-0721',
      website: null,
      lat: 36.7985917338927,
      lng: 127.119293416919,
      worship: [],
      worshipVerified: false,
      tags: ['station'],
      features: [
        '나사렛대학교 인근, 대하마트에서 도보 3분 거리입니다.',
        '예배 시간은 교회로 문의해 주세요.'
      ],
      updated: '2026-12-13',
      sources: [
        { label: '전국교회지도', url: 'https://koreachurchmap.com/' }
      ]
    }
  ]
};
