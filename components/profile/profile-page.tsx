"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Save, Shield, User, Lock, Globe } from "lucide-react";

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

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={dict.common.profile}
        description={lang === "en" ? "Manage your account settings" : "तुमच्या खात्याची सेटिंग्ज व्यवस्थापित करा"}
      />

      {/* Profile Header Card */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-5">
            <Avatar className="h-16 w-16 border-2 border-border">
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-white text-xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-foreground">{user?.name}</h2>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="secondary" className="gap-1.5">
                  <Shield className="w-3 h-3" />
                  {roleLabels[role]}
                </Badge>
                {user?.flatNumber && (
                  <Badge variant="outline">{user.flatNumber}</Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal Info */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            {lang === "en" ? "Personal Information" : "वैयक्तिक माहिती"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{dict.auth.name}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label>{dict.auth.phone}</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{dict.auth.email}</Label>
            <Input value={user?.email || ""} disabled className="h-10 bg-muted/50" />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-muted-foreground" />
              {dict.common.language}
            </Label>
            <Select value={preferredLang} onValueChange={(v) => { if (v) setPreferredLang(v); }}>
              <SelectTrigger className="h-10 w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">{dict.common.english}</SelectItem>
                <SelectItem value="mr">{dict.common.marathi}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Separator />
          <div className="flex justify-end">
            <Button onClick={handleSaveProfile} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {dict.common.save}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="w-4 h-4 text-muted-foreground" />
            {lang === "en" ? "Change Password" : "पासवर्ड बदला"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{lang === "en" ? "Current Password" : "सध्याचा पासवर्ड"}</Label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10"
              placeholder="••••••••"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{lang === "en" ? "New Password" : "नवीन पासवर्ड"}</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-10"
                placeholder="Min. 8 characters"
              />
            </div>
            <div className="space-y-2">
              <Label>{dict.auth.confirmPassword}</Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10"
                placeholder="••••••••"
              />
            </div>
          </div>
          <Separator />
          <div className="flex justify-end">
            <Button
              onClick={handleChangePassword}
              disabled={changingPassword || !currentPassword || !newPassword}
              variant="outline"
              className="gap-2"
            >
              {changingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {lang === "en" ? "Update Password" : "पासवर्ड अपडेट करा"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
