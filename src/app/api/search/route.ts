import { NextRequest, NextResponse } from "next/server";
import { getEngine } from "@/lib/engine-singleton";
import { recordSearch } from "@/lib/analytics";
import type { SearchParams } from "@/lib/types";

export async function GET(request: NextRequest) {
  const start = performance.now();

  try {
    const { searchParams } = request.nextUrl;

    const params: SearchParams = {
      q: searchParams.get("q") ?? undefined,
      credit: searchParams.get("credit") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
      restrictions: searchParams.getAll("restrictions").flatMap((r) =>
        r.split(",").map((s) => s.trim()).filter(Boolean)
      ),
      sort: (searchParams.get("sort") as "asc" | "desc") ?? "desc",
      page: Number(searchParams.get("page") ?? 1),
      pageSize: Number(searchParams.get("pageSize") ?? 12),
    };

    const engine = getEngine();
    const result = engine.search(params);

    const queryTimeMs = Math.round(performance.now() - start);

    recordSearch(params.q ?? "", queryTimeMs);

    return NextResponse.json({ ...result, queryTimeMs });
  } catch (err) {
    console.error("[search] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
