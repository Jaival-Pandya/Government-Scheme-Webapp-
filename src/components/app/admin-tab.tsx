"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Scheme } from "./types";
import { Loader2, Plus, Pencil, ShieldCheck, ShieldOff, CalendarCheck, History, Search } from "lucide-react";

type AuditEntry = {
  id: string;
  adminEmail: string;
  action: string;
  changes: string;
  createdAt: string;
  scheme: { name: string } | null;
};

type Props = { onSchemeChanged: () => void };

type FormState = {
  id?: string;
  code: string;
  name: string;
  department: string;
  description: string;
  benefits: string;
  howToApply: string;
  documents: string;
  categories: string;
  minAge: string;
  maxAge: string;
  genders: string;
  occupations: string;
  maxIncome: string;
  socialCategories: string;
  states: string;
  minLandAcres: string;
  requiresDisability: boolean;
  governmentLevel: string;
  officialWebsite: string;
  applicationProcess: string;
};

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  department: "",
  description: "",
  benefits: "",
  howToApply: "",
  documents: "",
  categories: "",
  minAge: "",
  maxAge: "",
  genders: "",
  occupations: "",
  maxIncome: "",
  socialCategories: "",
  states: "",
  minLandAcres: "",
  requiresDisability: false,
  governmentLevel: "Central",
  officialWebsite: "",
  applicationProcess: "",
};

