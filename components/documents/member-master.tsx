"use client";

import { forwardRef } from "react";
import { DocShell, type SocietyHeader } from "./_shared/doc-shell";

interface MemberForm {
  name: string;
  email: string;
  phone: string;
  flatNumber: string;
  plotNumber: string;
  aadhaar: string;
  panCard: string;
  dateOfBirth: string;
  gender: string;
  caste: string;
  membershipDate: string;
  shareAmount: string;
  fullAddress: string;
  nomineeName: string;
  nomineeRelation: string;
  nomineeDob: string;
  nomineeRegistered: string;
  resignedOn: string;
  resignationReason: string;
  approvedOn: string;
}

interface Props {
  member: MemberForm;
  society: SocietyHeader & {
    chairmanName?: string;
    secretaryName?: string;
    treasurerName?: string;
  };
  dict: Record<string, Record<string, string>>;
  lang: "en" | "mr";
}

function fmtDate(d: string) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleDateString("en-IN");
  } catch {
    return d;
  }
}

export const MemberMasterDoc = forwardRef<HTMLDivElement, Props>(function MemberMasterDoc(
  { member, society, dict, lang },
  ref
) {
  const rows: { label: string; value: string }[] = [
    { label: dict.documents.fullName, value: member.name },
    { label: dict.documents.flatNumber, value: member.flatNumber },
    { label: dict.documents.plotNumber, value: member.plotNumber },
    { label: dict.auth.phone, value: member.phone },
    { label: dict.auth.email, value: member.email },
    { label: dict.documents.dateOfBirth, value: fmtDate(member.dateOfBirth) },
    {
      label: dict.documents.gender,
      value:
        member.gender === "male"
          ? lang === "en"
            ? "Male"
            : "पुरुष"
          : member.gender === "female"
            ? lang === "en"
              ? "Female"
              : "स्त्री"
            : member.gender === "other"
              ? lang === "en"
                ? "Other"
                : "इतर"
              : "",
    },
    { label: dict.documents.caste, value: member.caste },
    { label: dict.documents.aadhaar, value: member.aadhaar },
    { label: dict.documents.panCard, value: member.panCard },
    { label: dict.documents.membershipDate, value: fmtDate(member.membershipDate) },
    { label: dict.documents.shareAmount, value: member.shareAmount ? `₹${member.shareAmount}` : "" },
    { label: dict.documents.fullAddress, value: member.fullAddress },
    { label: dict.documents.nomineeName, value: member.nomineeName },
    { label: dict.documents.nomineeRelation, value: member.nomineeRelation },
    { label: dict.documents.nomineeDob, value: fmtDate(member.nomineeDob) },
    { label: dict.documents.nomineeRegistered, value: fmtDate(member.nomineeRegistered) },
    { label: dict.documents.resignedOn, value: fmtDate(member.resignedOn) },
    { label: dict.documents.approvedOn, value: fmtDate(member.approvedOn) },
    { label: dict.documents.reason, value: member.resignationReason },
  ];

  return (
    <DocShell
      ref={ref}
      society={society}
      lang={lang}
      title={dict.documents.memberMaster}
      footerLeft={society.secretaryName || dict.documents.signatureSecretary}
      footerCenter={society.treasurerName || dict.documents.signatureTreasurer}
      footerRight={society.chairmanName || dict.documents.signatureChairman}
    >
      <table className="doc-table">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="w-10 text-center text-[11px]">{i + 1}</td>
              <td className="w-[45%] font-semibold">{r.label}</td>
              <td>{r.value || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 text-[11px] text-black/70">
        {lang === "en"
          ? "I hereby declare that the information provided above is true and complete to the best of my knowledge."
          : "वरील सर्व माहिती माझ्या माहितीनुसार खरी व पूर्ण आहे असे मी घोषित करतो/करते."}
      </div>
    </DocShell>
  );
});
