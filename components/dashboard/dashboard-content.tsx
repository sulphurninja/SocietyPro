"use client";

import { useEffect, useState } from "react";
import { StatsCard } from "./stats-card";
import { PageHeader } from "./page-header";
import {
  Building2,
  Users,
  UserCog,
  AlertTriangle,
  CreditCard,
  IndianRupee,
  Megaphone,
} from "lucide-react";

interface DashboardContentProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
  userName: string;
}

interface Stats {
  totalSocieties: number;
  totalMembers: number;
  totalStaff: number;
  openComplaints: number;
  pendingBills: number;
  totalCollected: number;
  activeNotices: number;
}

export function DashboardContent({ dict, role, userName }: DashboardContentProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats(data.stats);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const greeting = `${dict.dashboard.welcome}, ${userName.split(" ")[0]}`;

  const placeholder = "—";

  return (
    <div>
      <PageHeader title={greeting} description={dict.dashboard.overview} />

      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${loading ? "animate-pulse" : ""}`}>
        {role === "super_admin" && (
          <StatsCard
            title={dict.dashboard.totalSocieties}
            value={stats?.totalSocieties ?? placeholder}
            icon={<Building2 className="w-5 h-5" />}
            accent="violet"
          />
        )}
        {role !== "member" && (
          <StatsCard
            title={dict.dashboard.totalMembers}
            value={stats?.totalMembers ?? placeholder}
            icon={<Users className="w-5 h-5" />}
            accent="blue"
          />
        )}
        {role !== "member" && (
          <StatsCard
            title={dict.dashboard.totalStaff}
            value={stats?.totalStaff ?? placeholder}
            icon={<UserCog className="w-5 h-5" />}
            accent="cyan"
          />
        )}
        <StatsCard
          title={dict.dashboard.openComplaints}
          value={stats?.openComplaints ?? placeholder}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent="amber"
        />
        <StatsCard
          title={dict.dashboard.pendingPayments}
          value={stats?.pendingBills ?? placeholder}
          icon={<CreditCard className="w-5 h-5" />}
          accent="rose"
        />
        <StatsCard
          title={dict.dashboard.totalCollection}
          value={stats ? `₹${stats.totalCollected.toLocaleString("en-IN")}` : placeholder}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="emerald"
        />
        <StatsCard
          title={dict.dashboard.activeNotices}
          value={stats?.activeNotices ?? placeholder}
          icon={<Megaphone className="w-5 h-5" />}
          accent="primary"
        />
      </div>
    </div>
  );
}
