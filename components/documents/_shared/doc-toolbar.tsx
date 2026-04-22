"use client";

import { Button } from "@/components/ui/button";
import { Printer, Download, Languages, ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

interface DocToolbarProps {
  lang: "en" | "mr";
  onToggleLanguage: () => void;
  targetRef: React.RefObject<HTMLDivElement | null>;
  filename: string;
  backHref?: string;
  title?: string;
  dict: {
    print: string;
    downloadPdf: string;
    switchLanguage: string;
    switchLanguageEn: string;
  };
  backLabel?: string;
}

export function DocToolbar({
  lang,
  onToggleLanguage,
  targetRef,
  filename,
  backHref,
  title,
  dict,
  backLabel,
}: DocToolbarProps) {
  const isGenerating = useRef(false);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (isGenerating.current || !targetRef.current) return;
    isGenerating.current = true;
    setDownloading(true);
    try {
      const mod = await import("html2pdf.js");
      const html2pdf = (mod.default || mod) as unknown as (
        el: HTMLElement
      ) => {
        set: (opts: Record<string, unknown>) => ReturnType<typeof html2pdf>;
        save: () => Promise<void>;
      };
      await html2pdf(targetRef.current)
        .set({
          margin: 0,
          filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .save();
    } catch (err) {
      console.error("PDF download failed", err);
    } finally {
      isGenerating.current = false;
      setDownloading(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="print:hidden sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="max-w-[220mm] mx-auto flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          {backHref && (
            <Button asChild variant="ghost" size="sm" className="gap-1.5 -ml-2">
              <Link href={backHref}>
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">{backLabel || "Back"}</span>
              </Link>
            </Button>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 ring-1 ring-primary/20 flex-shrink-0">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            {title && (
              <div className="min-w-0">
                <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {lang === "en" ? "Document" : "दस्तऐवज"}
                </div>
                <h1 className="text-sm font-semibold text-foreground truncate">{title}</h1>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleLanguage}
            className="gap-1.5"
          >
            <Languages className="w-4 h-4" />
            <span className="hidden sm:inline">
              {lang === "en" ? dict.switchLanguageEn : dict.switchLanguage}
            </span>
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5">
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">{dict.print}</span>
          </Button>
          <Button
            size="sm"
            onClick={handleDownload}
            disabled={downloading}
            className="gap-1.5"
          >
            <Download className={`w-4 h-4 ${downloading ? "animate-bounce" : ""}`} />
            <span className="hidden sm:inline">
              {downloading
                ? lang === "en"
                  ? "Generating…"
                  : "तयार करत आहे…"
                : dict.downloadPdf}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
