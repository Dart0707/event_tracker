import { isValidUstFlair, type UstFlair } from "@/lib/profiles";

export type EventAudienceScope = "all" | "college" | "department";
export const MAX_DEPARTMENT_LENGTH = 100;

export type EventRecord = {
  event_id: number;
  title: string;
  description: string;
  author: string;
  location: string;
  event_date: string | null;
  registration_form: string | null;
  flairs: UstFlair[];
  audience_scope: EventAudienceScope;
  department: string | null;
};

export type EventDraft = Omit<EventRecord, "event_id" | "event_date"> & {
  event_date: string;
};

export type EventSubmission = EventDraft & {
  submission_id: number;
  submitted_by: string;
  status: "pending";
  created_at: string;
};

function isValidAudienceScope(value: unknown): value is EventAudienceScope {
  return value === "all" || value === "college" || value === "department";
}

export function parseEventDraft(
  value: unknown,
): { data: EventDraft; error: null } | { data: null; error: string } {
  if (!value || typeof value !== "object") {
    return {
      data: null,
      error: "Enter a title, description, organizer, location, and valid event date.",
    };
  }

  const event = value as Record<string, unknown>;
  const requiredTextFields = ["title", "description", "author", "location"] as const;

  if (
    requiredTextFields.some(
      (field) =>
        typeof event[field] !== "string" ||
        (event[field] as string).trim().length === 0,
    )
  ) {
    return {
      data: null,
      error: "Enter a title, description, organizer, location, and valid event date.",
    };
  }

  if (
    typeof event.event_date !== "string" ||
    Number.isNaN(Date.parse(event.event_date))
  ) {
    return {
      data: null,
      error: "Enter a title, description, organizer, location, and valid event date.",
    };
  }

  if (
    event.registration_form !== null &&
    event.registration_form !== undefined &&
    typeof event.registration_form !== "string"
  ) {
    return {
      data: null,
      error: "Enter a valid registration form URL.",
    };
  }

  let registrationForm: string | null = null;
  if (typeof event.registration_form === "string" && event.registration_form.trim()) {
    try {
      const url = new URL(event.registration_form.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return {
          data: null,
          error: "Use a secure web link for the registration form.",
        };
      }
      registrationForm = event.registration_form.trim();
    } catch {
      return {
        data: null,
        error: "Enter a valid registration form URL.",
      };
    }
  }

  let flairs: UstFlair[] = [];
  if (event.flairs !== undefined && event.flairs !== null) {
    if (!Array.isArray(event.flairs)) {
      return {
        data: null,
        error: "Flairs must be a list of valid UST colleges or faculties.",
      };
    }

    const unique = new Set<UstFlair>();
    for (const rawFlair of event.flairs) {
      if (!isValidUstFlair(rawFlair)) {
        return {
          data: null,
          error: "One or more selected UST colleges or faculties are invalid.",
        };
      }
      unique.add(rawFlair.trim() as UstFlair);
    }
    flairs = Array.from(unique);
  }

  let audienceScope: EventAudienceScope =
    flairs.length > 0 ? "college" : "all";
  if (event.audience_scope !== undefined && event.audience_scope !== null) {
    if (!isValidAudienceScope(event.audience_scope)) {
      return {
        data: null,
        error: "Audience scope must be all, college, or department.",
      };
    }
    audienceScope = event.audience_scope;
  }

  if (
    event.department !== null &&
    event.department !== undefined &&
    typeof event.department !== "string"
  ) {
    return {
      data: null,
      error: "Department name must be text.",
    };
  }

  const trimmedDepartment =
    typeof event.department === "string" ? event.department.trim() : "";

  if (audienceScope === "all") {
    flairs = [];
  } else if (audienceScope === "college") {
    if (flairs.length === 0) {
      return {
        data: null,
        error: "Select at least one UST college or faculty for a college-only event.",
      };
    }
  } else if (audienceScope === "department") {
    if (flairs.length !== 1) {
      return {
        data: null,
        error: "Select the single college or faculty for a department-only event.",
      };
    }
    if (!trimmedDepartment) {
      return {
        data: null,
        error: "Enter the department name for a department-only event.",
      };
    }
    if (trimmedDepartment.length > MAX_DEPARTMENT_LENGTH) {
      return {
        data: null,
        error: `Department name must be ${MAX_DEPARTMENT_LENGTH} characters or fewer.`,
      };
    }
  }

  return {
    data: {
      title: (event.title as string).trim(),
      description: (event.description as string).trim(),
      author: (event.author as string).trim(),
      location: (event.location as string).trim(),
      event_date: new Date(event.event_date).toISOString(),
      registration_form: registrationForm,
      flairs,
      audience_scope: audienceScope,
      department: audienceScope === "department" ? trimmedDepartment : null,
    },
    error: null,
  };
}
