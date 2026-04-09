import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  className?: string;
  accent?: string;
}

export function StatsCard({ title, value, icon, trend, className, accent }: StatsCardProps) {
  const accentColors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    violet: "bg-violet-50 text-violet-600 border-violet-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-100",
    primary: "bg-primary/10 text-primary border-primary/15",
  };

  const iconColor = accent ? accentColors[accent] : "bg-muted text-muted-foreground border-transparent";

  return (
    <div
      className={cn(
        "bg-card rounded-xl border border-border p-5 hover:shadow-md hover:shadow-slate-200/50 transition-all duration-200 group",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
          {trend && (
            <p className="text-xs font-medium text-muted-foreground">{trend}</p>
          )}
        </div>
        <div className={cn("w-11 h-11 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-105", iconColor)}>
          {icon}
        </div>
      </div>
    </div>
  );
}
