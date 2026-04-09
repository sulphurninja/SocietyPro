"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowRight, Loader2 } from "lucide-react";

interface RegisterFormProps {
  dict: Record<string, Record<string, string>>;
  lang: string;
}

export function RegisterForm({ dict, lang }: RegisterFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const password = formData.get("password") as string;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || dict.auth.registerError);
        setLoading(false);
        return;
      }

      router.push(`/${lang}/dashboard`);
      router.refresh();
    } catch {
      toast.error(dict.auth.registerError);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-sm font-medium">
            {dict.auth.name}
          </Label>
          <Input
            id="name"
            name="name"
            placeholder="John Doe"
            required
            className="h-11 bg-slate-50/50 border-slate-200 focus:bg-white transition-colors"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone" className="text-sm font-medium">
            {dict.auth.phone}
          </Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            placeholder="+91 98765 43210"
            required
            className="h-11 bg-slate-50/50 border-slate-200 focus:bg-white transition-colors"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium">
          {dict.auth.email}
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="name@example.com"
          required
          className="h-11 bg-slate-50/50 border-slate-200 focus:bg-white transition-colors"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-medium">
          {dict.auth.password}
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="Min. 8 characters"
          required
          minLength={8}
          className="h-11 bg-slate-50/50 border-slate-200 focus:bg-white transition-colors"
        />
      </div>
      <Button type="submit" className="w-full h-11 font-semibold shadow-sm" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            {dict.auth.creatingAccount}
          </>
        ) : (
          <>
            {dict.auth.register}
            <ArrowRight className="w-4 h-4 ml-2" />
          </>
        )}
      </Button>
    </form>
  );
}
