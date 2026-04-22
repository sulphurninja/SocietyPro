"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR, numberToWords } from "@/lib/accounting/num-to-words";

interface VoucherLine {
  debit: number;
  credit: number;
  description?: string;
  account?: { code: string; nameEn: string; nameMr: string };
}

interface Props {
  voucher: {
    voucherNumber: string;
    date: string;
    narration?: string;
    payeeName?: string;
    memberId?: { name?: string; flatNumber?: string };
    flatNumber?: string;
    totalAmount: number;
    paymentMode?: string;
    chequeNumber?: string;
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

export const CashReceipt = forwardRef<HTMLDivElement, Props>(function CashReceipt(
  { voucher, dict, lang },
  ref
) {
  const amount = voucher.totalAmount;
  const creditLines = voucher.lines.filter((l) => l.credit > 0);
  const receivedFrom =
    voucher.memberId?.name || voucher.payeeName || "—";
  const flat = voucher.memberId?.flatNumber || voucher.flatNumber;
  const dateStr = new Date(voucher.date).toLocaleDateString("en-IN");

  return (
    <DocShell
      ref={ref}
      society={voucher.societyId}
      lang={lang}
      title={dict.documents.cashReceipt}
      subtitle={lang === "mr" ? "(जमा पावती)" : "(Jama Pavti)"}
      footerLeft={voucher.societyId.secretaryName || dict.documents.signatureSecretary}
      footerCenter={voucher.societyId.treasurerName || dict.documents.signatureTreasurer}
      footerRight={voucher.societyId.chairmanName || dict.documents.signatureChairman}
    >
      <div className="grid grid-cols-2 gap-4 mb-4 text-[12px]">
        <div>
          <span className="font-semibold">{dict.documents.receiptNumber}:</span>{" "}
          <span className="font-mono">{voucher.voucherNumber}</span>
        </div>
        <div className="text-right">
          <span className="font-semibold">{dict.accounting.voucherDate}:</span> {dateStr}
        </div>
      </div>

      <table className="doc-table mb-4">
        <tbody>
          <tr>
            <td className="w-40 font-semibold">{dict.documents.receivedFrom}</td>
            <td colSpan={3}>
              {receivedFrom}
              {flat && <span className="ml-2 text-[11px]">({dict.documents.flatNumber}: {flat})</span>}
            </td>
          </tr>
          <tr>
            <td className="font-semibold">{dict.accounting.paymentMode}</td>
            <td>
              {voucher.paymentMode
                ? dict.accounting[voucher.paymentMode] || voucher.paymentMode
                : "—"}
            </td>
            <td className="font-semibold">{dict.accounting.chequeNumber}</td>
            <td>{voucher.chequeNumber || "—"}</td>
          </tr>
        </tbody>
      </table>

      <table className="doc-table mb-4">
        <thead>
          <tr>
            <th className="w-12">र.नं.</th>
            <th>{dict.documents.particulars}</th>
            <th className="w-32 text-right">{dict.documents.amount} ₹</th>
          </tr>
        </thead>
        <tbody>
          {creditLines.map((l, i) => (
            <tr key={i}>
              <td className="text-center">{i + 1}</td>
              <td>
                <div className="font-medium">
                  {lang === "mr" ? l.account?.nameMr || l.account?.nameEn : l.account?.nameEn}
                </div>
                {l.description && (
                  <div className="text-[11px] text-black/70 mt-0.5">{l.description}</div>
                )}
              </td>
              <td className="text-right font-mono">{formatINR(l.credit)}</td>
            </tr>
          ))}
          {Array.from({ length: Math.max(0, 3 - creditLines.length) }).map((_, i) => (
            <tr key={`b-${i}`}>
              <td className="text-center">&nbsp;</td>
              <td>&nbsp;</td>
              <td>&nbsp;</td>
            </tr>
          ))}
          <tr>
            <td colSpan={2} className="text-right font-bold">
              {dict.accounting.total}
            </td>
            <td className="text-right font-bold font-mono">₹ {formatINR(amount)}</td>
          </tr>
        </tbody>
      </table>

      <div className="doc-box p-3 mb-4">
        <div className="text-[12px]">
          <span className="font-semibold">{dict.documents.amountInWords}: </span>
          <span className="italic">
            {dict.documents.rupees} {numberToWords(amount, lang)} {dict.documents.only}
          </span>
        </div>
      </div>

      {voucher.narration && (
        <div className="text-[12px] mb-4">
          <span className="font-semibold">{dict.accounting.narration}: </span>
          {voucher.narration}
        </div>
      )}
    </DocShell>
  );
});
