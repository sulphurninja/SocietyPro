"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSocieties } from "@/lib/hooks/use-societies";
import { Play, Building2, CalendarDays, CalendarRange, Zap } from "lucide-react";

interface ReportFilterProps {
  dict: Record<string, Record<string, string>>;
  role: string;
  mode: "range" | "point";
  value: { societyId: string; from: string; to: string; asOf: string };
  onChange: (v: { societyId: string; from: string; to: string; asOf: string }) => void;
  onGenerate: () => void;
  loading: boolean;
}

export function ReportFilter({
  dict,
  role,
  mode,
  value,
  onChange,
  onGenerate,
  loading,
}: ReportFilterProps) {
  const isSuper = role === "super_admin";
  const { societies } = useSocieties();
  const societyItems = useMemo(
    () => Object.fromEntries(societies.map((s) => [s._id, s.name])),
    [societies]
  );

  useEffect(() => {
    if (isSuper && !value.societyId && societies.length > 0) {
      onChange({ ...value, societyId: societies[0]._id });
    }
  }, [isSuper, value, societies, onChange]);

  function setPreset(preset: "thisMonth" | "lastMonth" | "fy" | "today") {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    if (preset === "thisMonth") {
      const from = new Date(y, m, 1);
      onChange({
        ...value,
        from: from.toISOString().slice(0, 10),
        to: now.toISOString().slice(0, 10),
      });
    } else if (preset === "lastMonth") {
      const from = new Date(y, m - 1, 1);
      const to = new Date(y, m, 0);
      onChange({
        ...value,
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
      });
    } else if (preset === "fy") {
      const fy = m < 3 ? y - 1 : y;
      const from = new Date(fy, 3, 1);
      onChange({
        ...value,
        from: from.toISOString().slice(0, 10),
        to: now.toISOString().slice(0, 10),
      });
    } else if (preset === "today") {
      onChange({ ...value, asOf: now.toISOString().slice(0, 10) });
    }
  }

  return (
    <Card className="p-4 mb-4 print:hidden">
      <div className="mb-3 flex items-center gap-2">
        <Zap className="h-3.5 w-3.5 text-primary" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {dict.accounting.generate}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {isSuper && (
          <div className="md:col-span-4">
            <Label className="text-xs text-muted-foreground">
              <Building2 className="inline w-3 h-3 mr-1" />
              {dict.nav.societies}
            </Label>
            <Select
              value={value.societyId}
              onValueChange={(v) => onChange({ ...value, societyId: v })}
              items={societyItems}
            >
              <SelectTrigger className="mt-1 h-10 w-full">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {societies.map((s) => (
                  <SelectItem key={s._id} value={s._id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {mode === "range" ? (
          <>
            <div className={isSuper ? "md:col-span-3" : "md:col-span-4"}>
              <Label className="text-xs text-muted-foreground">
                <CalendarDays className="inline w-3 h-3 mr-1" />
                {dict.accounting.from}
              </Label>
              <Input
                type="date"
                value={value.from}
                onChange={(e) => onChange({ ...value, from: e.target.value })}
                className="mt-1 h-10"
              />
            </div>
            <div className={isSuper ? "md:col-span-3" : "md:col-span-4"}>
              <Label className="text-xs text-muted-foreground">
                <CalendarDays className="inline w-3 h-3 mr-1" />
                {dict.accounting.to}
              </Label>
              <Input
                type="date"
                value={value.to}
                onChange={(e) => onChange({ ...value, to: e.target.value })}
                className="mt-1 h-10"
              />
            </div>
          </>
        ) : (
          <div className={isSuper ? "md:col-span-6" : "md:col-span-8"}>
            <Label className="text-xs text-muted-foreground">
              <CalendarRange className="inline w-3 h-3 mr-1" />
              {dict.accounting.asOf}
            </Label>
            <Input
              type="date"
              value={value.asOf}
              onChange={(e) => onChange({ ...value, asOf: e.target.value })}
              className="mt-1 h-10"
            />
          </div>
        )}
        <div className="md:col-span-2">
          <Button
            onClick={onGenerate}
            disabled={loading}
            className="w-full gap-1.5"
            size="lg"
          >
            <Play className="w-4 h-4" />
            {loading ? dict.common.loading : dict.accounting.generate}
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
        <span className="text-[11px] text-muted-foreground">
          {mode === "range"
            ? dict.accounting.from + " — " + dict.accounting.to
            : dict.accounting.asOf}
          :
        </span>
        {mode === "range" ? (
          <>
            <PresetButton onClick={() => setPreset("thisMonth")}>
              {dict.accounting.thisMonth || "This Month"}
            </PresetButton>
            <PresetButton onClick={() => setPreset("lastMonth")}>
              {dict.accounting.lastMonth || "Last Month"}
            </PresetButton>
            <PresetButton onClick={() => setPreset("fy")}>
              {dict.accounting.financialYear || "FY to date"}
            </PresetButton>
          </>
        ) : (
          <PresetButton onClick={() => setPreset("today")}>
            {dict.accounting.today || "Today"}
          </PresetButton>
        )}
      </div>
    </Card>
  );
}

function PresetButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-border bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-foreground"
    >
      {children}
    </button>
  );
}

export function useReportFilters(mode: "range" | "point") {
  const now = new Date();
  const fyStart = new Date(now.getFullYear(), 3, 1);
  const [value, setValue] = useState({
    societyId: "",
    from: fyStart.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
    asOf: now.toISOString().slice(0, 10),
  });
  return { value, setValue, mode };
}
