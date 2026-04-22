"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  Shield,
  User,
  Lock,
  Globe,
  Mail,
  Phone,
  Home,
  UserCircle,
  Settings2,
} from "lucide-react";

interface ProfilePageProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
  role: string;
}

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  flatNumber?: string;
  preferredLanguage: string;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ProfilePage({ dict, lang, role }: ProfilePageProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState("en");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const languageItems = useMemo(
    () => ({
      en: dict.common.english ?? "English",
      mr: dict.common.marathi ?? "मराठी",
    }),
    [dict.common.english, dict.common.marathi]
  );

  useEffect(() => {
    fetch("/api/auth/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setName(data.user.name);
          setPhone(data.user.phone);
          setPreferredLang(data.user.preferredLanguage || "en");
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSaveProfile() {
    setSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), preferredLanguage: preferredLang }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to update");
        return;
      }
      const data = await res.json();
      setUser(data.user);
      toast.success(lang === "en" ? "Profile updated" : "प्रोफाइल अपडेट केले");
    } catch {
      toast.error("Failed to update");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (newPassword !== confirmPassword) {
      toast.error(lang === "en" ? "Passwords do not match" : "पासवर्ड जुळत नाहीत");
      return;
    }
    if (newPassword.length < 8) {
      toast.error(lang === "en" ? "Password must be at least 8 characters" : "पासवर्ड किमान 8 अक्षरांचा असावा");
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to change password");
        return;
      }
      toast.success(lang === "en" ? "Password changed" : "पासवर्ड बदलला");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error("Failed");
    } finally {
      setChangingPassword(false);
    }
  }

  const roleLabels: Record<string, string> = {
    super_admin: lang === "en" ? "Super Admin" : "सुपर प्रशासक",
    society_admin: lang === "en" ? "Society Admin" : "सोसायटी प्रशासक",
    member: lang === "en" ? "Resident" : "रहिवासी",
  };

  const roleTone: Record<string, string> = {
    super_admin: "border-violet-500/20 bg-violet-500/10 text-violet-700",
    society_admin: "border-sky-500/20 bg-sky-500/10 text-sky-700",
    member: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700",
  };

  const initials = initialsOf(name || user?.name || "");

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

  return (
    <div className="space-y-6 pb-8">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-background to-background p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/30 to-primary/5 text-2xl font-bold text-primary ring-1 ring-primary/20 shadow-sm">
              {initials || "?"}
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                <UserCircle className="w-3.5 h-3.5" />
                {dict.common.profile}
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground truncate">
                {user?.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={`gap-1.5 ${roleTone[role] ?? ""}`}>
                  <Shield className="w-3 h-3" />
                  {roleLabels[role] ?? role}
                </Badge>
                {user?.flatNumber && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-sky-500/20 bg-sky-500/10 text-sky-700"
                  >
                    <Home className="w-3 h-3" />
                    {user.flatNumber}
                  </Badge>
                )}
                {user?.email && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="w-3 h-3" />
                    {user.email}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="personal" className="gap-4">
        <TabsList>
          <TabsTrigger value="personal" className="gap-1.5">
            <User className="w-3.5 h-3.5" />
            {lang === "en" ? "Personal" : "वैयक्तिक"}
          </TabsTrigger>
          <TabsTrigger value="preferences" className="gap-1.5">
            <Settings2 className="w-3.5 h-3.5" />
            {lang === "en" ? "Preferences" : "प्राधान्ये"}
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            {lang === "en" ? "Security" : "सुरक्षा"}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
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
                  {lang === "en"
                    ? "How we address you and stay in touch"
                    : "आम्ही तुमच्याशी कसे संपर्क साधतो"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {dict.auth.name}
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Phone className="inline w-3 h-3 mr-1" />
                  {dict.auth.phone}
                </Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full"
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="mb-1 block text-xs text-muted-foreground">
                  <Mail className="inline w-3 h-3 mr-1" />
                  {dict.auth.email}
                </Label>
                <Input
                  value={user?.email || ""}
                  disabled
                  className="h-10 w-full bg-muted/40"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {lang === "en"
                    ? "Email changes require administrator assistance."
                    : "ईमेल बदलण्यासाठी प्रशासकाची मदत आवश्यक आहे."}
                </p>
              </div>
            </div>
            <Separator className="my-5" />
            <div className="flex justify-end">
              <Button onClick={handleSaveProfile} disabled={saving} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {dict.common.save}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/20">
                <Settings2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {lang === "en" ? "App Preferences" : "ऍप प्राधान्ये"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Your preferred interface language"
                    : "तुमची पसंतीची इंटरफेस भाषा"}
                </p>
              </div>
            </div>
            <div className="max-w-sm">
              <Label className="mb-1 block text-xs text-muted-foreground">
                <Globe className="inline w-3 h-3 mr-1" />
                {dict.common.language}
              </Label>
              <Select
                value={preferredLang}
                items={languageItems}
                onValueChange={(v) => {
                  if (v) setPreferredLang(v);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{dict.common.english}</SelectItem>
                  <SelectItem value="mr">{dict.common.marathi}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Separator className="my-5" />
            <div className="flex justify-end">
              <Button onClick={handleSaveProfile} disabled={saving} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {dict.common.save}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 ring-1 ring-rose-500/20">
                <Lock className="w-4 h-4 text-rose-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {lang === "en" ? "Change Password" : "पासवर्ड बदला"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Use a strong password of at least 8 characters."
                    : "किमान 8 अक्षरांचा मजबूत पासवर्ड वापरा."}
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {lang === "en" ? "Current Password" : "सध्याचा पासवर्ड"}
                </Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-10 w-full"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="mb-1 block text-xs text-muted-foreground">
                    {lang === "en" ? "New Password" : "नवीन पासवर्ड"}
                  </Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-10 w-full"
                    placeholder={lang === "en" ? "Min. 8 characters" : "किमान 8 अक्षरे"}
                    autoComplete="new-password"
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs text-muted-foreground">
                    {dict.auth.confirmPassword}
                  </Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-10 w-full"
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>
            <Separator className="my-5" />
            <div className="flex justify-end">
              <Button
                onClick={handleChangePassword}
                disabled={changingPassword || !currentPassword || !newPassword}
                className="gap-2"
              >
                {changingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                {lang === "en" ? "Update Password" : "पासवर्ड अपडेट करा"}
              </Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
