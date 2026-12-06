"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { categoryMeta } from "./constants";
import { statusMeta } from "./scheme-card";
import type { Match, PublicUser } from "./types";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  FileCheck2,
  Landmark,
  Gift,
  ClipboardList,
  Loader2,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  CalendarCheck,
  ListOrdered,
  ShieldAlert,
} from "lucide-react";

type Props = {
  match: Match | null;
  user: PublicUser;
  onClose: () => void;
  onApplied: () => void;
  onToggleSave?: (schemeId: string) => void;
};

export default function SchemeDialog({ match, user, onClose, onApplied, onToggleSave }: Props) {
  const { toast } = useToast();
  const [step, setStep] = useState<"detail" | "apply">("detail");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Pre-filled, simplified application form — pulled from the stored profile.
  const [form, setForm] = useState({ address: "", idNumber: "" });
  const prefill = useMemo(
    () => ({
      name: user.name,
      email: user.email,
      phone: user.phone ?? "—",
      dob: user.dateOfBirth ?? "—",
      state: user.state ?? "—",
    }),
    [user]
  );

  const cats = match?.scheme.categories.split(",").map((c) => c.trim()).filter(Boolean) ?? [];
  const verified = match?.scheme.lastVerifiedAt
    ? new Date(match.scheme.lastVerifiedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const processSteps = useMemo(
    () => (match?.scheme.applicationProcess ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
    [match]
  );

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!match) return;
    setBusy(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schemeId: match.scheme.id,
          formData: { ...prefill, address: form.address, idNumber: form.idNumber, occupation: user.occupation ?? "—" },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setDone(true);
      toast({ title: "Application submitted", description: `You applied to ${match.scheme.name}. Check My Applications for status.` });
      onApplied();
    } catch (err) {
      toast({ title: "Could not submit", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  function close() {
    onClose();
    setTimeout(() => {
      setStep("detail");
      setDone(false);
      setForm({ address: "", idNumber: "" });
    }, 200);
  }

  if (!match) return null;
  const docs = match.scheme.documents.split(",").map((d) => d.trim()).filter(Boolean);
  const status = statusMeta(match.status);

  return (
    <Dialog open={!!match} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        {step === "detail" ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap gap-1.5 mb-1">
                {cats.map((c) => {
                  const meta = categoryMeta(c);
                  const Icon = meta.icon;
                  return (
                    <Badge key={c} variant="outline" className={`${meta.chip} gap-1 font-normal`}>
                      <Icon className="h-3 w-3" aria-hidden />
                      {meta.label}
                    </Badge>
                  );
                })}
              </div>
              <DialogTitle className="text-lg leading-snug pr-8">{match.scheme.name}</DialogTitle>
              <DialogDescription className="flex items-center gap-1.5 flex-wrap">
                <Landmark className="h-3.5 w-3.5" aria-hidden /> {match.scheme.department}
                <Badge variant="outline" className={`${status.cls} gap-1 font-medium ml-1`}>
                  {status.label}
                </Badge>
              </DialogDescription>
            </DialogHeader>

            <p className="text-sm text-foreground/90">{match.scheme.description}</p>

            <div className="rounded-lg border bg-emerald-50/60 p-3 space-y-1.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                <Gift className="h-4 w-4" aria-hidden /> What you get
              </p>
              <p className="text-sm text-emerald-900/90">{match.scheme.benefits}</p>
            </div>

            {/* Eligibility analysis — why this scheme appeared for you */}
            <div>
              <p className="text-sm font-semibold mb-2">Eligibility analysis for your profile</p>
              <div className="rounded-lg border divide-y">
                {match.conditions.map((c) => (
                  <div key={c.label} className="flex items-start justify-between gap-2 px-3 py-2 text-sm">
                    <span className="text-muted-foreground">
                      {c.label}
                      <span className="block text-xs text-muted-foreground/80">{c.detail}</span>
                    </span>
                    {c.status === "pass" && (
                      <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-0 shrink-0">
                        <CheckCircle2 className="h-3 w-3" aria-hidden />Passed
                      </Badge>
                    )}
                    {c.status === "fail" && (
                      <Badge variant="destructive" className="gap-1 border-0 shrink-0">
                        <XCircle className="h-3 w-3" aria-hidden />Failed
                      </Badge>
                    )}
                    {c.status === "unknown" && (
                      <Badge variant="outline" className="gap-1 text-amber-700 border-amber-300 shrink-0">
                        <HelpCircle className="h-3 w-3" aria-hidden />Missing info
                      </Badge>
                    )}
                  </div>
                ))}
                {match.conditions.length === 0 && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Open to all citizens — no special criteria recorded.
                  </div>
                )}
              </div>
              {match.needsDocs.length > 0 && (
                <p className="mt-2 text-xs text-sky-700 flex items-start gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden />
                  Verification: {match.needsDocs.join(", ")} will be checked by the department.
                </p>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                This is an automated check, not government approval. Final eligibility is determined by the concerned department.
              </p>
            </div>

            {processSteps.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold mb-2">
                  <ListOrdered className="h-4 w-4 text-muted-foreground" aria-hidden /> Application process
                </p>
                <ol className="space-y-1.5">
                  {processSteps.map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary" aria-hidden>
                        {i + 1}
                      </span>
                      <span>{s.replace(/^\d+\.\s*/, "")}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="grid gap-3 text-sm">
              <div>
                <p className="flex items-center gap-1.5 font-semibold mb-1">
                  <ClipboardList className="h-4 w-4 text-muted-foreground" aria-hidden /> Documents needed
                </p>
                <ul className="text-muted-foreground list-disc pl-5 space-y-0.5">
                  {docs.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="flex items-center gap-1.5 font-semibold mb-1">
                  <FileCheck2 className="h-4 w-4 text-muted-foreground" aria-hidden /> How to apply
                </p>
                <p className="text-muted-foreground">{match.scheme.howToApply}</p>
              </div>
            </div>

            {match.scheme.officialWebsite && (
              <a
                href={match.scheme.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                Official website: {match.scheme.officialWebsite.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </a>
            )}

            {verified && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden />
                Scheme details last verified on {verified}. Always confirm on the official portal before applying.
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Machine match score: {match.score}%</span>
              <div className="flex gap-2">
                {onToggleSave && (
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => onToggleSave(match.scheme.id)}>
                    {match.saved ? (
                      <>
                        <BookmarkCheck className="h-4 w-4 text-primary" aria-hidden />Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" aria-hidden />Save
                      </>
                    )}
                  </Button>
                )}
                <Button onClick={() => setStep("apply")} disabled={match.applied}>
                  {match.applied ? "Already applied" : "Apply now"}
                </Button>
              </div>
            </div>
          </>
        ) : done ? (
          <div className="py-8 text-center space-y-3">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <FileCheck2 className="h-7 w-7" aria-hidden />
            </span>
            <DialogTitle className="text-lg">Application submitted</DialogTitle>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">
              Your application for <span className="font-medium text-foreground">{match.scheme.name}</span> is now under review.
              We&apos;ll notify you here the moment the status changes.
            </p>
            <Button onClick={close} variant="outline">Close</Button>
          </div>
        ) : (
          <form onSubmit={submitApplication} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg">Simplified application</DialogTitle>
              <DialogDescription>
                Most fields are already filled from your profile — just confirm and submit.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3">
              {[
                ["Applicant name", prefill.name],
                ["Email", prefill.email],
                ["Mobile", prefill.phone],
                ["Date of birth", prefill.dob],
                ["State", prefill.state],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[110px_1fr] items-center gap-2 text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium truncate">{value}</span>
                </div>
              ))}
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="address">Residential address</Label>
                <Textarea
                  id="address"
                  required
                  rows={2}
                  placeholder="Village / street, district, pincode"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="idNumber">Aadhaar / ID number</Label>
                <Input
                  id="idNumber"
                  required
                  placeholder="XXXX XXXX XXXX"
                  value={form.idNumber}
                  onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">Stored encrypted; used only by the department processing this application.</p>
              </div>
            </div>

            <div className="rounded-lg border bg-muted/50 p-3 text-xs text-muted-foreground">
              You&apos;ll need: {match.scheme.documents}. Keep them ready for verification.
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setStep("detail")}>Back</Button>
              <Button type="submit" className="flex-1" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden />}
                {busy ? "Submitting…" : "Submit application"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
