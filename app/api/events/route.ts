import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { EventDraft } from "@/lib/events";
import { requireAdmin } from "@/lib/auth";

const eventFields =
  "event_id, title, description, author, location, event_date, registration_form";

function isEventDraft(value: unknown): value is EventDraft {
  if (!value || typeof value !== "object") return false;

  const event = value as Record<string, unknown>;
  const requiredTextFields = ["title", "description", "author", "location"];

  if (
    requiredTextFields.some(
      (field) =>
        typeof event[field] !== "string" ||
        (event[field] as string).trim().length === 0,
    )
  ) {
    return false;
  }

  if (
    typeof event.event_date !== "string" ||
    Number.isNaN(Date.parse(event.event_date))
  ) {
    return false;
  }

  if (
    event.registration_form !== null &&
    event.registration_form !== undefined &&
    typeof event.registration_form !== "string"
  ) {
    return false;
  }

  if (typeof event.registration_form === "string" && event.registration_form) {
    try {
      const url = new URL(event.registration_form);
      if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    } catch {
      return false;
    }
  }

  return true;
}

function configurationError() {
  return Response.json(
    {
      error:
        "Set SUPABASE_URL and use a Supabase server secret key (sb_secret_...) or legacy service_role key for SUPABASE_SECRET_KEY. Publishable/anon keys cannot access this server API.",
    },
    { status: 503 },
  );
}

export async function GET() {
  const supabase = getSupabaseServerClient();
  if (!supabase) return configurationError();

  const { data, error } = await supabase
    .from("events")
    .select(eventFields)
    .order("event_date", { ascending: true, nullsFirst: false })
    .limit(200);

  if (error) {
    console.error("Could not load events from Supabase:", error.message);
    return Response.json({ error: "Could not load events from Supabase." }, { status: 500 });
  }

  return Response.json({ events: data });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const supabase = getSupabaseServerClient();
  if (!supabase) return configurationError();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isEventDraft(body)) {
    return Response.json(
      { error: "Enter a title, description, organizer, location, and valid event date." },
      { status: 400 },
    );
  }

  const draft: EventDraft = {
    title: body.title.trim(),
    description: body.description.trim(),
    author: body.author.trim(),
    location: body.location.trim(),
    event_date: new Date(body.event_date).toISOString(),
    registration_form: body.registration_form?.trim() || null,
  };
  const { data, error } = await supabase
    .from("events")
    .insert(draft)
    .select(eventFields)
    .single();

  if (error) {
    console.error("Could not create event in Supabase:", error.message);
    return Response.json({ error: "Could not create event." }, { status: 500 });
  }

  return Response.json({ event: data }, { status: 201 });
}

export { isEventDraft };
