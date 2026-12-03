import { getSupabaseServerClient } from "@/lib/supabase-server";
import { requireAdmin } from "@/lib/auth";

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

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const { id } = await params;
  const submissionId = Number(id);
  if (!Number.isSafeInteger(submissionId) || submissionId <= 0) {
    return Response.json(
      { error: "Submission ID must be a positive integer." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("status" in body) ||
    (body.status !== "approved" && body.status !== "rejected")
  ) {
    return Response.json(
      { error: "Choose whether to approve or reject this submission." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) return configurationError();

  if (body.status === "approved") {
    const { data, error } = await supabase.rpc("approve_event_submission", {
      submission_id_input: submissionId,
    });

    if (error) {
      if (error.message.includes("not found")) {
        return Response.json({ error: "Submission not found." }, { status: 404 });
      }
      if (error.message.includes("not pending")) {
        return Response.json(
          { error: "This submission has already been reviewed." },
          { status: 409 },
        );
      }
      console.error("Could not approve event submission:", error.message);
      return Response.json(
        { error: "Could not approve event submission." },
        { status: 500 },
      );
    }

    return Response.json({ status: "approved", event_id: data });
  }

  const { data, error } = await supabase
    .from("event_submissions")
    .update({ status: "rejected", reviewed_at: new Date().toISOString() })
    .eq("submission_id", submissionId)
    .eq("status", "pending")
    .select("submission_id")
    .maybeSingle();

  if (error) {
    console.error("Could not reject event submission:", error.message);
    return Response.json(
      { error: "Could not reject event submission." },
      { status: 500 },
    );
  }
  if (!data) {
    const { data: existing, error: lookupError } = await supabase
      .from("event_submissions")
      .select("submission_id")
      .eq("submission_id", submissionId)
      .maybeSingle();

    if (lookupError) {
      console.error("Could not verify event submission:", lookupError.message);
      return Response.json(
        { error: "Could not verify event submission." },
        { status: 500 },
      );
    }
    return Response.json(
      existing
        ? { error: "This submission has already been reviewed." }
        : { error: "Submission not found." },
      { status: existing ? 409 : 404 },
    );
  }

  return Response.json({ status: "rejected" });
}
