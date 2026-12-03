import {
  authenticateUser,
  createUserSession,
  getAuthConfigurationError,
} from "@/lib/auth";

export async function POST(request: Request) {
  const configError = getAuthConfigurationError();
  if (configError) {
    return Response.json({ error: configError }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("username" in body) ||
    !("password" in body) ||
    typeof body.username !== "string" ||
    typeof body.password !== "string"
  ) {
    return Response.json({ error: "Enter a username and password." }, { status: 400 });
  }

  const user = authenticateUser(body.username, body.password);
  if (!user) {
    return Response.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  await createUserSession(user);
  return Response.json({ user });
}
