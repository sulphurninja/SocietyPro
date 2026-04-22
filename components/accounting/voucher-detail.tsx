"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { PaymentVoucher } from "@/components/documents/payment-voucher";
import { CashReceipt } from "@/components/documents/cash-receipt";
import { JournalVoucher } from "@/components/documents/journal-voucher";
import { getDocDict } from "@/lib/doc-dicts";

interface VoucherLine {
  debit: number;
  credit: number;
  description?: string;
  account?: { code: string; nameEn: string; nameMr: string };
}

interface FullVoucher {
  _id: string;
  voucherNumber: string;
  voucherType: "Payment" | "Receipt" | "Journal" | "Contra";
  date: string;
  narration?: string;
  payeeName?: string;
  memberId?: { name?: string; flatNumber?: string };
  flatNumber?: string;
  totalAmount: number;
  paymentMode?: string;
  chequeNumber?: string;
  lines: VoucherLine[];
  societyId: {
    name: string;
    nameMarathi?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    registrationNumber?: string;
    contactPhone?: string;
    contactEmail?: string;
    chairmanName?: string;
    secretaryName?: string;
    treasurerName?: string;
  };
}

export function VoucherDetail({
  initialLang,
  id,
}: {
  initialLang: "en" | "mr";
  id: string;
}) {
  const [lang, setLang] = useState<"en" | "mr">(initialLang);
  const [voucher, setVoucher] = useState<FullVoucher | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);
  const dict = useMemo(() => getDocDict(lang), [lang]);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/vouchers/${id}`);
      const data = await res.json();
      if (res.ok) setVoucher(data.voucher);
      setLoading(false);
    }
    void load();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[220mm] px-4 py-10">
        <div className="animate-pulse space-y-4">
          <div className="h-14 rounded-xl bg-muted/60" />
          <div className="h-32 rounded-xl bg-muted/40" />
          <div className="h-64 rounded-xl bg-muted/40" />
          <div className="h-24 rounded-xl bg-muted/40" />
        </div>
      </div>
    );
  }
  if (!voucher) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
          <span className="text-2xl">·</span>
        </div>
        <p className="text-sm font-medium">{dict.common.noResults}</p>
      </div>
    );
  }

  const titleByType: Record<string, string> = {
    Payment: dict.documents.paymentVoucher,
    Receipt: dict.documents.cashReceipt,
    Journal: dict.accounting.journal,
    Contra: dict.accounting.contra,
  };

  return (
    <div>
      <DocToolbar
        lang={lang}
        onToggleLanguage={() => setLang(lang === "en" ? "mr" : "en")}
        targetRef={printRef}
        filename={`${voucher.voucherNumber}.pdf`}
        backHref={`/${initialLang}/dashboard/vouchers`}
        title={`${titleByType[voucher.voucherType]} · ${voucher.voucherNumber}`}
        dict={{
          print: dict.documents.print,
          downloadPdf: dict.documents.downloadPdf,
          switchLanguage: dict.documents.switchLanguage,
          switchLanguageEn: dict.documents.switchLanguageEn,
        }}
        backLabel={dict.common.back}
      />
      {voucher.voucherType === "Payment" && (
        <PaymentVoucher ref={printRef} voucher={voucher} dict={dict} lang={lang} />
      )}
      {voucher.voucherType === "Receipt" && (
        <CashReceipt ref={printRef} voucher={voucher} dict={dict} lang={lang} />
      )}
      {(voucher.voucherType === "Journal" || voucher.voucherType === "Contra") && (
        <JournalVoucher ref={printRef} voucher={voucher} dict={dict} lang={lang} />
      )}
    </div>
  );
}