export default function AdminTab({ onSchemeChanged }: Props) {
  const { toast } = useToast();
  const [schemes, setSchemes] = useState<Scheme[] | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/schemes");
    if (!res.ok) {
      setSchemes([]);
      return;
    }
    const data = await res.json();
    setSchemes(data.schemes);
    setAudit(data.audit);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!schemes) return null;
    const q = query.toLowerCase().trim();
    if (!q) return schemes;
    return schemes.filter((s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.department.toLowerCase().includes(q));
  }, [schemes, query]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  }

  function openEdit(s: Scheme) {
    setForm({
      id: s.id,
      code: s.code,
      name: s.name,
      department: s.department,
      description: s.description,
      benefits: s.benefits,
      howToApply: s.howToApply,
      documents: s.documents,
      categories: s.categories,
      minAge: s.minAge !== null ? String(s.minAge) : "",
      maxAge: s.maxAge !== null ? String(s.maxAge) : "",
      genders: s.genders ?? "",
      occupations: s.occupations ?? "",
      maxIncome: s.maxIncome !== null ? String(s.maxIncome) : "",
      socialCategories: s.socialCategories ?? "",
      states: s.states ?? "",
      minLandAcres: s.minLandAcres !== null ? String(s.minLandAcres) : "",
      requiresDisability: s.requiresDisability,
      governmentLevel: s.governmentLevel,
      officialWebsite: s.officialWebsite ?? "",
      applicationProcess: s.applicationProcess ?? "",
    });
    setEditorOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...form,
        minAge: form.minAge === "" ? null : Number(form.minAge),
        maxAge: form.maxAge === "" ? null : Number(form.maxAge),
        maxIncome: form.maxIncome === "" ? null : Number(form.maxIncome),
        minLandAcres: form.minLandAcres === "" ? null : Number(form.minLandAcres),
      };
      const res = await fetch("/api/admin/schemes", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ title: form.id ? "Scheme updated" : "Scheme created", description: `${data.scheme.name} saved. The change is recorded in the audit log.` });
      setEditorOpen(false);
      await load();
      onSchemeChanged();
    } catch (err) {
      toast({ title: "Could not save", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  async function action(schemeId: string, act: "activate" | "deactivate" | "verify") {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/schemes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: schemeId, action: act }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      toast({
        title:
          act === "verify" ? "Verification date updated" : act === "activate" ? "Scheme activated" : "Scheme deactivated",
        description: data.scheme.name,
      });
      await load();
      onSchemeChanged();
    } catch (err) {
      toast({ title: "Could not update", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  const fmtDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

  const staleDays = (iso: string | null) => {
    if (!iso) return Infinity;
    return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Scheme administration</h2>
          <p className="text-sm text-muted-foreground">
            Add schemes, update eligibility rules, record verification dates. Every change is written to the audit log.
          </p>
        </div>
        <Button onClick={openCreate} className="gap-1.5">
          <Plus className="h-4 w-4" aria-hidden /> Add scheme
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
        <Input className="pl-9" placeholder="Search schemes…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search schemes" />
      </div>

      {filtered === null ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((s) => {
            const stale = staleDays(s.lastVerifiedAt);
            return (
              <Card key={s.id} className={!s.isActive ? "opacity-60" : ""}>
                <CardContent className="py-3 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-56">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm">{s.name}</p>
                      <Badge variant="outline" className="text-[10px]">{s.governmentLevel}</Badge>
                      {!s.isActive && <Badge variant="destructive" className="text-[10px]">Inactive</Badge>}
                      {stale > 180 && s.isActive && (
                        <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-300">
                          Review due
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {s.code} · {s.department} · verified {fmtDate(s.lastVerifiedAt)}
                    </p>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    <Button variant="outline" size="sm" onClick={() => openEdit(s)} aria-label={`Edit ${s.name}`}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => action(s.id, "verify")}
                      disabled={busy}
                      title="Mark details verified today"
                    >
                      <CalendarCheck className="h-3.5 w-3.5" aria-hidden /> Verify
                    </Button>
                    {s.isActive ? (
                      <Button variant="outline" size="sm" onClick={() => action(s.id, "deactivate")} disabled={busy}>
                        <ShieldOff className="h-3.5 w-3.5" aria-hidden /> Deactivate
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => action(s.id, "activate")} disabled={busy}>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Activate
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {filtered.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">No schemes match that search.</CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Audit trail */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden /> Change history
          </CardTitle>
          <CardDescription>Last 50 administrative actions, newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          {audit.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-2">
              {audit.map((a) => (
                <li key={a.id} className="text-xs border-b pb-2 last:border-0">
                  <span className="font-medium">{a.scheme?.name ?? "—"}</span>
                  <span className="text-muted-foreground">
                    {" "}· {a.action} by {a.adminEmail} · {new Date(a.createdAt).toLocaleString("en-IN")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Create / edit dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form.id ? `Edit: ${form.name}` : "Add a new scheme"}</DialogTitle>
            <DialogDescription>
              Fill the scheme details and eligibility rules. Leave a rule empty for &quot;no restriction&quot;. Changes are audited.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="a-code">Code (unique)</Label>
                <Input id="a-code" required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="PMKISAN" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-name">Scheme name</Label>
                <Input id="a-name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="a-dept">Department</Label>
                <Input id="a-dept" required value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="a-desc">Description</Label>
                <Textarea id="a-desc" required rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="a-benefits">Benefits</Label>
                <Textarea id="a-benefits" required rows={2} value={form.benefits} onChange={(e) => setForm((f) => ({ ...f, benefits: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="a-apply">How to apply</Label>
                <Textarea id="a-apply" required rows={2} value={form.howToApply} onChange={(e) => setForm((f) => ({ ...f, howToApply: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-docs">Documents (comma separated)</Label>
                <Input id="a-docs" required value={form.documents} onChange={(e) => setForm((f) => ({ ...f, documents: e.target.value }))} placeholder="Aadhaar card, Bank passbook" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-cats">Categories (comma separated)</Label>
                <Input id="a-cats" required value={form.categories} onChange={(e) => setForm((f) => ({ ...f, categories: e.target.value }))} placeholder="agriculture,finance" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-minage">Minimum age</Label>
                <Input id="a-minage" type="number" min="0" max="120" value={form.minAge} onChange={(e) => setForm((f) => ({ ...f, minAge: e.target.value }))} placeholder="—" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-maxage">Maximum age</Label>
                <Input id="a-maxage" type="number" min="0" max="120" value={form.maxAge} onChange={(e) => setForm((f) => ({ ...f, maxAge: e.target.value }))} placeholder="—" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-genders">Genders (comma sep, empty = any)</Label>
                <Input id="a-genders" value={form.genders} onChange={(e) => setForm((f) => ({ ...f, genders: e.target.value }))} placeholder="female" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-occ">Occupations (comma sep, empty = any)</Label>
                <Input id="a-occ" value={form.occupations} onChange={(e) => setForm((f) => ({ ...f, occupations: e.target.value }))} placeholder="farmer,worker" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-income">Max annual income (₹)</Label>
                <Input id="a-income" type="number" min="0" value={form.maxIncome} onChange={(e) => setForm((f) => ({ ...f, maxIncome: e.target.value }))} placeholder="—" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-soccat">Social categories (comma sep, empty = any)</Label>
                <Input id="a-soccat" value={form.socialCategories} onChange={(e) => setForm((f) => ({ ...f, socialCategories: e.target.value }))} placeholder="sc,st" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-states">States (comma sep, empty = all India)</Label>
                <Input id="a-states" value={form.states} onChange={(e) => setForm((f) => ({ ...f, states: e.target.value }))} placeholder="Madhya Pradesh" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-land">Min farmland (acres)</Label>
                <Input id="a-land" type="number" min="0" step="0.1" value={form.minLandAcres} onChange={(e) => setForm((f) => ({ ...f, minLandAcres: e.target.value }))} placeholder="—" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-level">Government level</Label>
                <Input id="a-level" value={form.governmentLevel} onChange={(e) => setForm((f) => ({ ...f, governmentLevel: e.target.value }))} placeholder="Central / State" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-site">Official website URL</Label>
                <Input id="a-site" type="url" value={form.officialWebsite} onChange={(e) => setForm((f) => ({ ...f, officialWebsite: e.target.value }))} placeholder="https://…" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="a-process">Application process (one step per line)</Label>
                <Textarea id="a-process" rows={3} value={form.applicationProcess} onChange={(e) => setForm((f) => ({ ...f, applicationProcess: e.target.value }))} placeholder={"1. Register on the portal\n2. Submit documents"} />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <Switch id="a-dis" checked={form.requiresDisability} onCheckedChange={(c) => setForm((f) => ({ ...f, requiresDisability: c }))} />
                <Label htmlFor="a-dis">Requires disability certificate</Label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden />}
                {form.id ? "Save changes" : "Create scheme"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
