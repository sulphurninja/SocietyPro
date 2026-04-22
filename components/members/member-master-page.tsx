"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DocToolbar } from "@/components/documents/_shared/doc-toolbar";
import { MemberMasterDoc } from "@/components/documents/member-master";
import {
  ArrowLeft,
  User,
  Home,
  IdCard,
  UserCheck,
  Printer,
  BookOpenCheck,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Loader2,
  Save,
  LogOut,
} from "lucide-react";

interface Society {
  _id: string;
  name: string;
  nameMarathi?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  registrationNumber?: string;
  chairmanName?: string;
  secretaryName?: string;
  treasurerName?: string;
}

interface Form {
  name: string;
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

const EMPTY: Form = {
  name: "",
  phone: "",
  flatNumber: "",
  plotNumber: "",
  aadhaar: "",
  panCard: "",
  dateOfBirth: "",
  gender: "",
  caste: "",
  membershipDate: "",
  shareAmount: "",
  fullAddress: "",
  nomineeName: "",
  nomineeRelation: "",
  nomineeDob: "",
  nomineeRegistered: "",
  resignedOn: "",
  resignationReason: "",
  approvedOn: "",
};

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function MemberMasterPage({
  dict,
  lang,
  id,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  id: string;
}) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [society, setSociety] = useState<Society | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [docLang, setDocLang] = useState<"en" | "mr">(lang as "en" | "mr");
  const [printMode, setPrintMode] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const genderItems = useMemo(
    () => ({
      male: lang === "en" ? "Male" : "पुरुष",
      female: lang === "en" ? "Female" : "स्त्री",
      other: lang === "en" ? "Other" : "इतर",
    }),
    [lang]
  );

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/members/${id}`);
      const data = await res.json();
      if (res.ok && data.member) {
        const m = data.member;
        setEmail(m.email);
        setSociety(m.societyId);
        setForm({
          name: m.name || "",
          phone: m.phone || "",
          flatNumber: m.flatNumber || "",
          plotNumber: m.plotNumber || "",
          aadhaar: m.aadhaar || "",
          panCard: m.panCard || "",
          dateOfBirth: m.dateOfBirth ? new Date(m.dateOfBirth).toISOString().slice(0, 10) : "",
          gender: m.gender || "",
          caste: m.caste || "",
          membershipDate: m.membershipDate
            ? new Date(m.membershipDate).toISOString().slice(0, 10)
            : "",
          shareAmount: m.shareAmount ? String(m.shareAmount) : "",
          fullAddress: m.fullAddress || "",
          nomineeName: m.nominee?.name || "",
          nomineeRelation: m.nominee?.relation || "",
          nomineeDob: m.nominee?.dateOfBirth
            ? new Date(m.nominee.dateOfBirth).toISOString().slice(0, 10)
            : "",
          nomineeRegistered: m.nominee?.registeredOn
            ? new Date(m.nominee.registeredOn).toISOString().slice(0, 10)
            : "",
          resignedOn: m.resignation?.resignedOn
            ? new Date(m.resignation.resignedOn).toISOString().slice(0, 10)
            : "",
          resignationReason: m.resignation?.reason || "",
          approvedOn: m.resignation?.approvedOn
            ? new Date(m.resignation.approvedOn).toISOString().slice(0, 10)
            : "",
        });
      }
      setLoading(false);
    }
    void load();
  }, [id]);

  async function save() {
    setSaving(true);
    try {
      const body = {
        name: form.name,
        phone: form.phone,
        flatNumber: form.flatNumber,
        plotNumber: form.plotNumber,
        aadhaar: form.aadhaar,
        panCard: form.panCard,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        caste: form.caste,
        membershipDate: form.membershipDate || null,
        shareAmount: form.shareAmount ? parseFloat(form.shareAmount) : null,
        fullAddress: form.fullAddress,
        nominee: {
          name: form.nomineeName || undefined,
          relation: form.nomineeRelation || undefined,
          dateOfBirth: form.nomineeDob || undefined,
          registeredOn: form.nomineeRegistered || undefined,
        },
        resignation: {
          resignedOn: form.resignedOn || undefined,
          reason: form.resignationReason || undefined,
          approvedOn: form.approvedOn || undefined,
        },
      };
      const res = await fetch(`/api/members/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(lang === "en" ? "Member saved" : "सभासद जतन केला");
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed");
      }
    } finally {
      setSaving(false);
    }
  }

  function f<K extends keyof Form>(key: K) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm({ ...form, [key]: e.target.value }),
    };
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="inline-flex items-center gap-2 text-muted-foreground">
          <div className="h-3 w-3 animate-pulse rounded-full bg-primary/50" />
          {dict.common.loading}
        </div>
      </div>
    );
  }

  if (printMode && society) {
    return (
      <div>
        <DocToolbar
          lang={docLang}
          onToggleLanguage={() => setDocLang(docLang === "en" ? "mr" : "en")}
          targetRef={printRef}
          filename={`member-${form.flatNumber || id}.pdf`}
          title={dict.documents.memberMaster}
          dict={{
            print: dict.documents.print,
            downloadPdf: dict.documents.downloadPdf,
            switchLanguage: dict.documents.switchLanguage,
            switchLanguageEn: dict.documents.switchLanguageEn,
          }}
          backLabel={dict.common.back}
        />
        <div className="print:hidden px-4 pt-2">
          <Button variant="ghost" size="sm" onClick={() => setPrintMode(false)}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            {lang === "en" ? "Back to editor" : "संपादकाकडे परत"}
          </Button>
        </div>
        <MemberMasterDoc
          ref={printRef}
          member={{ ...form, email }}
          society={society}
          dict={dict}
          lang={docLang}
        />
      </div>
    );
  }

  const membershipYear = form.membershipDate
    ? new Date(form.membershipDate).getFullYear()
    : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/25 to-primary/5 text-lg font-semibold text-primary ring-1 ring-primary/20 shadow-sm">
              {initialsOf(form.name) || "?"}
            </div>
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <BookOpenCheck className="w-3.5 h-3.5" />
                {dict.documents.memberMaster}
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
                {form.name || (lang === "en" ? "Unnamed member" : "नाव नसलेला सभासद")}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {lang === "en"
                  ? "Full statutory member record — printable in English or Marathi."
                  : "पूर्ण वैधानिक सभासद नोंद — मराठी अथवा इंग्रजीत छपाईयोग्य."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild className="gap-2">
              <Link href={`/${lang}/dashboard/members`}>
                <ArrowLeft className="w-4 h-4" />
                {dict.common.back}
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setPrintMode(true)} className="gap-2">
              <Printer className="w-4 h-4" />
              {dict.documents.print}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main form column */}
        <div className="space-y-4">
          {/* Identity */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 ring-1 ring-sky-500/20">
                <User className="w-4 h-4 text-sky-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {lang === "en" ? "Personal Information" : "वैयक्तिक माहिती"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en" ? "Name, contact and basic details" : "नाव, संपर्क व मूलभूत तपशील"}
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.fullName}
                </Label>
                <Input className="h-10 w-full" {...f("name")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Mail className="inline w-3 h-3 mr-1" />
                  {dict.auth.email}
                </Label>
                <Input value={email} disabled className="h-10 w-full bg-muted/40" />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Phone className="inline w-3 h-3 mr-1" />
                  {dict.auth.phone}
                </Label>
                <Input className="h-10 w-full" {...f("phone")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Calendar className="inline w-3 h-3 mr-1" />
                  {dict.documents.dateOfBirth}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("dateOfBirth")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.gender}
                </Label>
                <Select
                  value={form.gender || undefined}
                  items={genderItems}
                  onValueChange={(v) => setForm({ ...form, gender: v ?? "" })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{genderItems.male}</SelectItem>
                    <SelectItem value="female">{genderItems.female}</SelectItem>
                    <SelectItem value="other">{genderItems.other}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.caste}
                </Label>
                <Input className="h-10 w-full" {...f("caste")} />
              </div>
            </div>
          </Card>

          {/* Identification */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 ring-1 ring-violet-500/20">
                <IdCard className="w-4 h-4 text-violet-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {lang === "en" ? "Identification" : "ओळख पत्र"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Government ID for statutory compliance"
                    : "वैधानिक अनुपालनासाठी शासकीय ओळख"}
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.aadhaar}
                </Label>
                <Input className="h-10 w-full font-mono tracking-wider" {...f("aadhaar")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.panCard}
                </Label>
                <Input className="h-10 w-full font-mono tracking-wider" {...f("panCard")} />
              </div>
            </div>
          </Card>

          {/* Address & membership */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/20">
                <Home className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {lang === "en" ? "Society & Address" : "सोसायटी व पत्ता"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en" ? "Flat, shares and full address" : "सदनिका, भाग व संपूर्ण पत्ता"}
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.flatNumber}
                </Label>
                <Input className="h-10 w-full" {...f("flatNumber")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.plotNumber}
                </Label>
                <Input className="h-10 w-full" {...f("plotNumber")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Calendar className="inline w-3 h-3 mr-1" />
                  {dict.documents.membershipDate}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("membershipDate")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.shareAmount}
                </Label>
                <Input type="number" className="h-10 w-full tabular-nums" {...f("shareAmount")} />
              </div>
              <div className="md:col-span-2">
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <MapPin className="inline w-3 h-3 mr-1" />
                  {dict.documents.fullAddress}
                </Label>
                <Textarea rows={2} {...f("fullAddress")} />
              </div>
            </div>
          </Card>

          {/* Nominee */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 ring-1 ring-amber-500/20">
                <UserCheck className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{dict.documents.nominee}</h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Statutory nominee on file for share transfer"
                    : "शेअर हस्तांतरणासाठी नोंदणीकृत वारसदार"}
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.nomineeName}
                </Label>
                <Input className="h-10 w-full" {...f("nomineeName")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.nomineeRelation}
                </Label>
                <Input className="h-10 w-full" {...f("nomineeRelation")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.nomineeDob}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("nomineeDob")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.nomineeRegistered}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("nomineeRegistered")} />
              </div>
            </div>
          </Card>

          {/* Resignation */}
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 ring-1 ring-rose-500/20">
                <LogOut className="w-4 h-4 text-rose-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{dict.documents.resignation}</h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en" ? "Leave or handover details" : "सोडल्याचा/हस्तांतराचा तपशील"}
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.resignedOn}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("resignedOn")} />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.approvedOn}
                </Label>
                <Input type="date" className="h-10 w-full" {...f("approvedOn")} />
              </div>
              <div className="md:col-span-2">
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.documents.reason}
                </Label>
                <Textarea rows={2} {...f("resignationReason")} />
              </div>
            </div>
          </Card>
        </div>

        {/* Sticky summary sidebar */}
        <aside className="lg:sticky lg:top-20 lg:h-fit space-y-4">
          <Card className="overflow-hidden p-0">
            <div className="relative bg-gradient-to-br from-primary/10 via-background to-background p-5">
              <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/10 blur-2xl" />
              <div className="relative flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 text-sm font-semibold text-primary ring-1 ring-primary/20">
                  {initialsOf(form.name) || "?"}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {form.name || (lang === "en" ? "New member" : "नवीन सभासद")}
                  </div>
                  {form.flatNumber && (
                    <div className="text-xs text-muted-foreground">
                      <Home className="inline w-3 h-3 mr-1" />
                      {form.flatNumber}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-5 space-y-3 border-t border-border/60">
              {society?.name && (
                <div className="flex items-start gap-2 text-xs">
                  <Home className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {lang === "en" ? "Society" : "सोसायटी"}
                    </div>
                    <div className="text-sm text-foreground">{society.name}</div>
                  </div>
                </div>
              )}
              {email && (
                <div className="flex items-start gap-2 text-xs">
                  <Mail className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {dict.auth.email}
                    </div>
                    <div className="text-sm text-foreground truncate">{email}</div>
                  </div>
                </div>
              )}
              {form.phone && (
                <div className="flex items-start gap-2 text-xs">
                  <Phone className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {dict.auth.phone}
                    </div>
                    <div className="text-sm text-foreground">{form.phone}</div>
                  </div>
                </div>
              )}
              {membershipYear && (
                <div className="flex items-start gap-2 text-xs">
                  <Calendar className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {dict.documents.membershipDate}
                    </div>
                    <div className="text-sm text-foreground">{form.membershipDate}</div>
                  </div>
                </div>
              )}
              {form.resignedOn && (
                <Badge
                  variant="outline"
                  className="gap-1.5 border-rose-500/20 bg-rose-500/10 text-rose-700"
                >
                  <LogOut className="w-3 h-3" />
                  {lang === "en" ? "Resigned" : "राजीनामा"}
                </Badge>
              )}
            </div>
          </Card>

          {/* Sticky action card */}
          <Card className="p-4">
            <Button onClick={save} disabled={saving} className="w-full gap-2">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? dict.common.loading : dict.common.save}
            </Button>
            <Button asChild variant="outline" className="mt-2 w-full">
              <Link href={`/${lang}/dashboard/members`}>{dict.common.cancel}</Link>
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
