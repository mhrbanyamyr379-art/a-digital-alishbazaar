// All 34 provinces of Afghanistan with trilingual names and major cities/districts.
export interface Province {
  id: string;
  en: string;
  fa: string; // Dari
  ps: string; // Pashto
  cities: string[];
}

export const PROVINCES: Province[] = [
  { id: "kabul", en: "Kabul", fa: "کابل", ps: "کابل", cities: ["Kabul City", "Paghman", "Bagrami", "Deh Sabz"] },
  { id: "herat", en: "Herat", fa: "هرات", ps: "هرات", cities: ["Herat City", "Guzara", "Injil", "Karukh"] },
  { id: "balkh", en: "Balkh", fa: "بلخ", ps: "بلخ", cities: ["Mazar-i-Sharif", "Balkh", "Dehdadi", "Nahri Shahi"] },
  { id: "kandahar", en: "Kandahar", fa: "قندهار", ps: "کندهار", cities: ["Kandahar City", "Spin Boldak", "Arghandab"] },
  { id: "nangarhar", en: "Nangarhar", fa: "ننگرهار", ps: "ننګرهار", cities: ["Jalalabad", "Behsud", "Surkh Rod"] },
  { id: "kunduz", en: "Kunduz", fa: "کندز", ps: "کندز", cities: ["Kunduz City", "Imam Sahib", "Khanabad"] },
  { id: "badakhshan", en: "Badakhshan", fa: "بدخشان", ps: "بدخشان", cities: ["Fayzabad", "Baharak", "Jurm"] },
  { id: "baghlan", en: "Baghlan", fa: "بغلان", ps: "بغلان", cities: ["Puli Khumri", "Baghlan", "Nahrin"] },
  { id: "takhar", en: "Takhar", fa: "تخار", ps: "تخار", cities: ["Taloqan", "Rustaq", "Farkhar"] },
  { id: "helmand", en: "Helmand", fa: "هلمند", ps: "هلمند", cities: ["Lashkargah", "Gereshk", "Sangin"] },
  { id: "ghazni", en: "Ghazni", fa: "غزنی", ps: "غزني", cities: ["Ghazni City", "Andar", "Jaghori"] },
  { id: "faryab", en: "Faryab", fa: "فاریاب", ps: "فارياب", cities: ["Maymana", "Andkhoy", "Dawlatabad"] },
  { id: "farah", en: "Farah", fa: "فراه", ps: "فراه", cities: ["Farah City", "Bala Buluk", "Anar Dara"] },
  { id: "jawzjan", en: "Jawzjan", fa: "جوزجان", ps: "جوزجان", cities: ["Sheberghan", "Aqcha", "Khamyab"] },
  { id: "kunar", en: "Kunar", fa: "کنر", ps: "کونړ", cities: ["Asadabad", "Narang", "Chapa Dara"] },
  { id: "khost", en: "Khost", fa: "خوست", ps: "خوست", cities: ["Khost City", "Sabari", "Tani"] },
  { id: "paktia", en: "Paktia", fa: "پکتیا", ps: "پکتيا", cities: ["Gardez", "Zurmat", "Ahmadabad"] },
  { id: "paktika", en: "Paktika", fa: "پکتیکا", ps: "پکتيکا", cities: ["Sharana", "Urgun", "Barmal"] },
  { id: "logar", en: "Logar", fa: "لوگر", ps: "لوګر", cities: ["Pul-i-Alam", "Baraki Barak", "Mohammad Agha"] },
  { id: "wardak", en: "Maidan Wardak", fa: "میدان وردک", ps: "ميدان وردګ", cities: ["Maidan Shar", "Sayed Abad", "Jalrez"] },
  { id: "parwan", en: "Parwan", fa: "پروان", ps: "پروان", cities: ["Charikar", "Bagram", "Jabal Saraj"] },
  { id: "kapisa", en: "Kapisa", fa: "کاپیسا", ps: "کاپيسا", cities: ["Mahmud-i-Raqi", "Nijrab", "Tagab"] },
  { id: "laghman", en: "Laghman", fa: "لغمان", ps: "لغمان", cities: ["Mihtarlam", "Qarghayi", "Alingar"] },
  { id: "ghor", en: "Ghor", fa: "غور", ps: "غور", cities: ["Chaghcharan", "Shahrak", "Tulak"] },
  { id: "bamyan", en: "Bamyan", fa: "بامیان", ps: "باميان", cities: ["Bamyan City", "Yakawlang", "Panjab"] },
  { id: "daykundi", en: "Daykundi", fa: "دایکندی", ps: "دايکندي", cities: ["Nili", "Shahristan", "Kajran"] },
  { id: "samangan", en: "Samangan", fa: "سمنگان", ps: "سمنګان", cities: ["Aybak", "Dara-i-Suf", "Feroz Nakhchir"] },
  { id: "sar-e-pol", en: "Sar-e Pol", fa: "سرپل", ps: "سرپل", cities: ["Sar-e Pol City", "Sangcharak", "Kohistanat"] },
  { id: "badghis", en: "Badghis", fa: "بادغیس", ps: "بادغيس", cities: ["Qala-i-Naw", "Bala Murghab", "Muqur"] },
  { id: "nuristan", en: "Nuristan", fa: "نورستان", ps: "نورستان", cities: ["Parun", "Waygal", "Kamdesh"] },
  { id: "nimroz", en: "Nimroz", fa: "نیمروز", ps: "نيمروز", cities: ["Zaranj", "Khash Rod", "Chakhansur"] },
  { id: "zabul", en: "Zabul", fa: "زابل", ps: "زابل", cities: ["Qalat", "Shahjoy", "Tarnak wa Jaldak"] },
  { id: "uruzgan", en: "Uruzgan", fa: "ارزگان", ps: "ارزګان", cities: ["Tarinkot", "Deh Rawood", "Chora"] },
  { id: "panjshir", en: "Panjshir", fa: "پنجشیر", ps: "پنجشير", cities: ["Bazarak", "Rukha", "Anaba"] },
];

