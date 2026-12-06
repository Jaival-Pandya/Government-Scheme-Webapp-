"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { categoryMeta } from "./constants";
import type { ApplicationItem } from "./types";
import { FileText, Clock, BadgeCheck, Inbox } from "lucide-react";

const statusMeta: Record<string, { label: string; icon: typeof Clock; cls: string }> = {
  submitted: { label: "Under review", icon: Clock, cls: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { label: "Approved", icon: BadgeCheck, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export default function ApplicationsTab({ applications }: { applications: ApplicationItem[] }) {
  if (applications.length === 0) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden />
          </span>
          <p className="font-medium">No applications yet</p>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Open a scheme from your matches and apply — the form is pre-filled from your profile, so it only takes a minute.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((a) => {
        const cats = a.scheme.categories.split(",").map((c) => c.trim()).filter(Boolean);
        const st = statusMeta[a.status] ?? statusMeta.submitted;
        const Icon = st.icon;
        return (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base leading-snug">{a.scheme.name}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.scheme.department}</p>
                </div>
                <Badge variant="outline" className={`${st.cls} gap-1`}>
                  <Icon className="h-3 w-3" aria-hidden />
                  {st.label}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {cats.map((c) => {
                  const meta = categoryMeta(c);
                  const CatIcon = meta.icon;
                  return (
                    <Badge key={c} variant="outline" className={`${meta.chip} gap-1 font-normal`}>
                      <CatIcon className="h-3 w-3" aria-hidden />
                      {meta.label}
                    </Badge>
                  );
                })}
              </div>
              <p className="text-sm text-muted-foreground">{a.scheme.benefits}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground border-t pt-3">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" aria-hidden />
                  Applied as {a.formData.name} · ID ending {String(a.formData.idNumber ?? "").slice(-4).padStart(4, "•")}
                </span>
                <span>
                  {new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
