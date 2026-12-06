"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { QUESTIONNAIRE, isFieldVisible, type QuestionnaireField } from "@/lib/questionnaire";
import type { PublicUser } from "./types";
import { Loader2, ArrowLeft, ArrowRight, CheckCircle2, ListChecks, RotateCcw } from "lucide-react";

type Props = {
  user: PublicUser;
  onCompleted: (user: PublicUser) => void;
  onCancel?: () => void;
};

type Answers = Record<string, string>;

const DRAFT_KEY = "bb_questionnaire_draft";

// Convert a stored user profile into questionnaire answer seeds.
function seedFromUser(user: PublicUser): Answers {
  const a: Answers = {};
  if (user.dateOfBirth) a.dateOfBirth = user.dateOfBirth;
  if (user.gender) a.gender = user.gender;
  if (user.state) a.state = user.state;
  if (user.district) a.district = user.district;
  if (user.maritalStatus) a.maritalStatus = user.maritalStatus;
  if (user.socialCategory) a.socialCategory = user.socialCategory;
  if (user.hasDisability) a.hasDisability = "true";
  if (!user.hasDisability) a.hasDisability = "false";
  if (user.hasDisabilityCertificate) a.hasDisabilityCertificate = "true";
  if (user.disabilityPercentage !== null && user.disabilityPercentage !== undefined) a.disabilityPercentage = String(user.disabilityPercentage);
  if (user.minorityCommunity) a.minorityCommunity = user.minorityCommunity;
  if (user.isBpl !== null && user.isBpl !== undefined) a.isBpl = String(user.isBpl);
  if (user.hasRationCard !== null && user.hasRationCard !== undefined) a.hasRationCard = String(user.hasRationCard);
  if (user.rationCardType) a.rationCardType = user.rationCardType;
  if (user.annualIncome !== null && user.annualIncome !== undefined) a.annualIncome = String(user.annualIncome);
  if (user.incomeRange) a.incomeRange = user.incomeRange;
  if (user.landAcres !== null && user.landAcres !== undefined) a.landAcres = String(user.landAcres);
  if (user.educationLevel) a.educationLevel = user.educationLevel;
  if (user.isStudying !== null && user.isStudying !== undefined) a.isStudying = String(user.isStudying);
  if (user.courseName) a.courseName = user.courseName;
  if (user.institutionType) a.institutionType = user.institutionType;
  if (user.occupation) a.occupation = user.occupation;
  if (user.farmingActivity) a.farmingActivity = user.farmingActivity;
  if (user.businessType) a.businessType = user.businessType;
  if (user.businessRegistered) a.businessRegistered = user.businessRegistered;
  return a;
}

