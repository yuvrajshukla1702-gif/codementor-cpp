import { NextResponse } from "next/server";
import { syncPlatforms } from "@/lib/platform-sync";

export async function POST(req: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      ok: false,
      errors: [
        "Local progress database is not configured, so platform sync is off.",
      ],
    });
  }
  const force = new URL(req.url).searchParams.get("force") === "1";
  try {
    const result = await syncPlatforms({ force });
    return NextResponse.json({ ok: result.errors.length === 0, ...result });
  } catch {
    return NextResponse.json({
      ok: false,
      errors: ["Platform sync did not finish."],
    });
  }
}
