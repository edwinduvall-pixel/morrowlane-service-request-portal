import { NextResponse } from "next/server";
import { fetchAllRequests } from "../../../lib/supabase";

// Quote a value for CSV if it contains a comma, quote, or line break.
function toCsvField(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export const dynamic = "force-dynamic";

const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "requester_name",
  "location",
  "description",
  "priority",
  "status",
];

// GET /api/export — every request, newest first, as a downloadable CSV file.
export async function GET() {
  try {
    const requests = await fetchAllRequests();

    const lines = [EXPORT_COLUMNS.join(",")].concat(
      requests.map((r) => EXPORT_COLUMNS.map((column) => toCsvField(r[column])).join(","))
    );

    // The leading BOM lets Excel read characters like "—" correctly.
    const csv = "﻿" + lines.join("\r\n") + "\r\n";

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="morrowlane-requests.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/export failed:", error);
    return NextResponse.json(
      { error: "Could not export requests. Please try again." },
      { status: 500 }
    );
  }
}
