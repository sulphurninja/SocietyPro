"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { ShareCertificateDoc } from "@/components/documents/share-certificate";
import { getDocDict } from "@/lib/doc-dicts";

interface CertPayload {
  _id: string;
  certificateNumber: string;
  sharesCount: number;
  faceValue: number;
  totalAmount: number;
  issueDate: string;
  notes?: string;
  memberId: {
    name?: string;
    flatNumber?: string;
    phone?: string;
    email?: string;
    fullAddress?: string;
  };
  societyId: {
    name: string;
    nameMarathi?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    registrationNumber?: string;
    registrationDate?: string;
    contactPhone?: string;
    contactEmail?: string;
    chairmanName?: string;
    secretaryName?: string;
    treasurerName?: string;
  };
}

export function CertificateDetail({
  initialLang,
  id,
}: {
  initialLang: "en" | "mr";
  id: string;
}) {
  const [lang, setLang] = useState<"en" | "mr">(initialLang);
  const [cert, setCert] = useState<CertPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);
  const dict = useMemo(() => getDocDict(lang), [lang]);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/shares/${id}`);
      const data = await res.json();
      if (res.ok) setCert(data.certificate);
      setLoading(false);
    }
    void load();
  }, [id]);

  if (loading)
    return (
      <div className="mx-auto max-w-[220mm] px-4 py-10">
        <div className="animate-pulse space-y-4">
          <div className="h-14 rounded-xl bg-muted/60" />
          <div className="h-[28rem] rounded-xl bg-muted/40" />
        </div>
      </div>
    );
  if (!cert)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
          <span className="text-2xl">·</span>
        </div>
        <p className="text-sm font-medium">{dict.common.noResults}</p>
      </div>
    );

  return (
    <div>
      <DocToolbar
        lang={lang}
        onToggleLanguage={() => setLang(lang === "en" ? "mr" : "en")}
        targetRef={printRef}
        filename={`share-certificate-${cert.certificateNumber}.pdf`}
        backHref={`/${initialLang}/dashboard/shares`}
        title={`${dict.documents.shareCertTitle} · ${cert.certificateNumber}`}
        dict={{
          print: dict.documents.print,
          downloadPdf: dict.documents.downloadPdf,
          switchLanguage: dict.documents.switchLanguage,
          switchLanguageEn: dict.documents.switchLanguageEn,
        }}
        backLabel={dict.common.back}
      />
      <ShareCertificateDoc ref={printRef} cert={cert} dict={dict} lang={lang} />
    </div>
  );
}
