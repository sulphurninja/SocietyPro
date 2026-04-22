"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface SocietyHeader {
  name: string;
  nameMarathi?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  registrationNumber?: string;
  registrationDate?: string | Date;
  contactPhone?: string;
  contactEmail?: string;
}

interface DocShellProps {
  society: SocietyHeader;
  lang: "en" | "mr";
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  footerLeft?: string;
  footerCenter?: string;
  footerRight?: string;
}

export const DocShell = forwardRef<HTMLDivElement, DocShellProps>(function DocShell(
  { society, lang, title, subtitle, children, className, footerLeft, footerCenter, footerRight },
  ref
) {
  const displayName = lang === "mr" && society.nameMarathi ? society.nameMarathi : society.name;
  const addressParts = [society.address, society.city, society.state, society.pincode].filter(
    Boolean
  );
  return (
    <div className="doc-print-root py-6">
      <div ref={ref} className={cn("doc-page", className)}>
        <div className="text-center border-b-2 border-black pb-3 mb-4">
          <h1 className="text-lg font-bold tracking-wide uppercase">{displayName}</h1>
          {addressParts.length > 0 && (
            <p className="text-[12px] mt-1">{addressParts.join(", ")}</p>
          )}
          <div className="flex justify-center gap-4 text-[11px] mt-1">
            {society.registrationNumber && (
              <span>
                {lang === "mr" ? "नोंदणी क्र." : "Reg. No."} {society.registrationNumber}
              </span>
            )}
            {society.contactPhone && <span>☎ {society.contactPhone}</span>}
            {society.contactEmail && <span>✉ {society.contactEmail}</span>}
          </div>
        </div>

        <div className="text-center mb-4">
          <h2 className="text-base font-bold inline-block border-b border-black pb-0.5 px-4">
            {title}
          </h2>
          {subtitle && <p className="text-[12px] mt-1 text-black/70">{subtitle}</p>}
        </div>

        <div className="text-[13px] leading-relaxed">{children}</div>

        {(footerLeft || footerCenter || footerRight) && (
          <div className="grid grid-cols-3 gap-6 mt-10 pt-6 text-[12px]">
            <div className="doc-signline">{footerLeft}</div>
            <div className="doc-signline">{footerCenter}</div>
            <div className="doc-signline">{footerRight}</div>
          </div>
        )}
      </div>
    </div>
  );
});
