"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AB {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
  closingDebit: number;
  closingCredit: number;
}

interface Props {
  report: {
    assets: AB[];
    liabilities: AB[];
    equity: AB[];
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
  };
  society: SocietyHeader & {
    chairmanName?: string;
    secretaryName?: string;
    treasurerName?: string;
  };
  asOf: Date;
  dict: Record<string, Record<string, string>>;
  lang: "en" | "mr";
}

export const BalanceSheetDoc = forwardRef<HTMLDivElement, Props>(function BalanceSheetDoc(
  { report, society, asOf, dict, lang },
  ref
) {
  const asOfStr = asOf.toLocaleDateString("en-IN");

  const liabRows = [
    ...report.liabilities.map((a) => ({
      name: lang === "mr" ? a.nameMr : a.nameEn,
      code: a.code,
      amount: Math.max(0, a.closingCredit - a.closingDebit),
    })),
    ...report.equity.map((a) => ({
      name: lang === "mr" ? a.nameMr : a.nameEn,
      code: a.code,
      amount: Math.max(0, a.closingCredit - a.closingDebit),
    })),
  ].filter((r) => r.amount > 0);

  const assetRows = report.assets
    .map((a) => ({
      name: lang === "mr" ? a.nameMr : a.nameEn,
      code: a.code,
      amount: Math.max(0, a.closingDebit - a.closingCredit),
    }))
    .filter((r) => r.amount > 0);

  const maxRows = Math.max(liabRows.length, assetRows.length, 8);
  while (liabRows.length < maxRows) liabRows.push({ name: "", code: "", amount: 0 });
  while (assetRows.length < maxRows) assetRows.push({ name: "", code: "", amount: 0 });

  const totalLiabsAndEquity = report.totalLiabilities + report.totalEquity;

  return (
    <DocShell
      ref={ref}
      society={society}
      lang={lang}
      title={dict.documents.balanceSheetTitle}
      subtitle={`${dict.accounting.asOf} ${asOfStr}`}
      footerLeft={society.secretaryName || dict.documents.signatureSecretary}
      footerCenter={society.treasurerName || dict.documents.signatureTreasurer}
      footerRight={society.chairmanName || dict.documents.signatureChairman}
    >
      <table className="doc-table">
        <thead>
          <tr>
            <th colSpan={2} className="text-center">
              {dict.documents.liabilities}
            </th>
            <th className="w-28 text-right">₹</th>
            <th colSpan={2} className="text-center">
              {dict.documents.assets}
            </th>
            <th className="w-28 text-right">₹</th>
          </tr>
        </thead>
        <tbody>
          {liabRows.map((l, i) => {
            const a = assetRows[i];
            return (
              <tr key={i}>
                <td className="w-10 text-center text-[11px]">{l.name ? i + 1 : ""}</td>
                <td>
                  {l.code && <span className="font-mono text-[11px] mr-1.5">{l.code}</span>}
                  {l.name}
                </td>
                <td className="text-right font-mono text-[11px]">
                  {l.amount ? formatINR(l.amount) : ""}
                </td>
                <td className="w-10 text-center text-[11px]">{a.name ? i + 1 : ""}</td>
                <td>
                  {a.code && <span className="font-mono text-[11px] mr-1.5">{a.code}</span>}
                  {a.name}
                </td>
                <td className="text-right font-mono text-[11px]">
                  {a.amount ? formatINR(a.amount) : ""}
                </td>
              </tr>
            );
          })}
          <tr className="bg-[#f5f5f5]">
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-mono font-bold">
              {formatINR(totalLiabsAndEquity)}
            </td>
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-mono font-bold">{formatINR(report.totalAssets)}</td>
          </tr>
        </tbody>
      </table>
    </DocShell>
  );
});
