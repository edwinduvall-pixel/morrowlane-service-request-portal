import { NextResponse } from "next/server";
import { fetchAllRequests } from "../../../lib/supabase";

export const dynamic = "force-dynamic";

// Year-month key in UTC, e.g. "2026-08".
function monthKey(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return null;
  return date.getUTCFullYear() + "-" + String(date.getUTCMonth() + 1).padStart(2, "0");
}

// GET /api/summary — counts for the three tiles.
export async function GET() {
  try {
    const requests = await fetchAllRequests();

    const open = requests.filter((r) => r.status !== "Complete");
    const urgentOpen = open.filter((r) => r.priority === "Urgent");

    // "This month" = the month of the most recent request in the data, not today's month.
    let latest = null;
    for (const r of requests) {
      const time = new Date(r.created_at).getTime();
      if (!Number.isNaN(time) && (latest === null || time > latest.time)) {
        latest = { time, created_at: r.created_at };
      }
    }
    const latestMonth = latest ? monthKey(latest.created_at) : null;

    const completedThisMonth = latestMonth
      ? requests.filter(
          (r) => r.status === "Complete" && monthKey(r.created_at) === latestMonth
        ).length
      : 0;

    return NextResponse.json(
      {
        open_requests: open.length,
        urgent_open: urgentOpen.length,
        completed_this_month: completedThisMonth,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/summary failed:", error);
    return NextResponse.json(
      { error: "Could not load the request summary. Please try again." },
      { status: 500 }
    );
  }
}
