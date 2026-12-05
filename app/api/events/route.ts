import { getSupabaseServerClient } from "@/lib/supabase-server";
import { parseEventDraft } from "@/lib/events";
import { requireAdmin } from "@/lib/auth";

const eventFields =
  "event_id, title, description, author, location, event_date, registration_form, flairs, audience_scope, department";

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
    console.error('Could not load events from Supabase:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
      cause: error.cause, // <-- Shows the underlying Node socket error (e.g., ETIMEDOUT, ECONNRESET)
    });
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
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = parseEventDraft(body);
  if (parsed.error !== null) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("events")
    .insert(parsed.data)
    .select(eventFields)
    .single();

  if (error) {
    console.error("Could not create event in Supabase:", error.message);
    return Response.json({ error: "Could not create event." }, { status: 500 });
  }

  return Response.json({ event: data }, { status: 201 });
}
