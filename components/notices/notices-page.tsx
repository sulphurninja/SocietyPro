"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Loader2,
  Megaphone,
  Plus,
  Search,
  Building2,
  Sparkles,
  PartyPopper,
  AlertTriangle,
  Wrench,
  CalendarDays,
  User,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useSocieties } from "@/lib/hooks/use-societies";

type NoticeCategory = "general" | "maintenance" | "event" | "emergency";

interface NoticesPageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

interface PopulatedRef {
  _id?: string;
  name?: string;
}

interface NoticeRecord {
  _id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  createdAt: string;
  createdBy?: PopulatedRef | string;
  societyId?: PopulatedRef | string;
}

const CATEGORY_META: Record<
  NoticeCategory,
  { badge: string; chip: string; accent: string; icon: React.ReactNode }
> = {
  general: {
    badge: "bg-sky-500/10 text-sky-700 border-sky-500/20",
    chip: "from-sky-500/15 to-sky-500/5 ring-sky-500/20",
    accent: "text-sky-700",
    icon: <Megaphone className="h-4 w-4 text-sky-600" />,
  },
  maintenance: {
    badge: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    chip: "from-amber-500/15 to-amber-500/5 ring-amber-500/20",
    accent: "text-amber-700",
    icon: <Wrench className="h-4 w-4 text-amber-600" />,
  },
  event: {
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    chip: "from-emerald-500/15 to-emerald-500/5 ring-emerald-500/20",
    accent: "text-emerald-700",
    icon: <PartyPopper className="h-4 w-4 text-emerald-600" />,
  },
  emergency: {
    badge: "bg-rose-500/10 text-rose-700 border-rose-500/20",
    chip: "from-rose-500/15 to-rose-500/5 ring-rose-500/20",
    accent: "text-rose-700",
    icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
  },
};

function getPostedByName(notice: NoticeRecord): string | undefined {
  const ref = notice.createdBy;
  if (ref && typeof ref === "object" && "name" in ref && ref.name) {
    return ref.name;
  }
  return undefined;
}

function getSocietyName(notice: NoticeRecord): string | undefined {
  const ref = notice.societyId;
  if (ref && typeof ref === "object" && "name" in ref && ref.name) {
    return ref.name;
  }
  return undefined;
}

