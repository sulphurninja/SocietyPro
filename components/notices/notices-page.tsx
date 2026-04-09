"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Loader2, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";

import { DataToolbar } from "@/components/dashboard/data-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { useSocieties } from "@/lib/hooks/use-societies";
import { cn } from "@/lib/utils";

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

function cardTopBorderClass(category: NoticeCategory): string {
  switch (category) {
    case "general":
      return "border-t-4 border-t-primary";
    case "maintenance":
      return "border-t-4 border-t-amber-500";
    case "event":
      return "border-t-4 border-t-emerald-500";
    case "emergency":
      return "border-t-4 border-t-destructive";
    default:
      return "border-t-4 border-t-border";
  }
}

function categoryBadgeProps(category: NoticeCategory): {
  variant: "outline" | "destructive";
  className?: string;
} {
  switch (category) {
    case "general":
      return {
        variant: "outline",
        className:
          "border-primary/60 bg-primary/5 text-primary hover:bg-primary/10",
      };
    case "maintenance":
      return {
        variant: "outline",
        className:
          "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300",
      };
    case "event":
      return {
        variant: "outline",
        className:
          "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
      };
    case "emergency":
      return { variant: "destructive" };
    default:
      return { variant: "outline" };
  }
}

export function NoticesPage({ dict, lang, role }: NoticesPageProps) {
  const n = dict.notices;
  const c = dict.common;
  const auth = dict.auth;

  const { societies } = useSocieties();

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

  const categoryItems = useMemo(
    () => ({
      general: n.general,
      maintenance: n.maintenance,
      event: n.event,
      emergency: n.emergency,
    }),
    [n.general, n.maintenance, n.event, n.emergency]
  );

  const categoryLabel = useCallback(
    (key: NoticeCategory) => categoryItems[key],
    [categoryItems]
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
    <div className="space-y-0">
      <PageHeader
        title={n.title}
        action={
          canManage ? (
            <Button onClick={() => setDialogOpen(true)} className="gap-2">
              <Plus className="size-4" aria-hidden />
              {n.addNotice}
            </Button>
          ) : undefined
        }
      />

      <DataToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={c.search}
      >
        <Select
          value={categoryFilter}
          onValueChange={(v) =>
            setCategoryFilter((v as "all" | NoticeCategory) ?? "all")
          }
        >
          <SelectTrigger
            className="h-9 w-full min-w-[11rem] sm:w-44 bg-muted/30 border-border/60"
            aria-label={n.category}
          >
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
        {role === "super_admin" && societies.length > 0 && (
          <Select
            value={societyFilter}
            onValueChange={(v) => {
              if (v) setSocietyFilter(v);
            }}
          >
            <SelectTrigger className="h-9 w-full min-w-[11rem] sm:w-48 bg-muted/30 border-border/60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{c.all} Societies</SelectItem>
              {societies.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </DataToolbar>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg" showCloseButton>
          <form onSubmit={handlePublish}>
            <DialogHeader>
              <DialogTitle>{n.addNotice}</DialogTitle>
              <DialogDescription className="sr-only">
                {n.noticeTitle}, {n.content}, {n.category}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="notice-title">{n.noticeTitle}</Label>
                <Input
                  id="notice-title"
                  name="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  autoComplete="off"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="notice-content">{n.content}</Label>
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
                <Label htmlFor="notice-category">{n.category}</Label>
                <Select
                  value={category}
                  onValueChange={(v) =>
                    setCategory((v as NoticeCategory) ?? "general")
                  }
                >
                  <SelectTrigger
                    id="notice-category"
                    className="w-full min-w-0"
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

      {loading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Card
              key={i}
              className="overflow-hidden border-border/60 bg-card/50 shadow-sm"
            >
              <div className="h-1 w-full animate-pulse bg-muted" />
              <CardHeader className="space-y-3 pb-2">
                <div className="h-4 w-3/4 max-w-[240px] animate-pulse rounded-md bg-muted" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-muted" />
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="space-y-2">
                  <div className="h-3 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <div className="size-4 shrink-0 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-36 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border/80 bg-muted/20 px-6 py-12 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted/50">
            <Megaphone
              className="size-7 text-muted-foreground"
              strokeWidth={1.5}
              aria-hidden
            />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {notices.length === 0 ? n.noNotices : c.noResults}
            </p>
            {notices.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                {c.search} · {n.category}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredNotices.map((notice) => {
            const postedBy = getPostedByName(notice);
            const societyName = getSocietyName(notice);
            const badge = categoryBadgeProps(notice.category);
            return (
              <Card
                key={notice._id}
                className={cn(
                  "flex flex-col overflow-hidden border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md",
                  cardTopBorderClass(notice.category)
                )}
              >
                <CardHeader className="gap-3 space-y-0 pb-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 text-base font-semibold leading-snug tracking-tight">
                      {notice.title}
                    </CardTitle>
                    <Badge
                      variant={badge.variant}
                      className={cn("shrink-0 font-medium", badge.className)}
                    >
                      {categoryLabel(notice.category)}
                    </Badge>
                  </div>
                  {role === "super_admin" && societyName ? (
                    <CardDescription className="line-clamp-1 text-xs">
                      {dict.nav.societies}: {societyName}
                    </CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent className="mt-auto flex flex-1 flex-col gap-4 pt-0">
                  <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {notice.content.trim()}
                  </p>
                  <div className="mt-auto space-y-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar
                        className="size-3.5 shrink-0 opacity-70"
                        aria-hidden
                      />
                      <time
                        dateTime={notice.createdAt}
                        className="font-medium text-foreground/80"
                      >
                        {dateFormatter.format(new Date(notice.createdAt))}
                      </time>
                    </div>
                    <p className="line-clamp-1">
                      <span className="font-medium text-foreground/90">
                        {n.postedBy}
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        {postedBy ?? "—"}
                      </span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
