"use client";

import { useEffect, useState } from "react";

export function HeroVisual() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="w-full aspect-[4/3] lg:aspect-auto lg:h-full" />;
  }

  return (
    <div className="relative w-full aspect-[4/3] lg:aspect-auto lg:h-full animate-slide-in-right delay-300">
      {/* Floating dashboard mockup */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full max-w-[420px] animate-float-slow">
          {/* Main card */}
          <div className="bg-white rounded-2xl shadow-2xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden">
            {/* Topbar */}
            <div className="h-10 bg-slate-50 border-b border-slate-100 flex items-center px-4 gap-2">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                <div className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                <div className="w-2.5 h-2.5 rounded-full bg-slate-200" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="h-5 w-32 bg-slate-100 rounded-md" />
              </div>
            </div>
            {/* Content */}
            <div className="p-5">
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: "Flats", value: "248", color: "bg-blue-500" },
                  { label: "Collected", value: "₹4.2L", color: "bg-emerald-500" },
                  { label: "Pending", value: "12", color: "bg-amber-500" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-slate-50 rounded-xl p-3 text-center">
                    <div className={`w-1.5 h-1.5 rounded-full ${stat.color} mx-auto mb-2`} />
                    <div className="text-base font-bold text-slate-800 tabular-nums">{stat.value}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>
              {/* List items */}
              <div className="space-y-2.5">
                {[
                  { w: "w-3/4", status: "bg-emerald-100 text-emerald-700", statusText: "Paid" },
                  { w: "w-1/2", status: "bg-amber-100 text-amber-700", statusText: "Due" },
                  { w: "w-2/3", status: "bg-emerald-100 text-emerald-700", statusText: "Paid" },
                  { w: "w-3/5", status: "bg-red-100 text-red-600", statusText: "Overdue" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50/80 animate-fade-up"
                    style={{ animationDelay: `${600 + i * 100}ms` }}
                  >
                    <div className="w-7 h-7 rounded-lg bg-slate-200/70 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className={`h-2.5 ${item.w} bg-slate-200 rounded-full`} />
                      <div className="h-2 w-16 bg-slate-100 rounded-full mt-1.5" />
                    </div>
                    <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${item.status}`}>
                      {item.statusText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Floating notification */}
          <div
            className="absolute -top-4 -right-4 bg-white rounded-xl shadow-lg shadow-slate-200/50 border border-slate-100 p-3 animate-float"
            style={{ animationDelay: "1s" }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-600">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-800">Payment received</div>
                <div className="text-[10px] text-slate-400">Flat A-204 · ₹3,500</div>
              </div>
            </div>
          </div>

          {/* Floating badge */}
          <div
            className="absolute -bottom-2 -left-4 bg-white rounded-xl shadow-lg shadow-slate-200/50 border border-slate-100 px-3 py-2 animate-float"
            style={{ animationDelay: "2s" }}
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-800">248 members</div>
                <div className="text-[10px] text-slate-400">All synced</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
