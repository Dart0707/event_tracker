import {
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from "@/lib/profiles-server";

export async function GET() {
  const result = await getCurrentUserProfile();
  if (result.error) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json({ profile: result.data });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = await updateCurrentUserProfile(body);
  if (result.error) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json({ profile: result.data });
}