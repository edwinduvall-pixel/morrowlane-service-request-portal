import { NextResponse } from "next/server";
import { loadSeedRequests, sortNewestFirst, appendSeedRequest } from "../../../lib/seed";

export const dynamic = "force-dynamic";

// GET /api/requests — every request, newest first.
export async function GET() {
  try {
    const requests = sortNewestFirst(await loadSeedRequests());
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    console.error("GET /api/requests failed:", error);
    return NextResponse.json(
      { error: "Could not load service requests. Please try again." },
      { status: 500 }
    );
  }
}

// POST /api/requests — save a new request with status "New".
// Full field validation comes in the next step (step 3 of the build path).
export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "The request body must be valid JSON." },
        { status: 400 }
      );
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "The request body must be a JSON object." },
        { status: 400 }
      );
    }

    const clean = (value) => (typeof value === "string" ? value.trim() : "");

    const saved = await appendSeedRequest({
      created_at: new Date().toISOString(),
      requester_name: clean(body.requester_name),
      location: clean(body.location),
      description: clean(body.description),
      priority: clean(body.priority),
      status: "New",
    });

    return NextResponse.json({ request: saved }, { status: 201 });
  } catch (error) {
    console.error("POST /api/requests failed:", error);
    return NextResponse.json(
      { error: "Could not save the request. Please try again." },
      { status: 500 }
    );
  }
}
