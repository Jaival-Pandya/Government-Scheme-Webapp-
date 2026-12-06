"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { categoryMeta } from "./constants";
import type { EligibilityStatus, Match } from "./types";
import { CheckCircle2, XCircle, ArrowRight, BadgeCheck, AlertCircle, HelpCircle, ShieldQuestion, Bookmark, BookmarkCheck } from "lucide-react";

export function statusMeta(status: EligibilityStatus) {
  switch (status) {
    case "eligible":
      return { label: "Eligible", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", dot: "bg-emerald-500", icon: CheckCircle2 };
    case "needs-info":
      return { label: "Possibly eligible", cls: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500", icon: HelpCircle };
    case "verification":
      return { label: "Needs verification", cls: "bg-sky-100 text-sky-800 border-sky-200", dot: "bg-sky-500", icon: ShieldQuestion };
    case "not-eligible":
      return { label: "Not eligible", cls: "bg-rose-100 text-rose-800 border-rose-200", dot: "bg-rose-500", icon: XCircle };
  }
}

export function scoreTone(score: number) {
  if (score >= 80) return { label: "Strong match", cls: "text-emerald-600", bar: "bg-emerald-500" };
  if (score >= 60) return { label: "Good match", cls: "text-amber-600", bar: "bg-amber-500" };
  return { label: "Worth exploring", cls: "text-stone-500", bar: "bg-stone-400" };
}

export default function SchemeCard({
  match,
  onOpen,
  onSave,
}: {
  match: Match;
  onOpen: () => void;
  onSave?: (schemeId: string) => void;
}) {
  const cats = match.scheme.categories.split(",").map((c) => c.trim()).filter(Boolean);
  const tone = scoreTone(match.score);
  const status = statusMeta(match.status);
  const StatusIcon = status.icon;

  return (
    <Card className="flex flex-col h-full transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {cats.slice(0, 3).map((c) => {
              const meta = categoryMeta(c);
              const Icon = meta.icon;
              return (
                <Badge key={c} variant="outline" className={`${meta.chip} gap-1 font-normal`}>
                  <Icon className="h-3 w-3" aria-hidden />
                  {meta.label}
                </Badge>
              );
            })}
            {match.scheme.isNew && (
              <Badge className="bg-emerald-600 hover:bg-emerald-600">NEW</Badge>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {match.applied && <Badge variant="secondary" className="gap-1"><BadgeCheck className="h-3 w-3" aria-hidden />Applied</Badge>}
            {onSave && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={match.saved ? "Remove from saved" : "Save scheme for later"}
                title={match.saved ? "Remove from saved" : "Save scheme for later"}
                onClick={() => onSave(match.scheme.id)}
              >
                {match.saved ? (
                  <BookmarkCheck className="h-4 w-4 text-primary" aria-hidden />
                ) : (
                  <Bookmark className="h-4 w-4 text-muted-foreground" aria-hidden />
                )}
              </Button>
            )}
          </div>
        </div>
        <CardTitle className="text-base leading-snug mt-2">{match.scheme.name}</CardTitle>
        <p className="text-xs text-muted-foreground">{match.scheme.department}</p>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <Badge variant="outline" className={`${status.cls} gap-1 font-medium`}>
            <StatusIcon className="h-3 w-3" aria-hidden />
            {status.label}
          </Badge>
          <Badge variant="outline" className="font-normal text-muted-foreground">
            {match.scheme.governmentLevel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3 flex-1 space-y-3">
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className={`text-2xl font-bold ${tone.cls}`}>{match.score}%</span>
            <span className="text-xs text-muted-foreground">{tone.label}</span>
          </div>
          <Progress value={match.score} className="h-1.5" />
        </div>
        {match.status === "not-eligible" ? (
          <ul className="space-y-1" aria-label="Unmet criteria">
            {match.unmet.slice(0, 3).map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <XCircle className="h-3.5 w-3.5 text-rose-500 mt-0.5 shrink-0" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        ) : match.status === "needs-info" ? (
          <ul className="space-y-1" aria-label="Missing information">
            {(match.missing.length ? match.missing : match.reasons).slice(0, 3).map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-xs text-amber-700">
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-1" aria-label="Why this matched">
            {match.reasons.slice(0, 3).map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-xs text-foreground/80">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="pt-0">
        <Button variant="outline" className="w-full group" onClick={onOpen}>
          View full details
          <ArrowRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Button>
      </CardFooter>
    </Card>
  );
}
