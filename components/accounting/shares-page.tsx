"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSocieties } from "@/lib/hooks/use-societies";
import {
  Plus,
  Eye,
  Award,
  Search,
  Building2,
  Users,
  TrendingUp,
  Sparkles,
  PiggyBank,
} from "lucide-react";
import { formatINR } from "@/lib/accounting/num-to-words";

interface Certificate {
  _id: string;
  certificateNumber: string;
  sharesCount: number;
  faceValue: number;
  totalAmount: number;
  issueDate: string;
  memberId?: { _id: string; name: string; flatNumber?: string };
  societyId?: { _id: string; name: string };
}

interface Member {
  _id: string;
  name: string;
  flatNumber?: string;
}

export function SharesPage({
  dict,
  lang,
  role,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}) {
  const isSuper = role === "super_admin";
  const { societies } = useSocieties();
  const societyItems = useMemo(
    () => Object.fromEntries(societies.map((s) => [s._id, s.name])),
    [societies]
  );
  const [selectedSociety, setSelectedSociety] = useState("");
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const memberItems = useMemo(
    () =>
      Object.fromEntries(
        members.map((m) => [m._id, m.flatNumber ? `${m.name} (${m.flatNumber})` : m.name])
      ),
    [members]
  );
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    memberId: "",
    sharesCount: "10",
    faceValue: "50",
    issueDate: new Date().toISOString().slice(0, 10),
    paymentMode: "cash" as "cash" | "bank" | "upi" | "cheque",
    notes: "",
  });

  useEffect(() => {
    if (isSuper && !selectedSociety && societies.length > 0) {
      setSelectedSociety(societies[0]._id);
    }
  }, [isSuper, selectedSociety, societies]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = isSuper && selectedSociety ? `?societyId=${selectedSociety}` : "";
      const [certsRes, membersRes] = await Promise.all([
        fetch(`/api/shares${qs}`),
        fetch(`/api/members`),
      ]);
      const certsData = await certsRes.json();
      const membersData = await membersRes.json();
      if (certsRes.ok) setCertificates(certsData.certificates || []);
      if (membersRes.ok) {
        const allMembers = membersData.members || [];
        const filtered = isSuper
          ? allMembers.filter(
              (m: { societyId?: { _id?: string } | string }) =>
                String((m.societyId as { _id?: string })?._id || m.societyId) ===
                selectedSociety
            )
          : allMembers;
        setMembers(filtered);
      }
    } finally {
      setLoading(false);
    }
  }, [isSuper, selectedSociety]);

  useEffect(() => {
    if (!isSuper || selectedSociety) void load();
  }, [load, isSuper, selectedSociety]);

  async function issue() {
    if (!form.memberId) {
      toast.error(lang === "en" ? "Select a member" : "सभासद निवडा");
      return;
    }
    const res = await fetch("/api/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        sharesCount: parseInt(form.sharesCount, 10),
        faceValue: parseFloat(form.faceValue),
        ...(isSuper && selectedSociety ? { societyId: selectedSociety } : {}),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success(lang === "en" ? "Certificate issued" : "प्रमाणपत्र जारी केले");
      setOpen(false);
      setForm({
        memberId: "",
        sharesCount: "10",
        faceValue: "50",
        issueDate: new Date().toISOString().slice(0, 10),
        paymentMode: "cash",
        notes: "",
      });
      void load();
    } else {
      toast.error(data.error || "Failed");
    }
  }

  const filtered = useMemo(() => {
    if (!search) return certificates;
    const q = search.toLowerCase();
    return certificates.filter(
      (c) =>
        c.certificateNumber.toLowerCase().includes(q) ||
        (c.memberId?.name || "").toLowerCase().includes(q) ||
        (c.memberId?.flatNumber || "").toLowerCase().includes(q)
    );
  }, [certificates, search]);

  const stats = useMemo(() => {
    const totalShares = certificates.reduce((s, c) => s + c.sharesCount, 0);
    const totalCapital = certificates.reduce((s, c) => s + c.totalAmount, 0);
    const uniqueHolders = new Set(certificates.map((c) => c.memberId?._id).filter(Boolean))
      .size;
    return { count: certificates.length, totalShares, totalCapital, uniqueHolders };
  }, [certificates]);

  const dialogTotal =
    (parseInt(form.sharesCount || "0", 10) || 0) *
    (parseFloat(form.faceValue || "0") || 0);

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Award className="w-3.5 h-3.5" />
              {lang === "en" ? "Accounting · Share Capital" : "लेखा · भाग भांडवल"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {dict.nav.shares}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Issue share certificates to members and track society share capital."
                : "सभासदांना शेअर प्रमाणपत्र जारी करा व संस्थेच्या भाग भांडवलाचा मागोवा घ्या."}
            </p>
          </div>
          <Button
            onClick={() => setOpen(true)}
            disabled={isSuper && !selectedSociety}
            size="lg"
            className="gap-2"
          >
            <Plus className="w-4 h-4" />
            {dict.accounting.issueCertificate}
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Award className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              {lang === "en" ? "Certificates" : "प्रमाणपत्रे"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">{stats.count}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "issued" : "जारी केलेले"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "Holders" : "धारक"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">{stats.uniqueHolders}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "members" : "सभासद"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {lang === "en" ? "Total Shares" : "एकूण शेअर्स"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">{stats.totalShares}</div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "units" : "नग"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-amber-500/15 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <PiggyBank className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              {lang === "en" ? "Share Capital" : "भाग भांडवल"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              ₹{formatINR(stats.totalCapital)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "collected" : "जमा"}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          {isSuper && (
            <div className="md:w-64">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav.societies}
              </Label>
              <Select
                value={selectedSociety}
                onValueChange={setSelectedSociety}
                items={societyItems}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue
                    placeholder={lang === "en" ? "Select society" : "संस्था निवडा"}
                  />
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
          <div className="relative flex-1">
            <Label className="mb-1 block text-xs text-muted-foreground">
              {dict.common.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search by certificate number, member name or flat…"
                    : "प्रमाणपत्र क्रमांक, सभासद नाव किंवा फ्लॅटने शोधा…"
                }
                className="h-10 pl-9"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.certificateNumber}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.members.title}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.sharesCount}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.faceValue}
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.common.amount}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {dict.accounting.issueDate}
              </TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {dict.common.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Award className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {dict.accounting.noCertificates}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Issue your first certificate to start tracking share capital."
                      : "भाग भांडवलाचा मागोवा सुरू करण्यासाठी पहिले प्रमाणपत्र जारी करा."}
                  </p>
                  <Button
                    size="sm"
                    className="mt-4 gap-1.5"
                    onClick={() => setOpen(true)}
                    disabled={isSuper && !selectedSociety}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {dict.accounting.issueCertificate}
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <TableRow key={c._id} className="group">
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {c.certificateNumber}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{c.memberId?.name || "—"}</div>
                    {c.memberId?.flatNumber && (
                      <div className="text-[11px] text-muted-foreground">
                        {c.memberId.flatNumber}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {c.sharesCount}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                    ₹{c.faceValue}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                    ₹{formatINR(c.totalAmount)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(c.issueDate).toLocaleDateString(
                      lang === "mr" ? "mr-IN" : "en-IN"
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      asChild
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                    >
                      <Link href={`/${lang}/dashboard/shares/${c._id}`}>
                        <Eye className="w-4 h-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Issue certificate dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/20 to-violet-500/5 ring-1 ring-violet-500/30">
                <Award className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <DialogTitle>{dict.accounting.issueCertificate}</DialogTitle>
                <DialogDescription>
                  {lang === "en"
                    ? "Auto-posts Share Capital (Cr) and Cash/Bank (Dr) journal entry."
                    : "भाग भांडवल (Cr) व रोख/बँक (Dr) ची स्वयंचलित नोंद केली जाईल."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="text-xs text-muted-foreground">{dict.members.title}</Label>
              <Select
                value={form.memberId}
                onValueChange={(v) => setForm({ ...form, memberId: v })}
                items={memberItems}
              >
                <SelectTrigger className="mt-1 h-10 w-full">
                  <SelectValue
                    placeholder={lang === "en" ? "Select member" : "सभासद निवडा"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m._id} value={m._id}>
                      {m.name} {m.flatNumber ? `(${m.flatNumber})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                {dict.accounting.sharesCount}
              </Label>
              <Input
                type="number"
                value={form.sharesCount}
                onChange={(e) => setForm({ ...form, sharesCount: e.target.value })}
                className="mt-1 h-10"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                {dict.accounting.faceValue}
              </Label>
              <Input
                type="number"
                value={form.faceValue}
                onChange={(e) => setForm({ ...form, faceValue: e.target.value })}
                className="mt-1 h-10"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                {dict.accounting.issueDate}
              </Label>
              <Input
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="mt-1 h-10"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                {dict.accounting.paymentMode}
              </Label>
              <Select
                value={form.paymentMode}
                onValueChange={(v) =>
                  setForm({ ...form, paymentMode: v as typeof form.paymentMode })
                }
              >
                <SelectTrigger className="mt-1 h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{dict.accounting.cash}</SelectItem>
                  <SelectItem value="bank">{dict.accounting.bank}</SelectItem>
                  <SelectItem value="upi">{dict.accounting.upi}</SelectItem>
                  <SelectItem value="cheque">{dict.accounting.cheque}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label className="text-xs text-muted-foreground">
                {lang === "en" ? "Notes (optional)" : "नोट्स (पर्यायी)"}
              </Label>
              <Textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1"
              />
            </div>

            <div className="col-span-2 rounded-lg border border-border bg-gradient-to-r from-violet-500/5 via-violet-500/10 to-violet-500/5 p-3">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5" />
                  {dict.accounting.total}
                </div>
                <div className="font-mono text-lg font-semibold tabular-nums">
                  ₹{formatINR(dialogTotal)}
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  {form.sharesCount || 0} {lang === "en" ? "shares" : "शेअर्स"} ×
                  ₹{form.faceValue || 0}
                </span>
                <Badge variant="outline" className="font-normal">
                  {dict.accounting[form.paymentMode]}
                </Badge>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button onClick={issue}>{dict.accounting.issueCertificate}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
