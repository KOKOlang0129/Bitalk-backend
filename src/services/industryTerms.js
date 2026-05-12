/**
 * Industry-term seed dictionary used by REQ-A-01 to bias Gemini toward
 * domain-correct translations.
 *
 * Bitalk's primary use cases (per the manual & client conversations):
 *   - Inbound tourism / guided tours
 *   - Foreign-resident education (school staff <-> guardians)
 *   - Disaster response & public safety
 *   - Living support for foreign residents (city hall / clinics)
 *
 * Keep entries terse: source term -> preferred target rendering(s).
 * The translator only uses entries whose source language matches; we pass
 * matches inline as glossary hints in the prompt.
 */

const TERMS = {
  ja: {
    // === Tourism / guided tours (26 entries) ===
    '集合場所': { en: 'meeting point', ko: '집합 장소', 'zh-CN': '集合地点' },
    '集合時間': { en: 'meeting time', ko: '집합 시간', 'zh-CN': '集合时间' },
    '添乗員': { en: 'tour conductor', ko: '투어 가이드', 'zh-CN': '随团导游' },
    'ガイド': { en: 'guide', ko: '가이드', 'zh-CN': '导游' },
    '通訳': { en: 'interpreter', ko: '통역', 'zh-CN': '口译' },
    '出発': { en: 'departure', ko: '출발', 'zh-CN': '出发' },
    '到着': { en: 'arrival', ko: '도착', 'zh-CN': '到达' },
    '観光地': { en: 'tourist spot', ko: '관광지', 'zh-CN': '景点' },
    '名所': { en: 'famous site', ko: '명소', 'zh-CN': '名胜' },
    '世界遺産': { en: 'World Heritage Site', ko: '세계유산', 'zh-CN': '世界遗产' },
    '入場料': { en: 'admission fee', ko: '입장료', 'zh-CN': '门票费' },
    '拝観料': { en: 'temple/shrine entry fee', ko: '배관료', 'zh-CN': '参拜费' },
    '御朱印': { en: 'goshuin (shrine/temple seal)', ko: '슈인', 'zh-CN': '御朱印' },
    '駅弁': { en: 'ekiben (station bento)', ko: '역도시락', 'zh-CN': '车站便当' },
    '土産': { en: 'souvenir', ko: '기념품', 'zh-CN': '纪念品' },
    '免税': { en: 'tax-free', ko: '면세', 'zh-CN': '免税' },
    '両替': { en: 'currency exchange', ko: '환전', 'zh-CN': '货币兑换' },
    '宿泊': { en: 'accommodation', ko: '숙박', 'zh-CN': '住宿' },
    '旅館': { en: 'ryokan (Japanese inn)', ko: '료칸', 'zh-CN': '旅馆' },
    '温泉': { en: 'hot spring (onsen)', ko: '온천', 'zh-CN': '温泉' },
    '浴衣': { en: 'yukata', ko: '유카타', 'zh-CN': '浴衣' },
    'チェックイン': { en: 'check-in', ko: '체크인', 'zh-CN': '入住' },
    'チェックアウト': { en: 'check-out', ko: '체크아웃', 'zh-CN': '退房' },
    '貸切バス': { en: 'chartered bus', ko: '전세버스', 'zh-CN': '包车' },
    '自由時間': { en: 'free time', ko: '자유시간', 'zh-CN': '自由活动时间' },
    '解散': { en: 'tour conclusion', ko: '해산', 'zh-CN': '解散' },

    // === Disaster / public safety (26 entries) ===
    '避難所': { en: 'evacuation center', ko: '대피소', 'zh-CN': '避难所' },
    '避難経路': { en: 'evacuation route', ko: '대피 경로', 'zh-CN': '避难路线' },
    '指定避難所': { en: 'designated evacuation center', ko: '지정 대피소', 'zh-CN': '指定避难所' },
    '津波': { en: 'tsunami', ko: '쓰나미', 'zh-CN': '海啸' },
    '津波警報': { en: 'tsunami warning', ko: '쓰나미 경보', 'zh-CN': '海啸警报' },
    '地震': { en: 'earthquake', ko: '지진', 'zh-CN': '地震' },
    '余震': { en: 'aftershock', ko: '여진', 'zh-CN': '余震' },
    '震度': { en: 'seismic intensity', ko: '진도', 'zh-CN': '震度' },
    '緊急': { en: 'emergency', ko: '긴급', 'zh-CN': '紧急' },
    '緊急地震速報': { en: 'Earthquake Early Warning', ko: '긴급지진속보', 'zh-CN': '紧急地震速报' },
    '台風': { en: 'typhoon', ko: '태풍', 'zh-CN': '台风' },
    '豪雨': { en: 'heavy rain', ko: '폭우', 'zh-CN': '暴雨' },
    '土砂崩れ': { en: 'landslide', ko: '산사태', 'zh-CN': '山体滑坡' },
    '洪水': { en: 'flood', ko: '홍수', 'zh-CN': '洪水' },
    '火災': { en: 'fire (disaster)', ko: '화재', 'zh-CN': '火灾' },
    '消火器': { en: 'fire extinguisher', ko: '소화기', 'zh-CN': '灭火器' },
    '救急車': { en: 'ambulance', ko: '구급차', 'zh-CN': '救护车' },
    '消防': { en: 'fire department', ko: '소방', 'zh-CN': '消防' },
    '警察': { en: 'police', ko: '경찰', 'zh-CN': '警察' },
    '110番': { en: 'emergency 110 (police)', ko: '110 (경찰)', 'zh-CN': '110(警察)' },
    '119番': { en: 'emergency 119 (fire/ambulance)', ko: '119 (소방/구급)', 'zh-CN': '119(消防/救护)' },
    '安否確認': { en: 'safety confirmation', ko: '안부 확인', 'zh-CN': '安全确认' },
    '備蓄': { en: 'emergency stockpile', ko: '비축', 'zh-CN': '储备' },
    '防災訓練': { en: 'disaster drill', ko: '방재 훈련', 'zh-CN': '防灾演习' },
    'ハザードマップ': { en: 'hazard map', ko: '재해 지도', 'zh-CN': '灾害地图' },
    '帰宅困難': { en: 'difficulty returning home', ko: '귀가 곤란', 'zh-CN': '回家困难' },

    // === Education / school-related (26 entries) ===
    '保護者': { en: 'guardian', ko: '보호자', 'zh-CN': '监护人' },
    '担任': { en: 'homeroom teacher', ko: '담임 선생님', 'zh-CN': '班主任' },
    '通学': { en: 'commute to school', ko: '통학', 'zh-CN': '上学' },
    '登校': { en: 'going to school', ko: '등교', 'zh-CN': '上学' },
    '下校': { en: 'going home from school', ko: '하교', 'zh-CN': '放学' },
    '欠席': { en: 'absence', ko: '결석', 'zh-CN': '缺席' },
    '早退': { en: 'early leave', ko: '조퇴', 'zh-CN': '早退' },
    '遅刻': { en: 'tardiness', ko: '지각', 'zh-CN': '迟到' },
    '保健室': { en: 'school nurse office', ko: '보건실', 'zh-CN': '保健室' },
    '給食': { en: 'school lunch', ko: '급식', 'zh-CN': '学校供餐' },
    '時間割': { en: 'class schedule', ko: '시간표', 'zh-CN': '课程表' },
    '宿題': { en: 'homework', ko: '숙제', 'zh-CN': '作业' },
    '通知表': { en: 'report card', ko: '성적표', 'zh-CN': '成绩单' },
    '保護者会': { en: 'parent-teacher meeting', ko: '학부모회', 'zh-CN': '家长会' },
    '面談': { en: 'parent-teacher interview', ko: '면담', 'zh-CN': '面谈' },
    '修学旅行': { en: 'school excursion', ko: '수학여행', 'zh-CN': '修学旅行' },
    '運動会': { en: 'sports day', ko: '운동회', 'zh-CN': '运动会' },
    '入学式': { en: 'entrance ceremony', ko: '입학식', 'zh-CN': '入学典礼' },
    '卒業式': { en: 'graduation ceremony', ko: '졸업식', 'zh-CN': '毕业典礼' },
    '体育館': { en: 'gymnasium', ko: '체육관', 'zh-CN': '体育馆' },
    '校長': { en: 'principal', ko: '교장', 'zh-CN': '校长' },
    '教頭': { en: 'vice principal', ko: '교감', 'zh-CN': '副校长' },
    '転校': { en: 'school transfer', ko: '전학', 'zh-CN': '转学' },
    'いじめ': { en: 'bullying', ko: '괴롭힘', 'zh-CN': '欺凌' },
    '不登校': { en: 'school refusal', ko: '학교 거부', 'zh-CN': '拒绝上学' },
    '療育': { en: 'developmental support', ko: '치료교육', 'zh-CN': '康复教育' },

    // === Medical / healthcare (28 entries) ===
    '保険証': { en: 'health insurance card', ko: '건강보험증', 'zh-CN': '健康保险证' },
    '受付': { en: 'reception', ko: '접수', 'zh-CN': '前台' },
    '問診票': { en: 'medical questionnaire', ko: '문진표', 'zh-CN': '问诊单' },
    '内科': { en: 'internal medicine', ko: '내과', 'zh-CN': '内科' },
    '外科': { en: 'surgery (department)', ko: '외과', 'zh-CN': '外科' },
    '小児科': { en: 'pediatrics', ko: '소아과', 'zh-CN': '儿科' },
    '皮膚科': { en: 'dermatology', ko: '피부과', 'zh-CN': '皮肤科' },
    '眼科': { en: 'ophthalmology', ko: '안과', 'zh-CN': '眼科' },
    '耳鼻科': { en: 'otolaryngology (ENT)', ko: '이비인후과', 'zh-CN': '耳鼻喉科' },
    '歯科': { en: 'dentistry', ko: '치과', 'zh-CN': '牙科' },
    '症状': { en: 'symptoms', ko: '증상', 'zh-CN': '症状' },
    '発熱': { en: 'fever', ko: '발열', 'zh-CN': '发热' },
    '咳': { en: 'cough', ko: '기침', 'zh-CN': '咳嗽' },
    '頭痛': { en: 'headache', ko: '두통', 'zh-CN': '头痛' },
    '腹痛': { en: 'abdominal pain', ko: '복통', 'zh-CN': '腹痛' },
    '吐き気': { en: 'nausea', ko: '메스꺼움', 'zh-CN': '恶心' },
    '下痢': { en: 'diarrhea', ko: '설사', 'zh-CN': '腹泻' },
    'アレルギー': { en: 'allergy', ko: '알레르기', 'zh-CN': '过敏' },
    '処方箋': { en: 'prescription', ko: '처방전', 'zh-CN': '处方' },
    '薬局': { en: 'pharmacy', ko: '약국', 'zh-CN': '药房' },
    '点滴': { en: 'IV drip', ko: '수액', 'zh-CN': '点滴' },
    '注射': { en: 'injection', ko: '주사', 'zh-CN': '注射' },
    '採血': { en: 'blood draw', ko: '채혈', 'zh-CN': '抽血' },
    '入院': { en: 'hospitalization', ko: '입원', 'zh-CN': '住院' },
    '手術': { en: 'surgery (operation)', ko: '수술', 'zh-CN': '手术' },
    '通院': { en: 'outpatient visit', ko: '통원', 'zh-CN': '门诊就医' },
    'お薬手帳': { en: 'medication record book', ko: '복약 수첩', 'zh-CN': '用药手册' },
    '住民票': { en: 'certificate of residence', ko: '주민등록표', 'zh-CN': '居民票' },
  },
  en: {
    // Reverse direction kept lean; Gemini handles most en->ja naturally.
    // Only entries where Gemini consistently mistranslates.
    'meeting point': { ja: '集合場所', ko: '집합 장소', 'zh-CN': '集合地点' },
    'tour conductor': { ja: '添乗員', ko: '투어 가이드', 'zh-CN': '随团导游' },
    'evacuation center': { ja: '避難所', ko: '대피소', 'zh-CN': '避难所' },
    'tsunami warning': { ja: '津波警報', ko: '쓰나미 경보', 'zh-CN': '海啸警报' },
    'guardian': { ja: '保護者', ko: '보호자', 'zh-CN': '监护人' },
    'homeroom teacher': { ja: '担任', ko: '담임 선생님', 'zh-CN': '班主任' },
    'health insurance card': { ja: '保険証', ko: '건강보험증', 'zh-CN': '健康保险证' },
  },
};

