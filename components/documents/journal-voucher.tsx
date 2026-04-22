"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR } from "@/lib/accounting/num-to-words";

interface VoucherLine {
  debit: number;
  credit: number;
  description?: string;
  account?: { code: string; nameEn: string; nameMr: string };
}

interface Props {
  voucher: {
    voucherNumber: string;
    voucherType: string;
    date: string;
    narration?: string;
    totalAmount: number;
    lines: VoucherLine[];
    societyId: SocietyHeader & {
      chairmanName?: string;
      secretaryName?: string;
      treasurerName?: string;
    };
  };
  dict: Record<string, Record<string, string>>;
  lang: "en" | "mr";
}

export const JournalVoucher = forwardRef<HTMLDivElement, Props>(function JournalVoucher(
  { voucher, dict, lang },
  ref
) {
  const dateStr = new Date(voucher.date).toLocaleDateString("en-IN");
  const totalD = voucher.lines.reduce((s, l) => s + l.debit, 0);
  const totalC = voucher.lines.reduce((s, l) => s + l.credit, 0);

  return (
    <DocShell
      ref={ref}
      society={voucher.societyId}
      lang={lang}
      title={
        voucher.voucherType === "Contra"
          ? dict.accounting.contra
          : dict.accounting.journal
      }
      footerLeft={voucher.societyId.secretaryName || dict.documents.signatureSecretary}
      footerCenter={voucher.societyId.treasurerName || dict.documents.signatureTreasurer}
      footerRight={voucher.societyId.chairmanName || dict.documents.signatureChairman}
    >
      <div className="grid grid-cols-2 gap-4 mb-4 text-[12px]">
        <div>
          <span className="font-semibold">{dict.accounting.voucherNumber}:</span>{" "}
          <span className="font-mono">{voucher.voucherNumber}</span>
        </div>
        <div className="text-right">
          <span className="font-semibold">{dict.accounting.voucherDate}:</span> {dateStr}
        </div>
      </div>

      <table className="doc-table mb-4">
        <thead>
          <tr>
            <th>{dict.documents.accountHead}</th>
            <th>{dict.documents.particulars}</th>
            <th className="w-28 text-right">{dict.accounting.debit} ₹</th>
            <th className="w-28 text-right">{dict.accounting.credit} ₹</th>
          </tr>
        </thead>
        <tbody>
          {voucher.lines.map((l, i) => (
            <tr key={i}>
              <td>
                <span className="font-mono text-[11px] mr-1">{l.account?.code}</span>
                {lang === "mr" ? l.account?.nameMr || l.account?.nameEn : l.account?.nameEn}
              </td>
              <td className="text-[11px]">{l.description || "—"}</td>
              <td className="text-right font-mono">{l.debit > 0 ? formatINR(l.debit) : "—"}</td>
              <td className="text-right font-mono">{l.credit > 0 ? formatINR(l.credit) : "—"}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-bold font-mono">{formatINR(totalD)}</td>
            <td className="text-right font-bold font-mono">{formatINR(totalC)}</td>
          </tr>
        </tbody>
      </table>

      {voucher.narration && (
        <div className="text-[12px] mb-4">
          <span className="font-semibold">{dict.accounting.narration}: </span>
          {voucher.narration}
        </div>
      )}
    </DocShell>
  );
});
