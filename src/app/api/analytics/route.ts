import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/analytics";

export async function GET() {
  return NextResponse.json(getSnapshot());
}
