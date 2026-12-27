// Runs before every AI request, so one person or bot can't use up the credits.
// Counts are kept in this server's memory: simple, but each server counts for itself and a restart begins again.
import { NextResponse, type NextRequest } from "next/server";

const HOUR = 3_600_000;
const PER_PERSON = Number(process.env.HOURLY_LIMIT) || 40; // requests an hour from one address
const EVERYONE = Number(process.env.DAILY_LIMIT) || 400; // requests a day in total

const counts = new Map<string, { used: number; until: number }>();

function allowed(key: string, limit: number, period: number): boolean {
  const now = Date.now();
  const count = counts.get(key);
  if (!count || count.until < now) {
    counts.set(key, { used: 1, until: now + period });
    return true;
  }
  return ++count.used <= limit;
}

export function proxy(request: NextRequest) {
  if (counts.size > 5000) for (const [key, { until }] of counts) if (until < Date.now()) counts.delete(key);
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (allowed(address, PER_PERSON, HOUR) && allowed("everyone", EVERYONE, 24 * HOUR)) return NextResponse.next();
  return NextResponse.json({ error: "That's a lot of chatting for now. Please try again later." }, { status: 429 });
}

export const config = { matcher: "/api/:path*" };