export const provinceById = (id?: string | null) => PROVINCES.find((p) => p.id === id);

// Display labels only: existing English city values remain stable in storage and URLs.
const CITY_NAMES: Record<string, Record<string, { fa: string; ps: string }>> = {
  "kabul": {
    "Kabul City": { fa: "شهر کابل", ps: "کابل ښار" },
    "Paghman": { fa: "پغمان", ps: "پغمان" },
    "Bagrami": { fa: "بگرامی", ps: "بګرامي" },
    "Deh Sabz": { fa: "ده‌سبز", ps: "ده سبز" },
  },
  "herat": {
    "Herat City": { fa: "شهر هرات", ps: "هرات ښار" },
    "Guzara": { fa: "گذره", ps: "ګذره" },
    "Injil": { fa: "انجیل", ps: "انجیل" },
    "Karukh": { fa: "کرخ", ps: "کرخ" },
  },
  "balkh": {
    "Mazar-i-Sharif": { fa: "مزار شریف", ps: "مزار شریف" },
    "Balkh": { fa: "بلخ", ps: "بلخ" },
    "Dehdadi": { fa: "دهدادی", ps: "دهدادي" },
    "Nahri Shahi": { fa: "نهر شاهی", ps: "نهر شاهي" },
  },
  "kandahar": {
    "Kandahar City": { fa: "شهر قندهار", ps: "کندهار ښار" },
    "Spin Boldak": { fa: "اسپین بولدک", ps: "سپین بولدک" },
    "Arghandab": { fa: "ارغنداب", ps: "ارغنداب" },
  },
  "nangarhar": {
    "Jalalabad": { fa: "جلال‌آباد", ps: "جلال اباد" },
    "Behsud": { fa: "بهسود", ps: "بهسود" },
    "Surkh Rod": { fa: "سرخ‌رود", ps: "سره رود" },
  },
  "kunduz": {
    "Kunduz City": { fa: "شهر کندز", ps: "کندز ښار" },
    "Imam Sahib": { fa: "امام صاحب", ps: "امام صاحب" },
    "Khanabad": { fa: "خان‌آباد", ps: "خان اباد" },
  },
  "badakhshan": {
    "Fayzabad": { fa: "فیض‌آباد", ps: "فیض اباد" },
    "Baharak": { fa: "بهارک", ps: "بهارک" },
    "Jurm": { fa: "جرم", ps: "جرم" },
  },
  "baghlan": {
    "Puli Khumri": { fa: "پلخمری", ps: "پلخمري" },
    "Baghlan": { fa: "بغلان", ps: "بغلان" },
    "Nahrin": { fa: "نهرین", ps: "نهرین" },
  },
  "takhar": {
    "Taloqan": { fa: "تالقان", ps: "تالقان" },
    "Rustaq": { fa: "رستاق", ps: "رستاق" },
    "Farkhar": { fa: "فرخار", ps: "فرخار" },
  },
  "helmand": {
    "Lashkargah": { fa: "لشکرگاه", ps: "لښکرګاه" },
    "Gereshk": { fa: "گرشک", ps: "ګرشک" },
    "Sangin": { fa: "سنگین", ps: "سنګین" },
  },
  "ghazni": {
    "Ghazni City": { fa: "شهر غزنی", ps: "غزني ښار" },
    "Andar": { fa: "اندر", ps: "اندړ" },
    "Jaghori": { fa: "جاغوری", ps: "جاغوري" },
  },
  "faryab": {
    "Maymana": { fa: "میمنه", ps: "میمنه" },
    "Andkhoy": { fa: "اندخوی", ps: "اندخوی" },
    "Dawlatabad": { fa: "دولت‌آباد", ps: "دولت اباد" },
  },
  "farah": {
    "Farah City": { fa: "شهر فراه", ps: "فراه ښار" },
    "Bala Buluk": { fa: "بالابلوک", ps: "بالابلوک" },
    "Anar Dara": { fa: "اناردره", ps: "اناردره" },
  },
  "jawzjan": {
    "Sheberghan": { fa: "شبرغان", ps: "شبرغان" },
    "Aqcha": { fa: "آقچه", ps: "اقچه" },
    "Khamyab": { fa: "خمیاب", ps: "خمیاب" },
  },
  "kunar": {
    "Asadabad": { fa: "اسعدآباد", ps: "اسعد اباد" },
    "Narang": { fa: "نرنگ", ps: "نرنګ" },
    "Chapa Dara": { fa: "چپه‌دره", ps: "چپه دره" },
  },
  "khost": {
    "Khost City": { fa: "شهر خوست", ps: "خوست ښار" },
    "Sabari": { fa: "صبری", ps: "صبري" },
    "Tani": { fa: "تنی", ps: "تڼي" },
  },
  "paktia": {
    "Gardez": { fa: "گردیز", ps: "ګردېز" },
    "Zurmat": { fa: "زرمت", ps: "زرمت" },
    "Ahmadabad": { fa: "احمدآباد", ps: "احمد ابا" },
  },
  "paktika": {
    "Sharana": { fa: "شرنه", ps: "ښرنه" },
    "Urgun": { fa: "ارگون", ps: "ارګون" },
    "Barmal": { fa: "برمل", ps: "برمل" },
  },
  "logar": {
    "Pul-i-Alam": { fa: "پل علم", ps: "پل علم" },
    "Baraki Barak": { fa: "برکی برک", ps: "برکي برک" },
    "Mohammad Agha": { fa: "محمدآغه", ps: "محمد اغه" },
  },
  "wardak": {
    "Maidan Shar": { fa: "میدان شهر", ps: "میدان ښار" },
    "Sayed Abad": { fa: "سیدآباد", ps: "سید اباد" },
    "Jalrez": { fa: "جلریز", ps: "جلرېز" },
  },
  "parwan": {
    "Charikar": { fa: "چاریکار", ps: "چاریکار" },
    "Bagram": { fa: "بگرام", ps: "بګرام" },
    "Jabal Saraj": { fa: "جبل‌السراج", ps: "جبل السراج" },
  },
  "kapisa": {
    "Mahmud-i-Raqi": { fa: "محمود راقی", ps: "محمود راقي" },
    "Nijrab": { fa: "نجراب", ps: "نجراب" },
    "Tagab": { fa: "تگاب", ps: "تګاب" },
  },
  "laghman": {
    "Mihtarlam": { fa: "مهترلام", ps: "مهترلام" },
    "Qarghayi": { fa: "قرغه‌ای", ps: "قرغایي" },
    "Alingar": { fa: "علینگار", ps: "الینګار" },
  },
  "ghor": {
    "Chaghcharan": { fa: "چغچران", ps: "چغچران" },
    "Shahrak": { fa: "شهرک", ps: "شهرک" },
    "Tulak": { fa: "تولک", ps: "تولک" },
  },
  "bamyan": {
    "Bamyan City": { fa: "شهر بامیان", ps: "بامیان ښار" },
    "Yakawlang": { fa: "یکاولنگ", ps: "یکاولنګ" },
    "Panjab": { fa: "پنجاب", ps: "پنجاب" },
  },
  "daykundi": {
    "Nili": { fa: "نیلی", ps: "نیلي" },
    "Shahristan": { fa: "شهرستان", ps: "شهرستان" },
    "Kajran": { fa: "کجران", ps: "کجران" },
  },
  "samangan": {
    "Aybak": { fa: "ایبک", ps: "ایبک" },
    "Dara-i-Suf": { fa: "دره‌صوف", ps: "دره صوف" },
    "Feroz Nakhchir": { fa: "فیروز نخچیر", ps: "فیروز نخچیر" },
  },
  "sar-e-pol": {
    "Sar-e Pol City": { fa: "شهر سرپل", ps: "سرپل ښار" },
    "Sangcharak": { fa: "سانچارک", ps: "سانچارک" },
    "Kohistanat": { fa: "کوهستانات", ps: "کوهستانات" },
  },
  "badghis": {
    "Qala-i-Naw": { fa: "قلعه‌نو", ps: "قلعه نو" },
    "Bala Murghab": { fa: "بالامرغاب", ps: "بالامرغاب" },
    "Muqur": { fa: "مقر", ps: "مقر" },
  },
  "nuristan": {
    "Parun": { fa: "پارون", ps: "پارون" },
    "Waygal": { fa: "وایگل", ps: "وایګل" },
    "Kamdesh": { fa: "کامدیش", ps: "کامدېش" },
  },
  "nimroz": {
    "Zaranj": { fa: "زرنج", ps: "زرنج" },
    "Khash Rod": { fa: "خاشرود", ps: "خاشرود" },
    "Chakhansur": { fa: "چخانسور", ps: "چخانسور" },
  },
  "zabul": {
    "Qalat": { fa: "قلات", ps: "کلات" },
    "Shahjoy": { fa: "شاه‌جوی", ps: "شاه جوی" },
    "Tarnak wa Jaldak": { fa: "ترنک و جلدک", ps: "ترنک او جلدک" },
  },
  "uruzgan": {
    "Tarinkot": { fa: "ترینکوت", ps: "ترینکوټ" },
    "Deh Rawood": { fa: "دهراوود", ps: "دهراوود" },
    "Chora": { fa: "چوره", ps: "چوره" },
  },
  "panjshir": {
    "Bazarak": { fa: "بازارک", ps: "بازارک" },
    "Rukha": { fa: "رخه", ps: "رخه" },
    "Anaba": { fa: "عنابه", ps: "عنابه" },
  },
};

/** Translate only recognized places; never rewrite a user-authored location. */
export function cityName(province: string | null | undefined, city: string | null | undefined, lang: "fa" | "ps" | "en"): string {
  if (!city) return city ?? "";
  const names = CITY_NAMES[province ?? ""];
  const entry = Object.entries(names ?? {}).find(([en, labels]) => city === en || city === labels.fa || city === labels.ps);
  if (!entry) return city;
  return lang === "en" ? entry[0] : entry[1][lang];
}

/** Selected/typed localized suggestions keep the original English filter value. */
export function cityValue(province: string, city: string): string {
  return cityName(province, city, "en");
}
