import { NextResponse } from "next/server";
import { getSupabase, TABLE } from "../../../../lib/supabase";

export const dynamic = "force-dynamic";

const STATUSES = ["New", "In Progress", "Complete"];

// PATCH /api/requests/[id] — update one request's status.
export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!/^\d+$/.test(String(rawId)) || !Number.isSafeInteger(id)) {
      return NextResponse.json(
        { error: "No request found with id " + rawId + "." },
        { status: 404 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "The request body must be valid JSON." },
        { status: 400 }
      );
    }

    const status = body && typeof body.status === "string" ? body.status.trim() : "";
    if (!STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status must be New, In Progress, or Complete." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await getSupabase()
      .from(TABLE)
      .update({ status })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw error;

    if (!updated) {
      return NextResponse.json(
        { error: "No request found with id " + id + "." },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/requests/[id] failed:", error);
    return NextResponse.json(
      { error: "Could not update the status. Please try again." },
      { status: 500 }
    );
  }
}
