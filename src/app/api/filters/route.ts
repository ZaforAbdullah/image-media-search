import { NextResponse } from "next/server";
import { getEngine } from "@/lib/engine-singleton";

export async function GET() {
  const engine = getEngine();
  return NextResponse.json({
    credits: engine.getCredits(),
    restrictions: engine.getRestrictions(),
  });
}
