"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Waypoints as Bridge, Sparkles, ShieldCheck, Bell, FileCheck2 } from "lucide-react";
import type { PublicUser } from "./types";

type Props = { onAuthed: (user: PublicUser) => void };

export default function AuthScreen({ onAuthed }: Props) {
  const { toast } = useToast();
  const [mode, setMode] = useState("signin");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const url = mode === "signin" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "signin" ? { email: form.email, password: form.password } : form;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      toast({ title: mode === "signin" ? `Welcome back, ${data.user.name}!` : `Account created. Welcome, ${data.user.name}!` });
      onAuthed(data.user);
    } catch (err) {
      toast({ title: "Could not continue", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background">
      <header className="px-4 sm:px-6 py-4 flex items-center gap-2 max-w-6xl mx-auto w-full">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Bridge className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-lg font-bold tracking-tight">BenefitBridge</span>
        <Badge variant="outline" className="ml-2 hidden sm:inline-flex border-emerald-200 text-emerald-700 bg-emerald-50">
          Government schemes, matched to you
        </Badge>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-2 gap-10 items-center">
        <section className="space-y-6">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
            Every scheme you deserve,
            <span className="text-primary"> found in one place.</span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-lg">
            India runs thousands of welfare schemes. BenefitBridge learns who you are — farmer, student, mother,
            entrepreneur — and quietly finds the ones you actually qualify for, then helps you apply in minutes.
          </p>
          <ul className="space-y-3">
            {[
              { icon: Sparkles, text: "Smart matching engine scores every scheme against your profile" },
              { icon: FileCheck2, text: "One simplified application form, pre-filled from your details" },
              { icon: Bell, text: "You are alerted the moment a new scheme fits you" },
              { icon: ShieldCheck, text: "Your data stays encrypted and private — never sold, never shared" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="text-sm sm:text-base text-foreground/90">{text}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            21 central &amp; state schemes seeded · new schemes launched through the demo trigger live notifications
          </p>
        </section>

        <Card className="border shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">{mode === "signin" ? "Sign in to your account" : "Create your free account"}</CardTitle>
            <CardDescription>
              {mode === "signin" ? "Pick up where you left off — your matches are waiting." : "Takes less than a minute. No documents needed to start."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={mode} onValueChange={setMode}>
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
              </TabsList>
              <form onSubmit={submit} className="space-y-4">
                <TabsContent value="signin" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" required placeholder="you@example.com" value={form.email} onChange={set("email")} autoComplete="email" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" required placeholder="••••••••" value={form.password} onChange={set("password")} autoComplete="current-password" />
                  </div>
                </TabsContent>
                <TabsContent value="signup" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" required placeholder="e.g. Ramesh Kumar" value={form.name} onChange={set("name")} autoComplete="name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email2">Email</Label>
                    <Input id="email2" type="email" required placeholder="you@example.com" value={form.email} onChange={set("email")} autoComplete="email" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Mobile number <span className="text-muted-foreground">(optional)</span></Label>
                    <Input id="phone" type="tel" placeholder="98765 43210" value={form.phone} onChange={set("phone")} autoComplete="tel" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password2">Password <span className="text-muted-foreground">(min 6 characters)</span></Label>
                    <Input id="password2" type="password" required minLength={6} placeholder="••••••••" value={form.password} onChange={set("password")} autoComplete="new-password" />
                  </div>
                </TabsContent>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create my account"}
                </Button>
              </form>
            </Tabs>
            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground text-center">
              Passwords are stored only as salted scrypt hashes. Your profile is used solely to match schemes.
            </p>
          </CardContent>
        </Card>
      </main>

      <footer className="mt-auto border-t bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 justify-between">
          <span>© {new Date().getFullYear()} BenefitBridge · Demo build</span>
          <span>Scheme data is illustrative — always verify on official portals before applying.</span>
        </div>
      </footer>
    </div>
  );
}
