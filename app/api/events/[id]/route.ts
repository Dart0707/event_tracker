import { getSupabaseServerClient } from "@/lib/supabase-server";
import { isEventDraft } from "@/app/api/events/route";
import type { EventDraft } from "@/lib/events";
import { requireAdmin } from "@/lib/auth";

const eventFields =
  "event_id, title, description, author, location, event_date, registration_form";
type RouteContext = { params: Promise<{ id: string }> };

function configurationError() {
  return Response.json(
    {
      error:
        "Set SUPABASE_URL and use a Supabase server secret key (sb_secret_...) or legacy service_role key for SUPABASE_SECRET_KEY. Publishable/anon keys cannot access this server API.",
    },
    { status: 503 },
  );
}

async function getEventId(params: RouteContext["params"]) {
  const { id } = await params;
  const eventId = Number(id);
  return Number.isSafeInteger(eventId) && eventId > 0 ? eventId : null;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const eventId = await getEventId(params);
  if (eventId === null) {
    return Response.json({ error: "Event ID must be a positive integer." }, { status: 400 });
  }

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
    .update(draft)
    .eq("event_id", eventId)
    .select(eventFields)
    .maybeSingle();

  if (error) {
    console.error("Could not update event in Supabase:", error.message);
    return Response.json({ error: "Could not update event." }, { status: 500 });
  }

  if (!data) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }

  return Response.json({ event: data });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const eventId = await getEventId(params);
  if (eventId === null) {
    return Response.json({ error: "Event ID must be a positive integer." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) return configurationError();

  const { data, error } = await supabase
    .from("events")
    .delete()
    .eq("event_id", eventId)
    .select("event_id")
    .maybeSingle();

  if (error) {
    console.error("Could not delete event from Supabase:", error.message);
    return Response.json({ error: "Could not delete event." }, { status: 500 });
  }

  if (!data) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }

  return Response.json({ success: true });
}
