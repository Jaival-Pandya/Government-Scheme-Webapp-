"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Waypoints as Bridge, Sparkles, Search, LogOut, Rocket, UserRound, Bookmark, ShieldCheck } from "lucide-react";
import SchemeCard from "./scheme-card";
import SchemeDialog from "./scheme-dialog";
import NotificationsPopover from "./notifications-popover";
import ProfileTab from "./profile-tab";
import ApplicationsTab from "./applications-tab";
import Questionnaire from "./questionnaire";
import AdminTab from "./admin-tab";
import { CATEGORIES, OCCUPATION_LABELS, STATES } from "./constants";
import type { ApplicationItem, Match, NotificationItem, PublicUser } from "./types";

type Props = { user: PublicUser; onUser: (u: PublicUser) => void; onLogout: () => void };

export default function Dashboard({ user, onUser, onLogout }: Props) {
  const { toast } = useToast();
  const [tab, setTab] = useState("foryou");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [fState, setFState] = useState("all");
  const [fGender, setFGender] = useState("all");
  const [fOccupation, setFOccupation] = useState("all");
  const [fLevel, setFLevel] = useState("all");
  const [fIncome, setFIncome] = useState("");
  const [fStatus, setFStatus] = useState("all");
  const [launching, setLaunching] = useState(false);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadMatches = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/recommendations");
      if (!res.ok) return;
      const data = await res.json();
      setMatches(data.matches);
      onUser(data.user);
    } finally {
      setRefreshing(false);
    }
  }, [onUser]);

  const loadNotifications = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) return;
    const data = await res.json();
    setNotifications(data.notifications);
    setUnread(data.unread);
  }, []);

  const loadApplications = useCallback(async () => {
    const res = await fetch("/api/applications");
    if (!res.ok) return;
    const data = await res.json();
    setApplications(data.applications);
  }, []);

  useEffect(() => {
    loadMatches();
    loadNotifications();
    loadApplications();
  }, []);

  // Poll notifications so newly launched schemes reach the bell quickly
  useEffect(() => {
    const t = setInterval(loadNotifications, 15000);
    return () => clearInterval(t);
  }, [loadNotifications]);

  const markAll = async () => {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
    loadNotifications();
  };

  const toggleSave = useCallback(
    async (schemeId: string) => {
      try {
        const res = await fetch("/api/saved-schemes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ schemeId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not save");
        toast({
          title: data.saved ? "Scheme saved" : "Removed from saved",
          description: data.saved ? "Find it any time under the Saved tab." : undefined,
        });
        setMatches((prev) =>
          prev ? prev.map((m) => (m.scheme.id === schemeId ? { ...m, saved: data.saved } : m)) : prev
        );
      } catch (err) {
        toast({ title: "Could not save", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
      }
    },
    [toast]
  );

  const launchScheme = async () => {
    setLaunching(true);
    try {
      const res = await fetch("/api/schemes/simulate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({
        title: `Launched: ${data.launched}`,
        description:
          data.usersNotified > 0
            ? `The matching engine notified ${data.usersNotified} user(s) whose profiles cleared the ${data.matchThreshold}% threshold — check your bell.`
            : "No profile cleared the match threshold this time. Complete your profile and try again.",
      });
      await Promise.all([loadMatches(), loadNotifications()]);
    } catch {
      toast({ title: "Launch failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setLaunching(false);
    }
  };

  const selected = useMemo(() => matches?.find((m) => m.scheme.id === selectedId) ?? null, [matches, selectedId]);

  // Section A–D buckets from the engine's 4 statuses
  const eligible = useMemo(() => (matches ?? []).filter((m) => m.status === "eligible"), [matches]);
  const potential = useMemo(() => (matches ?? []).filter((m) => m.status === "needs-info" || m.status === "verification"), [matches]);
  const notEligible = useMemo(() => (matches ?? []).filter((m) => m.status === "not-eligible"), [matches]);
  const recommended = useMemo(() => eligible.slice(0, 3), [eligible]);
  const savedList = useMemo(() => (matches ?? []).filter((m) => m.saved), [matches]);

  const browseList = useMemo(() => {
    if (!matches) return null;
    const q = search.toLowerCase().trim();
    const income = Number(fIncome);
    return matches.filter((m) => {
      const okCat = category === "all" || m.scheme.categories.split(",").map((c) => c.trim()).includes(category);
      const okQ =
        !q ||
        m.scheme.name.toLowerCase().includes(q) ||
        m.scheme.description.toLowerCase().includes(q) ||
        m.scheme.department.toLowerCase().includes(q);
      const okState = fState === "all" || !m.scheme.states || m.scheme.states.toLowerCase().split(",").map((s) => s.trim()).includes(fState.toLowerCase());
      const okGender = fGender === "all" || !m.scheme.genders || m.scheme.genders.toLowerCase().split(",").includes(fGender);
      const okOcc = fOccupation === "all" || !m.scheme.occupations || m.scheme.occupations.toLowerCase().split(",").includes(fOccupation);
      const okLevel = fLevel === "all" || m.scheme.governmentLevel === fLevel;
      const okIncome = !fIncome || Number.isNaN(income) || m.scheme.maxIncome === null || m.scheme.maxIncome >= income;
      const okStatus = fStatus === "all" || m.status === fStatus;
      return okCat && okQ && okState && okGender && okOcc && okLevel && okIncome && okStatus;
    });
  }, [matches, search, category, fState, fGender, fOccupation, fLevel, fIncome, fStatus]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onLogout();
  }

  // First-run: users who never completed the questionnaire see it first
  if (showQuestionnaire || (!user.questionnaireCompletedAt && user.profileCompleteness < 100 && !matches)) {
    return (
      <div className="min-h-screen flex flex-col bg-muted/30">
        <header className="border-b bg-background">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
              <Bridge className="h-5 w-5" aria-hidden />
            </span>
            <p className="font-bold tracking-tight">BenefitBridge</p>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setShowQuestionnaire(false)}>
              Skip for now
            </Button>
          </div>
        </header>
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <Questionnaire
            user={user}
            onCompleted={(u) => {
              onUser(u);
              setShowQuestionnaire(false);
              loadMatches();
              setTab("foryou");
            }}
            onCancel={() => setShowQuestionnaire(false)}
          />
        </main>
      </div>
    );
  }

  const tabs = user.role === "admin" ? 6 : 5;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
            <Bridge className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-bold tracking-tight leading-none">BenefitBridge</p>
            <p className="text-[11px] text-muted-foreground truncate hidden sm:block">Namaste, {user.name.split(" ")[0]}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex gap-1.5"
              onClick={() => setShowQuestionnaire(true)}
              title="Update your answers and refresh matches"
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              Update answers
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="hidden md:inline-flex gap-1.5"
              onClick={launchScheme}
              disabled={launching}
              title="Simulates a ministry publishing a new scheme — the engine then notifies matching users"
            >
              <Rocket className="h-4 w-4" aria-hidden />
              {launching ? "Launching…" : "Launch new scheme"}
            </Button>
            <NotificationsPopover
              notifications={notifications}
              unread={unread}
              onMarkAll={markAll}
              onOpenScheme={(id) => setSelectedId(id)}
            />
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full border" aria-label="Account" onClick={() => setTab("profile")}>
              <UserRound className="h-4 w-4" aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Sign out" onClick={logout}>
              <LogOut className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <TabsList className="grid w-full h-11" style={{ gridTemplateColumns: `repeat(${tabs}, minmax(0, 1fr))` }}>
            <TabsTrigger value="foryou" className="gap-1.5"><Sparkles className="h-4 w-4" aria-hidden />For you</TabsTrigger>
            <TabsTrigger value="browse" className="gap-1.5"><Search className="h-4 w-4" aria-hidden />Browse</TabsTrigger>
            <TabsTrigger value="saved" className="gap-1.5"><Bookmark className="h-4 w-4" aria-hidden />Saved</TabsTrigger>
            <TabsTrigger value="applications" className="gap-1.5">Applications</TabsTrigger>
            <TabsTrigger value="profile" className="gap-1.5">Profile</TabsTrigger>
            {user.role === "admin" && (
              <TabsTrigger value="admin" className="gap-1.5"><ShieldCheck className="h-4 w-4" aria-hidden />Admin</TabsTrigger>
            )}
          </TabsList>

          {/* ---------------- FOR YOU: 4 result sections ---------------- */}
          <TabsContent value="foryou" className="space-y-8 mt-0">
            {user.profileCompleteness < 100 && !user.questionnaireCompletedAt && (
              <Card className="border-amber-200 bg-amber-50/70">
                <CardContent className="py-4 flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-56 space-y-1.5">
                    <p className="text-sm font-semibold text-amber-900">Finish your profile for sharper matches</p>
                    <p className="text-xs text-amber-800/80">The engine is missing {100 - user.profileCompleteness}% of your details — age, income and occupation drive most eligibility rules.</p>
                    <Progress value={user.profileCompleteness} className="h-1.5" />
                  </div>
                  <Button size="sm" onClick={() => setShowQuestionnaire(true)}>Complete questionnaire</Button>
                </CardContent>
              </Card>
            )}

            {/* Section D: Recommended (top picks) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Recommended for you</h2>
                  <p className="text-sm text-muted-foreground">
                    Top picks ranked by eligibility, occupation, location and benefits.
                    {refreshing && " Refreshing…"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="sm:hidden gap-1.5" onClick={() => setShowQuestionnaire(true)}>
                    <Sparkles className="h-4 w-4" aria-hidden /> Update
                  </Button>
                  <Button variant="outline" size="sm" className="md:hidden gap-1.5" onClick={launchScheme} disabled={launching}>
                    <Rocket className="h-4 w-4" aria-hidden /> New scheme
                  </Button>
                </div>
              </div>
              {matches === null ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-64 rounded-xl" />
                  ))}
                </div>
              ) : recommended.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center space-y-2">
                    <p className="font-medium">No eligible matches yet</p>
                    <p className="text-sm text-muted-foreground">Complete the questionnaire — age, income and occupation drive most eligibility rules.</p>
                    <Button size="sm" onClick={() => setShowQuestionnaire(true)}>Complete questionnaire</Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {recommended.map((m) => (
                    <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                  ))}
                </div>
              )}
            </section>

            {/* Section A: Matching schemes */}
            <section className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                Matching schemes
                <span className="text-xs font-normal text-muted-foreground">({eligible.length}) — you meet all known conditions</span>
              </h3>
              {matches === null ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-64 rounded-xl" />
                  ))}
                </div>
              ) : eligible.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-sm text-muted-foreground">
                    No fully-matching schemes right now. Check “Potential opportunities” below — adding missing details may unlock them.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {eligible.map((m) => (
                    <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                  ))}
                </div>
              )}
            </section>

            {/* Section B: Potential opportunities */}
            {potential.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  Potential opportunities
                  <span className="text-xs font-normal text-muted-foreground">({potential.length}) — need more info or verification</span>
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {potential.map((m) => (
                    <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                  ))}
                </div>
              </section>
            )}

            {/* Section C: Not eligible */}
            {notEligible.length > 0 && (
              <details className="group">
                <summary className="cursor-pointer font-semibold flex items-center gap-2 text-muted-foreground select-none">
                  Not eligible for you
                  <span className="text-xs font-normal">({notEligible.length}) — tap to see which conditions failed</span>
                </summary>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-3">
                  {notEligible.map((m) => (
                    <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                  ))}
                </div>
              </details>
            )}
          </TabsContent>

          {/* ---------------- BROWSE: full catalogue + filters ---------------- */}
          <TabsContent value="browse" className="space-y-5 mt-0">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  className="pl-9"
                  placeholder="Search schemes by name, ministry or benefit…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search schemes"
                />
              </div>

              {/* Eligibility status filter (combines manual filters with personalization) */}
              <div className="flex gap-2 flex-wrap items-center">
                <span className="text-xs font-medium text-muted-foreground">Status:</span>
                {[
                  { v: "all", label: "All" },
                  { v: "eligible", label: "Eligible" },
                  { v: "needs-info", label: "Possibly" },
                  { v: "verification", label: "Verify" },
                  { v: "not-eligible", label: "Not eligible" },
                ].map((s) => (
                  <button
                    key={s.v}
                    onClick={() => setFStatus(s.v)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      fStatus === s.v ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
                    }`}
                    aria-pressed={fStatus === s.v}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <Select value={fState} onValueChange={setFState}>
                  <SelectTrigger aria-label="Filter by state"><SelectValue placeholder="State" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="all">All states</SelectItem>
                    {STATES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={fGender} onValueChange={setFGender}>
                  <SelectTrigger aria-label="Filter by gender"><SelectValue placeholder="Gender" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any gender</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={fOccupation} onValueChange={setFOccupation}>
                  <SelectTrigger aria-label="Filter by occupation"><SelectValue placeholder="Occupation" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="all">Any occupation</SelectItem>
                    {Object.entries(OCCUPATION_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={fLevel} onValueChange={setFLevel}>
                  <SelectTrigger aria-label="Filter by government level"><SelectValue placeholder="Level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Central + State</SelectItem>
                    <SelectItem value="Central">Central</SelectItem>
                    <SelectItem value="State">State</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  placeholder="Your income ≤ (₹)"
                  value={fIncome}
                  onChange={(e) => setFIncome(e.target.value)}
                  aria-label="Filter by income ceiling"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by category">
                <button
                  role="tab"
                  aria-selected={category === "all"}
                  onClick={() => setCategory("all")}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${category === "all" ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                >
                  All
                </button>
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = category === c.key;
                  return (
                    <button
                      role="tab"
                      aria-selected={active}
                      key={c.key}
                      onClick={() => setCategory(active ? "all" : c.key)}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {browseList === null ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-xl" />
                ))}
              </div>
            ) : browseList.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nothing matches those filters. Try widening them — or complete the questionnaire for personal results.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {browseList.map((m) => (
                  <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* ---------------- SAVED ---------------- */}
          <TabsContent value="saved" className="mt-0 space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Saved schemes</h2>
              <p className="text-sm text-muted-foreground">Bookmarked for later — your shortlist in one place.</p>
            </div>
            {matches === null ? (
              <Skeleton className="h-40 rounded-xl" />
            ) : savedList.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground space-y-2">
                  <Bookmark className="h-8 w-8 mx-auto text-muted-foreground/50" aria-hidden />
                  <p>Nothing saved yet. Tap the bookmark icon on any scheme card to keep it here.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedList.map((m) => (
                  <SchemeCard key={m.scheme.id} match={m} onOpen={() => setSelectedId(m.scheme.id)} onSave={toggleSave} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="applications" className="mt-0">
            <div className="mb-4">
              <h2 className="text-xl font-bold tracking-tight">My applications</h2>
              <p className="text-sm text-muted-foreground">Track everything you&apos;ve applied for in one place.</p>
            </div>
            <ApplicationsTab applications={applications} />
          </TabsContent>

          <TabsContent value="profile" className="mt-0">
            <ProfileTab
              user={user}
              onSaved={(u) => {
                onUser(u);
                loadMatches();
              }}
              onStartQuestionnaire={() => setShowQuestionnaire(true)}
            />
          </TabsContent>

          {user.role === "admin" && (
            <TabsContent value="admin" className="mt-0">
              <AdminTab onSchemeChanged={loadMatches} />
            </TabsContent>
          )}
        </Tabs>
      </main>

      <footer className="mt-auto border-t bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 justify-between">
          <span>© {new Date().getFullYear()} BenefitBridge · Demo build</span>
          <span>Scheme data is illustrative — always verify on official portals before applying.</span>
        </div>
      </footer>

      <SchemeDialog
        match={selected}
        user={user}
        onClose={() => setSelectedId(null)}
        onApplied={() => {
          loadMatches();
          loadApplications();
          loadNotifications();
        }}
        onToggleSave={toggleSave}
      />
    </div>
  );
}
