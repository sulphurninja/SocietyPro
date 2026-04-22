const ONES_EN = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS_EN = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
];

function twoDigitsEn(n: number): string {
  if (n < 20) return ONES_EN[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return TENS_EN[t] + (o ? " " + ONES_EN[o] : "");
}

function threeDigitsEn(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(ONES_EN[h] + " Hundred");
  if (r) parts.push(twoDigitsEn(r));
  return parts.join(" ");
}

/** Indian-style number to words: Lakh, Crore. */
export function numberToWordsEn(value: number): string {
  if (!isFinite(value)) return "";
  const rupees = Math.floor(Math.abs(value));
  const paise = Math.round((Math.abs(value) - rupees) * 100);

  if (rupees === 0 && paise === 0) return "Zero";

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundreds = rupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(twoDigitsEn(crore) + " Crore");
  if (lakh) parts.push(twoDigitsEn(lakh) + " Lakh");
  if (thousand) parts.push(twoDigitsEn(thousand) + " Thousand");
  if (hundreds) parts.push(threeDigitsEn(hundreds));

  let result = parts.join(" ").trim();
  if (paise) result += " and " + twoDigitsEn(paise) + " Paise";
  return result;
}

const ONES_MR = [
  "", "एक", "दोन", "तीन", "चार", "पाच", "सहा", "सात", "आठ", "नऊ",
  "दहा", "अकरा", "बारा", "तेरा", "चौदा", "पंधरा", "सोळा", "सतरा", "अठरा", "एकोणीस",
  "वीस", "एकवीस", "बावीस", "तेवीस", "चोवीस", "पंचवीस", "सव्वीस", "सत्तावीस", "अठ्ठावीस", "एकोणतीस",
  "तीस", "एकतीस", "बत्तीस", "तेहतीस", "चौतीस", "पस्तीस", "छत्तीस", "सदतीस", "अडतीस", "एकोणचाळीस",
  "चाळीस", "एकेचाळीस", "बेचाळीस", "त्रेचाळीस", "चव्वेचाळीस", "पंचेचाळीस", "शेहेचाळीस", "सत्तेचाळीस", "अठ्ठेचाळीस", "एकोणपन्नास",
  "पन्नास", "एक्कावन्न", "बावन्न", "त्रेपन्न", "चोपन्न", "पंचावन्न", "छप्पन", "सत्तावन्न", "अठ्ठावन्न", "एकोणसाठ",
  "साठ", "एकसष्ट", "बासष्ट", "त्रेसष्ट", "चौसष्ट", "पासष्ट", "सहासष्ट", "सदुसष्ट", "अडुसष्ट", "एकोणसत्तर",
  "सत्तर", "एक्काहत्तर", "बाहत्तर", "त्र्याहत्तर", "चौऱ्याहत्तर", "पंच्याहत्तर", "शहात्तर", "सत्त्याहत्तर", "अठ्ठ्याहत्तर", "एकोणऐंशी",
  "ऐंशी", "एक्याऐंशी", "ब्याऐंशी", "त्र्याऐंशी", "चौऱ्याऐंशी", "पंच्याऐंशी", "शहाऐंशी", "सत्त्याऐंशी", "अठ्ठ्याऐंशी", "एकोणनव्वद",
  "नव्वद", "एक्याण्णव", "ब्याण्णव", "त्र्याण्णव", "चौऱ्याण्णव", "पंच्याण्णव", "शहाण्णव", "सत्त्याण्णव", "अठ्ठ्याण्णव", "नव्याण्णव",
];

function twoDigitsMr(n: number): string {
  if (n < 100) return ONES_MR[n];
  return "";
}

function threeDigitsMr(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(ONES_MR[h] + " शे");
  if (r) parts.push(twoDigitsMr(r));
  return parts.join(" ");
}

export function numberToWordsMr(value: number): string {
  if (!isFinite(value)) return "";
  const rupees = Math.floor(Math.abs(value));
  const paise = Math.round((Math.abs(value) - rupees) * 100);

  if (rupees === 0 && paise === 0) return "शून्य";

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundreds = rupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(twoDigitsMr(crore) + " कोटी");
  if (lakh) parts.push(twoDigitsMr(lakh) + " लाख");
  if (thousand) parts.push(twoDigitsMr(thousand) + " हजार");
  if (hundreds) parts.push(threeDigitsMr(hundreds));

  let result = parts.join(" ").trim();
  if (paise) result += " आणि " + twoDigitsMr(paise) + " पैसे";
  return result;
}

export function numberToWords(value: number, lang: "en" | "mr"): string {
  return lang === "mr" ? numberToWordsMr(value) : numberToWordsEn(value);
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
