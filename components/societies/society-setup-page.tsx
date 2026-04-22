"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Building2,
  Landmark,
  Users as UsersIcon,
  Receipt,
  Settings2,
  MapPin,
  Phone,
  Mail,
  Loader2,
  Save,
} from "lucide-react";

interface Form {
  name: string;
  nameMarathi: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  taluka: string;
  district: string;
  totalFlats: string;
  registrationNumber: string;
  registrationDate: string;
  chairmanName: string;
  secretaryName: string;
  treasurerName: string;
  contactEmail: string;
  contactPhone: string;
  bankName: string;
  bankAccount: string;
  bankIfsc: string;
  bankBranch: string;
  shareFaceValue: string;
}

const EMPTY: Form = {
  name: "",
  nameMarathi: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  taluka: "",
  district: "",
  totalFlats: "",
  registrationNumber: "",
  registrationDate: "",
  chairmanName: "",
  secretaryName: "",
  treasurerName: "",
  contactEmail: "",
  contactPhone: "",
  bankName: "",
  bankAccount: "",
  bankIfsc: "",
  bankBranch: "",
  shareFaceValue: "50",
};

export function SocietySetupPage({
  dict,
  lang,
  id,
}: {
  dict: Record<string, Record<string, string>>;
  lang: string;
  id: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/societies/${id}`);
      const data = await res.json();
      if (res.ok && data.society) {
        const s = data.society;
        setForm({
          name: s.name || "",
          nameMarathi: s.nameMarathi || "",
          address: s.address || "",
          city: s.city || "",
          state: s.state || "",
          pincode: s.pincode || "",
          taluka: s.taluka || "",
          district: s.district || "",
          totalFlats: String(s.totalFlats || ""),
          registrationNumber: s.registrationNumber || "",
          registrationDate: s.registrationDate
            ? new Date(s.registrationDate).toISOString().slice(0, 10)
            : "",
          chairmanName: s.chairmanName || "",
          secretaryName: s.secretaryName || "",
          treasurerName: s.treasurerName || "",
          contactEmail: s.contactEmail || "",
          contactPhone: s.contactPhone || "",
          bankName: s.bankName || "",
          bankAccount: s.bankAccount || "",
          bankIfsc: s.bankIfsc || "",
          bankBranch: s.bankBranch || "",
          shareFaceValue: String(s.shareFaceValue || 50),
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
        ...form,
        totalFlats: parseInt(form.totalFlats, 10) || 0,
        shareFaceValue: parseFloat(form.shareFaceValue) || 50,
        registrationDate: form.registrationDate || null,
      };
      const res = await fetch(`/api/societies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(lang === "en" ? "Society saved" : "सोसायटी जतन केली");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed");
      }
    } finally {
      setSaving(false);
    }
  }

  function field<K extends keyof Form>(key: K) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm({ ...form, [key]: e.target.value }),
    };
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-40 rounded-2xl bg-muted/60" />
          <div className="h-60 rounded-2xl bg-muted/40" />
          <div className="h-60 rounded-2xl bg-muted/40" />
        </div>
      </div>
    );
  }

  const sectionHeader = (
    icon: React.ReactNode,
    titleEn: string,
    titleMr: string,
    descEn: string,
    descMr: string
  ) => (
    <div className="mb-5 flex items-start gap-3 border-b border-border/60 pb-4">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/20">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-semibold">{lang === "en" ? titleEn : titleMr}</h3>
        <p className="text-[11px] text-muted-foreground">
          {lang === "en" ? descEn : descMr}
        </p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative">
          <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 gap-1">
            <Link href={`/${lang}/dashboard/societies`}>
              <ArrowLeft className="w-4 h-4" />
              {dict.common.back}
            </Link>
          </Button>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
            <Settings2 className="w-3.5 h-3.5" />
            {dict.nav.societySetup}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
            {form.name || dict.nav.societySetup}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {lang === "en"
              ? "Registration, office bearers, banking and statutory information. These details appear on every official document."
              : "नोंदणी, पदाधिकारी, बँकिंग व वैधानिक माहिती. हा तपशील प्रत्येक अधिकृत दस्तऐवजावर दिसतो."}
          </p>
        </div>
      </div>

      {/* Basic information */}
      <Card className="p-6">
        {sectionHeader(
          <Building2 className="w-5 h-5" />,
          "Identity",
          "ओळख",
          "Name, address and physical details",
          "नाव, पत्ता व भौतिक तपशील"
        )}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.societies.societyName}
            </Label>
            <Input {...field("name")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Name (Marathi)" : "नाव (मराठी)"}
            </Label>
            <Input {...field("nameMarathi")} className="mt-1 h-10" />
          </div>
          <div className="md:col-span-2">
            <Label className="text-xs text-muted-foreground">
              <MapPin className="inline w-3 h-3 mr-1" />
              {dict.societies.address}
            </Label>
            <Textarea rows={2} {...field("address")} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{dict.societies.city}</Label>
            <Input {...field("city")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{dict.societies.state}</Label>
            <Input {...field("state")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Taluka" : "तालुका"}
            </Label>
            <Input {...field("taluka")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "District" : "जिल्हा"}
            </Label>
            <Input {...field("district")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{dict.societies.pincode}</Label>
            <Input {...field("pincode")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.societies.totalFlats}
            </Label>
            <Input type="number" {...field("totalFlats")} className="mt-1 h-10" />
          </div>
        </div>
      </Card>

      {/* Registration */}
      <Card className="p-6">
        {sectionHeader(
          <Receipt className="w-5 h-5" />,
          "Registration",
          "नोंदणी",
          "Statutory registration and share capital settings",
          "वैधानिक नोंदणी व भाग भांडवल सेटिंग्स"
        )}
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.documents.registrationNo}
            </Label>
            <Input {...field("registrationNumber")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Registration Date" : "नोंदणी दिनांक"}
            </Label>
            <Input type="date" {...field("registrationDate")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.accounting.faceValue}
            </Label>
            <Input type="number" {...field("shareFaceValue")} className="mt-1 h-10" />
          </div>
        </div>
      </Card>

      {/* Office bearers */}
      <Card className="p-6">
        {sectionHeader(
          <UsersIcon className="w-5 h-5" />,
          "Office Bearers & Contact",
          "पदाधिकारी व संपर्क",
          "Chairman, secretary, treasurer and society contact details",
          "अध्यक्ष, सचिव, खजिनदार व संस्थेचा संपर्क"
        )}
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.documents.signatureChairman}
            </Label>
            <Input {...field("chairmanName")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.documents.signatureSecretary}
            </Label>
            <Input {...field("secretaryName")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {dict.documents.signatureTreasurer}
            </Label>
            <Input {...field("treasurerName")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              <Mail className="inline w-3 h-3 mr-1" />
              {lang === "en" ? "Contact Email" : "संपर्क ईमेल"}
            </Label>
            <Input type="email" {...field("contactEmail")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              <Phone className="inline w-3 h-3 mr-1" />
              {lang === "en" ? "Contact Phone" : "संपर्क दूरध्वनी"}
            </Label>
            <Input {...field("contactPhone")} className="mt-1 h-10" />
          </div>
        </div>
      </Card>

      {/* Banking */}
      <Card className="p-6">
        {sectionHeader(
          <Landmark className="w-5 h-5" />,
          "Banking",
          "बँकिंग",
          "Primary bank account for receipts and disbursements",
          "मुख्य बँक खाते — जमा व खर्चासाठी"
        )}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Bank Name" : "बँकेचे नाव"}
            </Label>
            <Input {...field("bankName")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Branch" : "शाखा"}
            </Label>
            <Input {...field("bankBranch")} className="mt-1 h-10" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              {lang === "en" ? "Account Number" : "खाते क्रमांक"}
            </Label>
            <Input {...field("bankAccount")} className="mt-1 h-10 font-mono" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">IFSC</Label>
            <Input {...field("bankIfsc")} className="mt-1 h-10 font-mono uppercase" />
          </div>
        </div>
      </Card>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-4 z-20 mx-auto w-[calc(100%-3rem)] max-w-3xl">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {lang === "en"
              ? "Changes are saved to the server"
              : "बदल सर्व्हरवर जतन केले जातात"}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild size="sm">
              <Link href={`/${lang}/dashboard/societies`}>{dict.common.cancel}</Link>
            </Button>
            <Button onClick={save} disabled={saving} size="sm" className="gap-1.5">
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving ? dict.common.loading : dict.common.save}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
