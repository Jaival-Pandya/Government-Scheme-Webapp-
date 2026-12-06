"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CATEGORIES, STATES, OCCUPATION_LABELS } from "./constants";
import type { PublicUser } from "./types";
import { Loader2, UserRound, Lock } from "lucide-react";

type Props = {
  user: PublicUser;
  onSaved: (user: PublicUser) => void;
  onStartQuestionnaire?: () => void;
};

export default function ProfileTab({ user, onSaved, onStartQuestionnaire }: Props) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone ?? "",
    dateOfBirth: user.dateOfBirth ?? "",
    gender: user.gender ?? "",
    state: user.state ?? "",
    occupation: user.occupation ?? "",
    annualIncome: user.annualIncome !== null ? String(user.annualIncome) : "",
    socialCategory: user.socialCategory ?? "",
    landAcres: user.landAcres !== null ? String(user.landAcres) : "",
    hasDisability: user.hasDisability,
    interests: user.interests,
  });

  useEffect(() => {
    setForm({
      name: user.name,
      phone: user.phone ?? "",
      dateOfBirth: user.dateOfBirth ?? "",
      gender: user.gender ?? "",
      state: user.state ?? "",
      occupation: user.occupation ?? "",
      annualIncome: user.annualIncome !== null ? String(user.annualIncome) : "",
      socialCategory: user.socialCategory ?? "",
      landAcres: user.landAcres !== null ? String(user.landAcres) : "",
      hasDisability: user.hasDisability,
      interests: user.interests,
    });
  }, [user]);

  const toggleInterest = (key: string, checked: boolean) =>
    setForm((f) => ({
      ...f,
      interests: checked ? [...f.interests, key] : f.interests.filter((i) => i !== key),
    }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          dateOfBirth: form.dateOfBirth || undefined,
          gender: form.gender || undefined,
          state: form.state || undefined,
          occupation: form.occupation || undefined,
          annualIncome: form.annualIncome === "" ? undefined : Number(form.annualIncome),
          socialCategory: form.socialCategory || undefined,
          landAcres: form.landAcres === "" ? undefined : Number(form.landAcres),
          hasDisability: form.hasDisability,
          interests: form.interests,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      onSaved(data.user);
      toast({ title: "Profile saved", description: "Your matches have been refreshed with the new details." });
    } catch (err) {
      toast({ title: "Could not save", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3 items-start">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserRound className="h-5 w-5 text-primary" aria-hidden /> Your profile
          </CardTitle>
          <CardDescription>The more the engine knows, the sharper your matches. Everything here stays private to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pname">Full name</Label>
                <Input id="pname" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pphone">Mobile number</Label>
                <Input id="pphone" type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="98765 43210" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pdob">Date of birth</Label>
                <Input id="pdob" type="date" value={form.dateOfBirth} onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={form.gender} onValueChange={(v) => setForm((f) => ({ ...f, gender: v === "skip" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Prefer not to say</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>State</Label>
                <Select value={form.state} onValueChange={(v) => setForm((f) => ({ ...f, state: v === "skip" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="skip">Not specified</SelectItem>
                    {STATES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Occupation</Label>
                <Select value={form.occupation} onValueChange={(v) => setForm((f) => ({ ...f, occupation: v === "skip" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select occupation" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Not specified</SelectItem>
                    {Object.entries(OCCUPATION_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pincome">Annual family income (₹)</Label>
                <Input id="pincome" type="number" min="0" step="1000" value={form.annualIncome} onChange={(e) => setForm((f) => ({ ...f, annualIncome: e.target.value }))} placeholder="e.g. 180000" />
              </div>
              <div className="space-y-2">
                <Label>Social category</Label>
                <Select value={form.socialCategory} onValueChange={(v) => setForm((f) => ({ ...f, socialCategory: v === "skip" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Prefer not to say</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="obc">OBC</SelectItem>
                    <SelectItem value="sc">SC</SelectItem>
                    <SelectItem value="st">ST</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pland">Farmland owned (acres)</Label>
                <Input id="pland" type="number" min="0" step="0.1" value={form.landAcres} onChange={(e) => setForm((f) => ({ ...f, landAcres: e.target.value }))} placeholder="e.g. 1.5" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.hasDisability} onCheckedChange={(c) => setForm((f) => ({ ...f, hasDisability: c === true }))} />
                  I hold a disability (UDID) certificate
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>What kind of support are you looking for?</Label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = form.interests.includes(c.key);
                  return (
                    <label
                      key={c.key}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
                      }`}
                    >
                      <Checkbox
                        className="sr-only"
                        checked={active}
                        onCheckedChange={(c2) => toggleInterest(c.key, c2 === true)}
                      />
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                      {c.label}
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">Used by the matching engine only — never shown publicly.</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden />}
                {busy ? "Saving…" : "Save profile & refresh matches"}
              </Button>
              {onStartQuestionnaire && (
                <Button type="button" variant="outline" onClick={onStartQuestionnaire}>
                  Retake guided questionnaire
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Profile strength</CardTitle>
            <CardDescription>Stronger profiles get sharper matches.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-bold text-primary">{user.profileCompleteness}%</span>
              <span className="text-xs text-muted-foreground">complete</span>
            </div>
            <Progress value={user.profileCompleteness} className="h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-primary" aria-hidden /> Privacy &amp; security
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2">
            <p>Your password is stored as a salted scrypt hash — even we cannot read it.</p>
            <p>Profile data is used for one purpose only: matching you to schemes you qualify for.</p>
            <p>Signed in as <span className="font-medium text-foreground">{user.email}</span></p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
