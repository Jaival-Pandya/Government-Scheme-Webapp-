"use client";

import { useEffect, useState } from "react";
import AuthScreen from "@/components/app/auth-screen";
import Dashboard from "@/components/app/dashboard";
import type { PublicUser } from "@/components/app/types";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      })
      .catch(() => undefined)
      .finally(() => setBooting(false));
  }, []);

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-12 w-12 rounded-lg" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  return user ? (
    <Dashboard user={user} onUser={setUser} onLogout={() => setUser(null)} />
  ) : (
    <AuthScreen onAuthed={setUser} />
  );
}