function langKeyOf(code) {
  if (!code) return null;
  const lc = code.toLowerCase();
  if (lc.startsWith('ja')) return 'ja';
  if (lc.startsWith('en')) return 'en';
  if (lc.startsWith('ko')) return 'ko';
  if (lc.startsWith('zh') || lc === 'cmn-cn' || lc === 'cmn-tw') return 'zh-CN';
  return null;
}

// REQ-A-01: when chat-frontend sends sourceLanguage="auto" (or no code),
// fall back to script detection so the glossary still triggers.
function detectLangFromText(text) {
  if (!text) return null;
  if (/[぀-ゟ゠-ヿ]/.test(text)) return 'ja';   // Hiragana/Katakana
  if (/[가-힯]/.test(text)) return 'ko';                // Hangul
  if (/[一-鿿]/.test(text)) return 'zh-CN';             // CJK ideographs only
  if (/[A-Za-z]/.test(text)) return 'en';
  return null;
}

/**
 * Return up to N glossary lines that apply to (text, src->tgt).
 * Each line: "<source> => <target>"
 */
function pickGlossary(text, srcCode, tgtCode, maxLines = 6) {
  let src = langKeyOf(srcCode);
  if (!src || srcCode === 'auto') src = detectLangFromText(text);
  const tgt = langKeyOf(tgtCode);
  if (!src || !tgt) return [];
  const dict = TERMS[src];
  if (!dict) return [];
  const matches = [];
  const haystack = text;
  for (const term of Object.keys(dict)) {
    if (haystack.includes(term)) {
      const tr = dict[term][tgt];
      if (tr) matches.push(`${term} => ${tr}`);
      if (matches.length >= maxLines) break;
    }
  }
  return matches;
}

module.exports = { TERMS, pickGlossary, langKeyOf, detectLangFromText };
