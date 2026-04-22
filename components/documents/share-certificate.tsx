"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";
import { formatINR, numberToWords } from "@/lib/accounting/num-to-words";

interface Props {
  cert: {
    certificateNumber: string;
    sharesCount: number;
    faceValue: number;
    totalAmount: number;
    issueDate: string;
    notes?: string;
    memberId: {
      name?: string;
      flatNumber?: string;
      fullAddress?: string;
    };
    societyId: SocietyHeader & {
      registrationDate?: string;
      chairmanName?: string;
      secretaryName?: string;
      treasurerName?: string;
    };
  };
  dict: Record<string, Record<string, string>>;
  lang: "en" | "mr";
}

export const ShareCertificateDoc = forwardRef<HTMLDivElement, Props>(function ShareCertificateDoc(
  { cert, dict, lang },
  ref
) {
  const regDate = cert.societyId.registrationDate
    ? new Date(cert.societyId.registrationDate).toLocaleDateString("en-IN")
    : "";
  const issueStr = new Date(cert.issueDate).toLocaleDateString("en-IN");
  const distinctiveFrom = 1;
  const distinctiveTo = cert.sharesCount;

  return (
    <DocShell
      ref={ref}
      society={cert.societyId}
      lang={lang}
      title={dict.documents.shareCertTitle}
      className="relative"
      footerLeft={cert.societyId.secretaryName || dict.documents.signatureSecretary}
      footerCenter={cert.societyId.treasurerName || dict.documents.signatureTreasurer}
      footerRight={cert.societyId.chairmanName || dict.documents.signatureChairman}
    >
      <div className="border-4 border-double border-black p-6 relative">
        {/* Decorative corner ornaments */}
        <div className="absolute top-1 left-1 w-8 h-8 border-t-2 border-l-2 border-black" />
        <div className="absolute top-1 right-1 w-8 h-8 border-t-2 border-r-2 border-black" />
        <div className="absolute bottom-1 left-1 w-8 h-8 border-b-2 border-l-2 border-black" />
        <div className="absolute bottom-1 right-1 w-8 h-8 border-b-2 border-r-2 border-black" />

        <div className="grid grid-cols-2 text-[12px] mb-6">
          <div>
            <div>
              <span className="font-semibold">{dict.documents.registrationNo}:</span>{" "}
              {cert.societyId.registrationNumber || "—"}
            </div>
            {regDate && (
              <div>
                <span className="font-semibold">
                  {lang === "mr" ? "नोंदणी दिनांक" : "Registration Date"}:
                </span>{" "}
                {regDate}
              </div>
            )}
          </div>
          <div className="text-right">
            <div>
              <span className="font-semibold">{dict.accounting.certificateNumber}:</span>{" "}
              <span className="font-mono">{cert.certificateNumber}</span>
            </div>
            <div>
              <span className="font-semibold">{dict.documents.distinctiveNo}:</span>{" "}
              {distinctiveFrom} — {distinctiveTo}
            </div>
          </div>
        </div>

        <p className="text-center text-[14px] leading-8 my-8 px-4">
          {dict.documents.thisIsToCertify}{" "}
          <span className="inline-block min-w-[220px] font-bold border-b border-black px-2">
            {cert.memberId.name || "—"}
          </span>{" "}
          {cert.memberId.flatNumber && (
            <>
              ({dict.documents.flatNumber}:{" "}
              <span className="font-semibold">{cert.memberId.flatNumber}</span>){" "}
            </>
          )}
          {dict.documents.isTheRegisteredHolder}{" "}
          <span className="font-bold">{cert.sharesCount}</span>{" "}
          ({numberToWords(cert.sharesCount, lang)}) {dict.documents.sharesOf}
          <span className="font-bold">{cert.faceValue}</span> {dict.documents.eachFullyPaid}{" "}
          {dict.documents.inTheSociety}.
        </p>

        {cert.memberId.fullAddress && (
          <p className="text-center text-[11px] mb-6 px-8 italic">
            {cert.memberId.fullAddress}
          </p>
        )}

        <div className="grid grid-cols-3 gap-4 mb-4 text-[12px]">
          <div>
            <span className="font-semibold">{dict.accounting.sharesCount}:</span>{" "}
            {cert.sharesCount}
          </div>
          <div className="text-center">
            <span className="font-semibold">{dict.accounting.faceValue}:</span>{" "}
            ₹{cert.faceValue}
          </div>
          <div className="text-right">
            <span className="font-semibold">{dict.accounting.total}:</span>{" "}
            ₹{formatINR(cert.totalAmount)}
          </div>
        </div>

        <div className="text-center text-[12px] mt-8">
          <span className="font-semibold">{dict.documents.dateOfIssue}:</span> {issueStr}
        </div>
      </div>
    </DocShell>
  );
});