export default function Questionnaire({ user, onCompleted, onCancel }: Props) {
  const { toast } = useToast();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>(seedFromUser(user));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const steps = QUESTIONNAIRE;

  // Restore draft (save-progress) — only if the user has an older incomplete run
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { answers: Answers; stepIndex: number; userId: string };
        if (draft.userId === user.id && Object.keys(draft.answers).length > (Object.keys(answers).length)) {
          setAnswers((prev) => ({ ...prev, ...draft.answers }));
          if (draft.stepIndex > 0 && draft.stepIndex < steps.length) setStepIndex(draft.stepIndex);
        }
      }
    } catch {
      /* corrupted draft — ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist draft on every change
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, stepIndex, userId: user.id }));
    } catch {
      /* storage full/blocked — non-fatal */
    }
  }, [answers, stepIndex, user.id]);

  const step = steps[stepIndex];
  const visibleFields = useMemo(
    () => step.fields.filter((f) => isFieldVisible(f, answers)),
    [step, answers]
  );
  const totalRequired = useMemo(
    () => steps.reduce((n, s) => n + s.fields.filter((f) => f.required).length, 0),
    [steps]
  );
  const answeredRequired = useMemo(
    () =>
      steps.reduce(
        (n, s) =>
          n +
          s.fields.filter((f) => f.required && isFieldVisible(f, answers) && answers[f.name] !== undefined && answers[f.name] !== "").length,
        0
      ),
    [steps, answers]
  );
  const progress = Math.round((answeredRequired / totalRequired) * 100);

  function setAnswer(name: string, value: string) {
    setAnswers((a) => ({ ...a, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const next = { ...e };
      delete next[name];
      return next;
    });
  }

  // Clear answers of branch fields that are no longer visible
  function pruneHiddenBranches(allAnswers: Answers): Answers {
    const pruned: Answers = { ...allAnswers };
    for (const s of steps) {
      for (const f of s.fields) {
        if (f.isBranch && !isFieldVisible(f, pruned)) {
          delete pruned[f.name];
        }
      }
    }
    return pruned;
  }

  function validateStep(): boolean {
    const errs: Record<string, string> = {};
    for (const f of visibleFields) {
      const v = answers[f.name];
      if (f.required && (v === undefined || v === "")) {
        errs[f.name] = `${f.label} is required`;
        continue;
      }
      if (v === undefined || v === "") continue;
      if (f.type === "number") {
        const n = Number(v);
        if (Number.isNaN(n)) errs[f.name] = `${f.label} must be a number`;
        else if (f.min !== undefined && n < f.min) errs[f.name] = `${f.label} must be at least ${f.min}`;
        else if (f.max !== undefined && n > f.max) errs[f.name] = `${f.label} must be at most ${f.max}`;
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    if (!validateStep()) {
      toast({ title: "Please complete the highlighted fields", variant: "destructive" });
      return;
    }
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function back() {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Build the interests hint set from occupation (used by the ranking layer)
  function deriveInterests(a: Answers): string[] {
    const hints = new Set<string>();
    switch (a.occupation) {
      case "farmer": hints.add("agriculture"); hints.add("finance"); break;
      case "student": hints.add("education"); hints.add("employment"); break;
      case "business-owner": hints.add("business"); hints.add("finance"); break;
      case "senior": hints.add("senior"); hints.add("finance"); break;
      case "homemaker": hints.add("women"); hints.add("health"); break;
      case "worker": hints.add("employment"); hints.add("finance"); break;
      case "unemployed": hints.add("employment"); break;
      case "self-employed": hints.add("business"); hints.add("employment"); break;
      default: break;
    }
    if (a.scholarshipInterest === "true") hints.add("education");
    if (a.occupation !== "farmer" && a.isBpl === "true") hints.add("health");
    if (a.hasDisability === "true") hints.add("health");
    // keep any interests the user selected earlier in the profile
    for (const i of user.interests) hints.add(i);
    return Array.from(hints).slice(0, 10);
  }

  async function submit() {
    if (!validateStep()) {
      toast({ title: "Please complete the highlighted fields", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        dateOfBirth: answers.dateOfBirth || undefined,
        gender: answers.gender || undefined,
        state: answers.state || undefined,
        district: answers.district || undefined,
        maritalStatus: answers.maritalStatus || undefined,
        socialCategory: answers.socialCategory || undefined,
        hasDisability: answers.hasDisability === "true",
        hasDisabilityCertificate: answers.hasDisabilityCertificate === "true",
        disabilityPercentage: answers.disabilityPercentage !== undefined && answers.disabilityPercentage !== "" ? Number(answers.disabilityPercentage) : undefined,
        minorityCommunity: answers.minorityCommunity || undefined,
        isBpl: answers.isBpl !== undefined && answers.isBpl !== "" ? answers.isBpl === "true" : undefined,
        hasRationCard: answers.hasRationCard !== undefined && answers.hasRationCard !== "" ? answers.hasRationCard === "true" : undefined,
        rationCardType: answers.rationCardType || undefined,
        annualIncome: answers.annualIncome !== undefined && answers.annualIncome !== "" ? Number(answers.annualIncome) : undefined,
        incomeRange: answers.incomeRange || undefined,
        landAcres: answers.landAcres !== undefined && answers.landAcres !== "" ? Number(answers.landAcres) : undefined,
        educationLevel: answers.educationLevel || undefined,
        isStudying: answers.isStudying !== undefined && answers.isStudying !== "" ? answers.isStudying === "true" : undefined,
        courseName: answers.courseName || undefined,
        institutionType: answers.institutionType || undefined,
        occupation: answers.occupation || undefined,
        farmingActivity: answers.farmingActivity || undefined,
        businessType: answers.businessType || undefined,
        businessRegistered: answers.businessRegistered || undefined,
        questionnaireCompletedAt: new Date().toISOString(),
        interests: deriveInterests(answers),
      };

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      toast({ title: "Profile complete!", description: "Fetching your scheme matches…" });
      onCompleted(data.user);
    } catch (err) {
      toast({ title: "Could not save", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  function resetDraft() {
    setAnswers(seedFromUser(user));
    setStepIndex(0);
    setErrors({});
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6" ref={topRef}>
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Find schemes you qualify for</h1>
        <p className="text-sm text-muted-foreground">
          Answer a few questions — we&apos;ll match you against every scheme in the catalogue and show exactly which conditions you meet.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-primary" aria-hidden />
                Step {stepIndex + 1} of {steps.length}: {step.title}
              </CardTitle>
              <CardDescription className="mt-1">{step.description}</CardDescription>
            </div>
            <Button variant="ghost" size="icon" aria-label="Reset answers" title="Reset answers" onClick={resetDraft}>
              <RotateCcw className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          <div className="flex gap-1.5 pt-3" aria-hidden>
            {steps.map((s, i) => (
              <div
                key={s.id}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i < stepIndex ? "bg-primary" : i === stepIndex ? "bg-primary/70" : "bg-muted"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground text-right" aria-live="polite">
            {progress}% answered
          </p>
          <Progress value={progress} className="h-1" aria-label="Questionnaire progress" />
        </CardHeader>
        <CardContent className="space-y-5">
          {visibleFields.map((f) => (
            <Field
              key={`${step.id}-${f.name}`}
              field={f}
              value={answers[f.name]}
              error={errors[f.name]}
              onChange={(v) => setAnswer(f.name, v)}
            />
          ))}

          {errors && Object.keys(errors).length > 0 && (
            <p className="text-sm text-destructive" role="alert">Please fix the highlighted fields above.</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="flex gap-2">
              {stepIndex > 0 && (
                <Button type="button" variant="outline" onClick={back}>
                  <ArrowLeft className="h-4 w-4 mr-1" aria-hidden /> Back
                </Button>
              )}
              {onCancel && stepIndex === 0 && (
                <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
              )}
            </div>
            {stepIndex < steps.length - 1 ? (
              <Button type="button" onClick={next}>
                Next <ArrowRight className="h-4 w-4 ml-1" aria-hidden />
              </Button>
            ) : (
              <Button type="button" onClick={submit} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden />}
                {busy ? "Finding your schemes…" : "See my matches"}
              </Button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground flex items-start gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600" aria-hidden />
            Your answers are saved automatically as you go. This is not a government application — final eligibility is always confirmed by the concerned department.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  field,
  value,
  error,
  onChange,
}: {
  field: QuestionnaireField;
  value: string | undefined;
  error: string | undefined;
  onChange: (v: string) => void;
}) {
  const id = `q-${field.name}`;
  return (
    <div className={`space-y-2 ${field.isBranch ? "rounded-lg border border-dashed border-primary/40 bg-primary/[0.03] p-3.5" : ""}`}>
      <Label htmlFor={id} className="text-sm font-medium">
        {field.label}
        {field.required && <span className="text-destructive ml-0.5" aria-hidden>*</span>}
        {!field.required && <span className="text-muted-foreground font-normal ml-1.5 text-xs">(optional)</span>}
      </Label>

      {field.type === "text" && (
        <Input
          id={id}
          value={value ?? ""}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
      )}

      {field.type === "number" && (
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          value={value ?? ""}
          placeholder={field.placeholder}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
      )}

      {field.type === "date" && (
        <Input id={id} type="date" value={value ?? ""} max={new Date().toISOString().slice(0, 10)} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} />
      )}

      {field.type === "select" && (
        <Select value={value ?? ""} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id} aria-invalid={!!error}>
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {field.options?.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {field.type === "boolean" && (
        <div className="flex gap-2" role="radiogroup" aria-labelledby={id}>
          <Button
            type="button"
            variant={value === "true" ? "default" : "outline"}
            size="sm"
            aria-pressed={value === "true"}
            onClick={() => onChange("true")}
          >
            Yes
          </Button>
          <Button
            type="button"
            variant={value === "false" ? "default" : "outline"}
            size="sm"
            aria-pressed={value === "false"}
            onClick={() => onChange("false")}
          >
            No
          </Button>
        </div>
      )}

      {field.type === "multiselect" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {field.options?.map((o) => {
            const list = (value ?? "").split(",").filter(Boolean);
            const checked = list.includes(o.value);
            return (
              <label
                key={o.value}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
                  checked ? "border-primary bg-primary/5" : "bg-background hover:bg-muted"
                }`}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(c) => {
                    if (c) onChange([...list.filter((x) => x !== "none"), o.value].join(","));
                    else onChange(list.filter((x) => x !== o.value).join(","));
                  }}
                  aria-label={o.label}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      )}

      {field.help && !error && <p className="text-xs text-muted-foreground">{field.help}</p>}
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
