import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public scheme catalogue with combined filters. All filters are optional and
// combine with each other; `search` matches name / description / department /
// benefits. Returns schemes with their meta fields (level, website, verified).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") ?? "").toLowerCase().trim();
  const category = searchParams.get("category") ?? "all";
  const state = searchParams.get("state") ?? "";
  const gender = searchParams.get("gender") ?? "";
  const occupation = searchParams.get("occupation") ?? "";
  const maxIncome = Number(searchParams.get("maxIncome") ?? "");
  const governmentLevel = searchParams.get("governmentLevel") ?? "";
  const activeOnly = searchParams.get("includeInactive") !== "true";

  const schemes = activeOnly
    ? await db.scheme.findMany({ where: { isActive: true } })
    : await db.scheme.findMany();

  const filtered = schemes.filter((s) => {
    const cats = s.categories.split(",").map((c) => c.trim());
    const matchesCategory = category === "all" || cats.includes(category);

    const matchesSearch =
      !search ||
      s.name.toLowerCase().includes(search) ||
      s.description.toLowerCase().includes(search) ||
      s.department.toLowerCase().includes(search) ||
      s.benefits.toLowerCase().includes(search);

    // Filter: state — scheme must run in that state (states null = all India)
    const matchesState =
      !state ||
      (s.states
        ? s.states.toLowerCase().split(",").map((x) => x.trim()).includes(state.toLowerCase())
        : true);

    // Filter: gender — scheme must accept that gender (null = any)
    const matchesGender =
      !gender || (s.genders ? s.genders.toLowerCase().split(",").map((x) => x.trim()).includes(gender) : true);

    // Filter: occupation — scheme must include that occupation (null = any)
    const matchesOccupation =
      !occupation ||
      (s.occupations ? s.occupations.toLowerCase().split(",").map((x) => x.trim()).includes(occupation) : true);

    // Filter: income ceiling — scheme's limit must be >= user's income
    const matchesIncome =
      !Number.isFinite(maxIncome) || maxIncome <= 0 || s.maxIncome === null || s.maxIncome >= maxIncome;

    // Filter: government level
    const matchesLevel = !governmentLevel || s.governmentLevel === governmentLevel;

    return (
      matchesCategory && matchesSearch && matchesState && matchesGender &&
      matchesOccupation && matchesIncome && matchesLevel
    );
  });

  return NextResponse.json({ schemes: filtered });
}
