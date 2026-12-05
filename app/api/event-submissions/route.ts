import { getSupabaseServerClient } from "@/lib/supabase-server";
import { parseEventDraft } from "@/lib/events";
import { requireAdmin, requireUser } from "@/lib/auth";
import { getProfilesByUsernames } from "@/lib/profiles-server";

const submissionFields =
  "submission_id, title, description, author, location, event_date, registration_form, flairs, audience_scope, department, submitted_by, status, created_at";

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
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const supabase = getSupabaseServerClient();
  if (!supabase) return configurationError();

  const { data, error } = await supabase
    .from("event_submissions")
    .select(submissionFields)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) {
    console.error("Could not load event submissions from Supabase:", error.message);
    return Response.json(
      { error: "Could not load event submissions." },
      { status: 500 },
    );
  }

  const profiles = await getProfilesByUsernames(
    (data ?? []).map((item) => item.submitted_by),
  );

  return Response.json({ submissions: data, profiles });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  if (!auth.user) {
    return Response.json({ error: "Sign in to continue." }, { status: 401 });
  }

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
    .from("event_submissions")
    .insert({ ...parsed.data, submitted_by: auth.user.username })
    .select(submissionFields)
    .single();

  if (error) {
    console.error("Could not submit event to Supabase:", error.message);
    return Response.json({ error: "Could not submit event." }, { status: 500 });
  }

  return Response.json({ submission: data }, { status: 201 });
}
