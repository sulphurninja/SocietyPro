"use client";

import en from "@/app/[lang]/dictionaries/en.json";
import mr from "@/app/[lang]/dictionaries/mr.json";

export type DocLang = "en" | "mr";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DictShape = Record<string, Record<string, any>>;

export const docDicts = {
  en: en as unknown as DictShape,
  mr: mr as unknown as DictShape,
};

export function getDocDict(lang: DocLang): DictShape {
  return lang === "mr" ? docDicts.mr : docDicts.en;
}
