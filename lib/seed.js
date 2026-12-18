import { readFile, appendFile, writeFile } from "fs/promises";
import path from "path";

const SEED_PATH = path.join(process.cwd(), "data", "seed-requests.csv");

// Parse CSV text into an array of rows (arrays of strings).
// Handles double-quoted fields that contain commas, newlines, or escaped quotes ("").
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((value) => value.trim() !== ""));
}

// Load the seed requests as objects. Ids are assigned in file order (oldest = 1).
export async function loadSeedRequests() {
  const text = await readFile(SEED_PATH, "utf8");
  const [header, ...rows] = parseCsv(text.replace(/^﻿/, ""));
  const columns = header.map((name) => name.trim());

  return rows.map((values, index) => {
    const request = { id: index + 1 };
    columns.forEach((column, i) => {
      request[column] = (values[i] ?? "").trim();
    });
    return request;
  });
}

const COLUMNS = ["created_at", "requester_name", "location", "description", "priority", "status"];

// Quote a value for CSV if it contains a comma, quote, or line break.
export function toCsvField(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

// Append one request to the CSV and return it with its new id.
export async function appendSeedRequest(fields) {
  const text = await readFile(SEED_PATH, "utf8");
  const existing = parseCsv(text.replace(/^﻿/, "")).length - 1; // minus header
  const prefix = text.length > 0 && !text.endsWith("\n") ? "\n" : "";
  const line = COLUMNS.map((column) => toCsvField(fields[column])).join(",");

  await appendFile(SEED_PATH, prefix + line + "\n", "utf8");

  return { id: existing + 1, ...Object.fromEntries(COLUMNS.map((c) => [c, fields[c]])) };
}

// Change one request's status and rewrite the CSV. Returns the updated request, or null if no such id.
export async function updateSeedRequestStatus(id, status) {
  const requests = await loadSeedRequests();
  const target = requests.find((r) => r.id === id);
  if (!target) return null;

  target.status = status;

  const lines = [COLUMNS.join(",")].concat(
    requests.map((r) => COLUMNS.map((column) => toCsvField(r[column])).join(","))
  );
  await writeFile(SEED_PATH, lines.join("\n") + "\n", "utf8");

  return target;
}

// Newest first, by created_at.
export function sortNewestFirst(requests) {
  return [...requests].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
}