export function NoticesPage({ dict, lang, role }: NoticesPageProps) {
  const n = dict.notices;
  const c = dict.common;
  const auth = dict.auth;

  const { societies } = useSocieties();

  const societyItems = useMemo(
    () => ({
      all: `${c.all ?? "All"} ${dict.nav?.societies ?? "Societies"}`,
      ...Object.fromEntries(societies.map((s) => [s._id, s.name])),
    }),
    [societies, c.all, dict.nav?.societies]
  );

  const categoryFilterItems = useMemo(
    () => ({
      all: c.all,
      general: n.general,
      maintenance: n.maintenance,
      event: n.event,
      emergency: n.emergency,
    }),
    [c.all, n.general, n.maintenance, n.event, n.emergency]
  );

  const categoryFormItems = useMemo(
    () => ({
      general: n.general,
      maintenance: n.maintenance,
      event: n.event,
      emergency: n.emergency,
    }),
    [n.general, n.maintenance, n.event, n.emergency]
  );

  const canManage = role === "super_admin" || role === "society_admin";

  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | NoticeCategory>(
    "all"
  );
  const [societyFilter, setSocietyFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<NoticeCategory>("general");
  const [submitting, setSubmitting] = useState(false);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "mr" ? "mr-IN" : "en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    [lang]
  );

  const categoryLabel = useCallback(
    (key: NoticeCategory) => categoryFormItems[key],
    [categoryFormItems]
  );

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notices");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(auth.registerError);
        setNotices([]);
        return;
      }
      setNotices(Array.isArray(data.notices) ? data.notices : []);
    } catch {
      toast.error(auth.registerError);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  }, [auth.registerError]);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  useEffect(() => {
    if (!dialogOpen) return;
    setTitle("");
    setContent("");
    setCategory("general");
  }, [dialogOpen]);

  const filteredNotices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((notice) => {
      if (categoryFilter !== "all" && notice.category !== categoryFilter) {
        return false;
      }
      if (societyFilter !== "all") {
        const sid = notice.societyId;
        const socId =
          sid && typeof sid === "object" && "_id" in sid
            ? sid._id
            : String(sid ?? "");
        if (socId !== societyFilter) return false;
      }
      if (!q) return true;
      return notice.title.toLowerCase().includes(q);
    });
  }, [notices, search, categoryFilter, societyFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    let total = 0;
    let events = 0;
    let emergencies = 0;
    let monthCount = 0;
    for (const notice of notices) {
      total++;
      if (notice.category === "event") events++;
      if (notice.category === "emergency") emergencies++;
      const d = new Date(notice.createdAt);
      if (
        !Number.isNaN(d.getTime()) &&
        d.getMonth() === thisMonth &&
        d.getFullYear() === thisYear
      ) {
        monthCount++;
      }
    }
    return { total, events, emergencies, monthCount };
  }, [notices]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      toast.error(auth.registerError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          content: trimmedContent,
          category,
        }),
      });
      if (!res.ok) {
        toast.error(auth.registerError);
        return;
      }
      toast.success(c.save);
      setDialogOpen(false);
      await loadNotices();
    } catch {
      toast.error(auth.registerError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
              <Megaphone className="w-3.5 h-3.5" />
              {lang === "en" ? "Communication · Notices" : "संवाद · सूचना"}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {n.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {lang === "en"
                ? "Broadcast announcements, event invites and emergency alerts to every flat in seconds."
                : "प्रत्येक सदनिकेस काही सेकंदांत घोषणा, कार्यक्रम आमंत्रण व आपत्कालीन सूचना पोहोचवा."}
            </p>
          </div>
          {canManage && (
            <Button
              onClick={() => setDialogOpen(true)}
              size="lg"
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {n.addNotice}
            </Button>
          )}
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-sky-500/15 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <Megaphone className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">
              {lang === "en" ? "Total" : "एकूण"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.total}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "notices posted" : "सूचना"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <PartyPopper className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {n.event}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.events}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "event notices" : "कार्यक्रम सूचना"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-rose-500/15 to-rose-500/5 p-4 ring-1 ring-rose-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
              {n.emergency}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.emergencies}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "critical alerts" : "गंभीर इशारे"}
            </div>
          </div>
        </Card>
        <Card className="relative overflow-hidden border border-border/60 bg-gradient-to-br from-violet-500/15 to-violet-500/5 p-4 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <div className="rounded-lg bg-background/70 p-1.5 shadow-sm">
              <CalendarDays className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              {lang === "en" ? "This Month" : "या महिन्यात"}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tabular-nums">
              {stats.monthCount}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {lang === "en" ? "recent posts" : "नुकत्याच सूचना"}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {role === "super_admin" && societies.length > 0 && (
            <div className="md:col-span-3">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Building2 className="inline w-3 h-3 mr-1" />
                {dict.nav?.societies ?? "Societies"}
              </Label>
              <Select
                value={societyFilter}
                onValueChange={(v) => {
                  if (v) setSocietyFilter(v);
                }}
                items={societyItems}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {c.all} {dict.nav?.societies ?? "Societies"}
                  </SelectItem>
                  {societies.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div
            className={
              role === "super_admin" && societies.length > 0
                ? "md:col-span-3"
                : "md:col-span-4"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              <Tag className="inline w-3 h-3 mr-1" />
              {n.category}
            </Label>
            <Select
              value={categoryFilter}
              onValueChange={(v) =>
                setCategoryFilter((v as "all" | NoticeCategory) ?? "all")
              }
              items={categoryFilterItems}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{c.all}</SelectItem>
                <SelectItem value="general">{n.general}</SelectItem>
                <SelectItem value="maintenance">{n.maintenance}</SelectItem>
                <SelectItem value="event">{n.event}</SelectItem>
                <SelectItem value="emergency">{n.emergency}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div
            className={
              role === "super_admin" && societies.length > 0
                ? "md:col-span-6"
                : "md:col-span-8"
            }
          >
            <Label className="mb-1 block text-xs text-muted-foreground">
              {c.search}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search by notice title…"
                    : "शीर्षकाने शोधा…"
                }
                className="h-10 w-full pl-9"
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
                {n.noticeTitle}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {n.category}
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {n.postedBy}
              </TableHead>
              {role === "super_admin" && (
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {dict.nav?.societies ?? "Society"}
                </TableHead>
              )}
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {c.date}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={role === "super_admin" ? 5 : 4}
                  className="py-16 text-center text-muted-foreground"
                >
                  <div className="inline-flex items-center gap-2">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
                    {c.loading}
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredNotices.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={role === "super_admin" ? 5 : 4}
                  className="py-16 text-center"
                >
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                    <Megaphone className="h-6 w-6 text-muted-foreground/60" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {notices.length === 0 ? n.noNotices : c.noResults}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Post your first notice to keep residents informed."
                      : "रहिवाशांना माहिती देण्यासाठी पहिली सूचना प्रसिद्ध करा."}
                  </p>
                  {canManage && notices.length === 0 && (
                    <Button
                      size="sm"
                      className="mt-4 gap-1.5"
                      onClick={() => setDialogOpen(true)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {n.addNotice}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredNotices.map((notice) => {
                const meta = CATEGORY_META[notice.category];
                const postedBy = getPostedByName(notice);
                const societyName = getSocietyName(notice);
                return (
                  <TableRow key={notice._id} className="group">
                    <TableCell className="max-w-sm">
                      <div className="font-medium text-foreground">
                        {notice.title}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {notice.content.trim()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`gap-1.5 ${meta.badge}`}
                      >
                        {meta.icon}
                        {categoryLabel(notice.category)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 opacity-60" />
                        {postedBy ?? "—"}
                      </div>
                    </TableCell>
                    {role === "super_admin" && (
                      <TableCell className="text-sm text-muted-foreground">
                        {societyName ?? "—"}
                      </TableCell>
                    )}
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 opacity-60" />
                        <time dateTime={notice.createdAt}>
                          {dateFormatter.format(new Date(notice.createdAt))}
                        </time>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create notice dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg" showCloseButton>
          <form onSubmit={handlePublish}>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/20 to-sky-500/5 ring-1 ring-sky-500/30">
                  <Megaphone className="h-5 w-5 text-sky-600" />
                </div>
                <div>
                  <DialogTitle>{n.addNotice}</DialogTitle>
                  <DialogDescription>
                    {lang === "en"
                      ? "Publish an announcement visible to every member of this society."
                      : "या संस्थेच्या सर्व सभासदांना दिसणारी घोषणा प्रसिद्ध करा."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label
                  htmlFor="notice-title"
                  className="text-xs text-muted-foreground"
                >
                  {n.noticeTitle}
                </Label>
                <Input
                  id="notice-title"
                  name="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  autoComplete="off"
                  className="h-10 w-full"
                />
              </div>

              <div className="grid gap-2">
                <Label
                  htmlFor="notice-content"
                  className="text-xs text-muted-foreground"
                >
                  {n.content}
                </Label>
                <Textarea
                  id="notice-content"
                  name="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                  className="min-h-[140px] resize-y"
                />
              </div>

              <div className="grid gap-2">
                <Label
                  htmlFor="notice-category"
                  className="text-xs text-muted-foreground"
                >
                  {n.category}
                </Label>
                <Select
                  value={category}
                  onValueChange={(v) =>
                    setCategory((v as NoticeCategory) ?? "general")
                  }
                  items={categoryFormItems}
                >
                  <SelectTrigger
                    id="notice-category"
                    className="h-10 w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">{n.general}</SelectItem>
                    <SelectItem value="maintenance">{n.maintenance}</SelectItem>
                    <SelectItem value="event">{n.event}</SelectItem>
                    <SelectItem value="emergency">{n.emergency}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg border border-border bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 p-3 text-xs text-muted-foreground">
                <div className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {lang === "en"
                    ? "Notices are delivered instantly to every logged-in resident."
                    : "सूचना तत्काळ प्रत्येक लॉग-इन रहिवाशाला पोहोचतात."}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={submitting}
              >
                {c.cancel}
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                {c.submit}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
