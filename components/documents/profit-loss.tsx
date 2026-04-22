"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AB {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  periodDebit: number;
  periodCredit: number;
}

interface Props {
  report: {
    income: AB[];
    expenses: AB[];
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    netLoss: number;
  };
  society: SocietyHeader & {
    chairmanName?: string;
    secretaryName?: string;
    treasurerName?: string;
  };
  from: Date;
  to: Date;
  dict: Record<string, Record<string, string>>;
  lang: "en" | "mr";
}

export const ProfitLossDoc = forwardRef<HTMLDivElement, Props>(function ProfitLossDoc(
  { report, society, from, to, dict, lang },
  ref
) {
  const fromStr = from.toLocaleDateString("en-IN");
  const toStr = to.toLocaleDateString("en-IN");

  const expenseRows = report.expenses.map((e) => ({
    name: lang === "mr" ? e.nameMr : e.nameEn,
    code: e.code,
    amount: Math.max(0, e.periodDebit - e.periodCredit),
  }));
  const incomeRows = report.income.map((i) => ({
    name: lang === "mr" ? i.nameMr : i.nameEn,
    code: i.code,
    amount: Math.max(0, i.periodCredit - i.periodDebit),
  }));

  // Pad both sides to match row counts for balanced visual layout
  const maxRows = Math.max(expenseRows.length, incomeRows.length, 8);
  while (expenseRows.length < maxRows) expenseRows.push({ name: "", code: "", amount: 0 });
  while (incomeRows.length < maxRows) incomeRows.push({ name: "", code: "", amount: 0 });

  return (
    <DocShell
      ref={ref}
      society={society}
      lang={lang}
      title={dict.documents.profitLossTitle}
      subtitle={`${dict.documents.forPeriod}: ${fromStr} — ${toStr}`}
      footerLeft={society.secretaryName || dict.documents.signatureSecretary}
      footerCenter={society.treasurerName || dict.documents.signatureTreasurer}
      footerRight={society.chairmanName || dict.documents.signatureChairman}
    >
      <table className="doc-table">
        <thead>
          <tr>
            <th colSpan={2} className="text-center">
              {dict.documents.expenses}
            </th>
            <th className="w-28 text-right">₹</th>
            <th colSpan={2} className="text-center">
              {dict.documents.incomeSection}
            </th>
            <th className="w-28 text-right">₹</th>
          </tr>
        </thead>
        <tbody>
          {expenseRows.map((exp, i) => {
            const inc = incomeRows[i];
            return (
              <tr key={i}>
                <td className="w-10 text-center text-[11px]">{exp.name ? i + 1 : ""}</td>
                <td>
                  {exp.code && <span className="font-mono text-[11px] mr-1.5">{exp.code}</span>}
                  {exp.name}
                </td>
                <td className="text-right font-mono text-[11px]">
                  {exp.amount ? formatINR(exp.amount) : ""}
                </td>
                <td className="w-10 text-center text-[11px]">{inc.name ? i + 1 : ""}</td>
                <td>
                  {inc.code && <span className="font-mono text-[11px] mr-1.5">{inc.code}</span>}
                  {inc.name}
                </td>
                <td className="text-right font-mono text-[11px]">
                  {inc.amount ? formatINR(inc.amount) : ""}
                </td>
              </tr>
            );
          })}
          {report.netProfit > 0 && (
            <tr>
              <td></td>
              <td className="font-bold italic">{dict.accounting.netProfit}</td>
              <td className="text-right font-mono font-bold text-[11px]">
                {formatINR(report.netProfit)}
              </td>
              <td colSpan={3}></td>
            </tr>
          )}
          {report.netLoss > 0 && (
            <tr>
              <td colSpan={3}></td>
              <td></td>
              <td className="font-bold italic">{dict.accounting.netLoss}</td>
              <td className="text-right font-mono font-bold text-[11px]">
                {formatINR(report.netLoss)}
              </td>
            </tr>
          )}
          <tr className="bg-[#f5f5f5]">
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-mono font-bold">
              {formatINR(report.totalExpense + report.netProfit)}
            </td>
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-mono font-bold">
              {formatINR(report.totalIncome + report.netLoss)}
            </td>
          </tr>
        </tbody>
      </table>
    </DocShell>
  );
});
