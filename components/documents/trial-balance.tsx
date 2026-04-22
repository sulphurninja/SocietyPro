"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR } from "@/lib/accounting/num-to-words";

interface AccountBalance {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

interface Props {
  balances: AccountBalance[];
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

export const TrialBalanceDoc = forwardRef<HTMLDivElement, Props>(function TrialBalanceDoc(
  { balances, society, from, to, dict, lang },
  ref
) {
  const shown = balances.filter(
    (b) =>
      b.openingDebit + b.openingCredit + b.periodDebit + b.periodCredit + b.closingDebit + b.closingCredit >
      0
  );

  const totals = shown.reduce(
    (acc, b) => ({
      od: acc.od + b.openingDebit,
      oc: acc.oc + b.openingCredit,
      pd: acc.pd + b.periodDebit,
      pc: acc.pc + b.periodCredit,
      cd: acc.cd + b.closingDebit,
      cc: acc.cc + b.closingCredit,
    }),
    { od: 0, oc: 0, pd: 0, pc: 0, cd: 0, cc: 0 }
  );

  const fromStr = from.toLocaleDateString("en-IN");
  const toStr = to.toLocaleDateString("en-IN");

  return (
    <DocShell
      ref={ref}
      society={society}
      lang={lang}
      title={dict.documents.trialBalanceTitle}
      subtitle={`${dict.documents.forPeriod}: ${fromStr} — ${toStr}`}
      footerLeft={society.secretaryName || dict.documents.signatureSecretary}
      footerCenter={society.treasurerName || dict.documents.signatureTreasurer}
      footerRight={society.chairmanName || dict.documents.signatureChairman}
    >
      <table className="doc-table">
        <thead>
          <tr>
            <th rowSpan={2} className="w-12">र.नं.</th>
            <th rowSpan={2}>{dict.documents.accountHead}</th>
            <th colSpan={2} className="text-center">
              {dict.accounting.opening}
            </th>
            <th colSpan={2} className="text-center">
              {dict.accounting.period}
            </th>
            <th colSpan={2} className="text-center">
              {dict.accounting.closing}
            </th>
          </tr>
          <tr>
            <th className="text-right text-[11px]">{dict.accounting.debit}</th>
            <th className="text-right text-[11px]">{dict.accounting.credit}</th>
            <th className="text-right text-[11px]">{dict.accounting.debit}</th>
            <th className="text-right text-[11px]">{dict.accounting.credit}</th>
            <th className="text-right text-[11px]">{dict.accounting.debit}</th>
            <th className="text-right text-[11px]">{dict.accounting.credit}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((b, i) => (
            <tr key={b.accountId}>
              <td className="text-center">{i + 1}</td>
              <td>
                <span className="font-mono text-[11px] mr-1.5">{b.code}</span>
                {lang === "mr" ? b.nameMr : b.nameEn}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.openingDebit ? formatINR(b.openingDebit) : "—"}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.openingCredit ? formatINR(b.openingCredit) : "—"}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.periodDebit ? formatINR(b.periodDebit) : "—"}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.periodCredit ? formatINR(b.periodCredit) : "—"}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.closingDebit ? formatINR(b.closingDebit) : "—"}
              </td>
              <td className="text-right font-mono text-[11px]">
                {b.closingCredit ? formatINR(b.closingCredit) : "—"}
              </td>
            </tr>
          ))}
          <tr>
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.od)}</td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.oc)}</td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.pd)}</td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.pc)}</td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.cd)}</td>
            <td className="text-right font-mono font-bold text-[11px]">{formatINR(totals.cc)}</td>
          </tr>
        </tbody>
      </table>
    </DocShell>
  );
});
