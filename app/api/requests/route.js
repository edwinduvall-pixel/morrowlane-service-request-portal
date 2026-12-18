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

const LOCATIONS = ["Minneapolis", "Chicago", "Denver", "Austin"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const MAX_DESCRIPTION = 500;

// Returns a plain-English error naming the problem field, or null if the fields are valid.
function validate(fields) {
  if (!fields.requester_name) return "Requester name is required.";
  if (!fields.location) return "Location is required.";
  if (!fields.description) return "Description is required.";
  if (!fields.priority) return "Priority is required.";

  if (!LOCATIONS.includes(fields.location)) {
    return "Location must be Minneapolis, Chicago, Denver, or Austin.";
  }
  if (!PRIORITIES.includes(fields.priority)) {
    return "Priority must be Low, Medium, High, or Urgent.";
  }
  if (fields.description.length > MAX_DESCRIPTION) {
    return (
      "Description must be " + MAX_DESCRIPTION + " characters or fewer (it is currently " +
      fields.description.length + ")."
    );
  }
  return null;
}

// POST /api/requests — validate, then save a new request with status "New".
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

    const fields = {
      requester_name: clean(body.requester_name),
      location: clean(body.location),
      description: clean(body.description),
      priority: clean(body.priority),
    };

    const error = validate(fields);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const saved = await appendSeedRequest({
      created_at: new Date().toISOString(),
      ...fields,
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
