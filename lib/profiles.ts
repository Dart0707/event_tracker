export const MAX_DISPLAY_NAME_LENGTH = 50;
export const MAX_FLAIRS = 3;

export const UST_FLAIRS = [
  // Ecclesiastical & Civil Faculties
  {
    value: "Sacred Theology",
    label: "Faculty of Sacred Theology",
    group: "Faculties",
  },
  {
    value: "Philosophy",
    label: "Faculty of Philosophy",
    group: "Faculties",
  },
  {
    value: "Canon Law",
    label: "Faculty of Canon Law",
    group: "Faculties",
  },
  {
    value: "Civil Law",
    label: "Faculty of Civil Law",
    group: "Faculties",
  },
  {
    value: "Medicine & Surgery",
    label: "Faculty of Medicine and Surgery",
    group: "Faculties",
  },
  {
    value: "Pharmacy",
    label: "Faculty of Pharmacy",
    group: "Faculties",
  },
  {
    value: "Arts & Letters",
    label: "Faculty of Arts and Letters (AB)",
    group: "Faculties",
  },
  {
    value: "Engineering",
    label: "Faculty of Engineering",
    group: "Faculties",
  },

  // Colleges & Conservatory
  {
    value: "Education",
    label: "College of Education",
    group: "Colleges",
  },
  {
    value: "Science",
    label: "College of Science",
    group: "Colleges",
  },
  {
    value: "Architecture",
    label: "College of Architecture",
    group: "Colleges",
  },
  {
    value: "Commerce",
    label: "College of Commerce and Business Administration",
    group: "Colleges",
  },
  {
    value: "CFAD",
    label: "College of Fine Arts and Design (CFAD)",
    group: "Colleges",
  },
  {
    value: "Music",
    label: "Conservatory of Music",
    group: "Colleges",
  },
  {
    value: "Nursing",
    label: "College of Nursing",
    group: "Colleges",
  },
  {
    value: "CRS",
    label: "College of Rehabilitation Sciences (CRS)",
    group: "Colleges",
  },
  {
    value: "CTHM",
    label: "College of Tourism and Hospitality Management (CTHM)",
    group: "Colleges",
  },
  {
    value: "CICS",
    label: "College of Information and Computing Sciences (CICS)",
    group: "Colleges",
  },
  {
    value: "AMV-COA",
    label: "Alfredo M. Velayo College of Accountancy (AMV-COA)",
    group: "Colleges",
  },

  // Institutes, Graduate & Basic Education
  {
    value: "IPEA",
    label: "Institute of Physical Education and Athletics (IPEA)",
    group: "Institutes & Schools",
  },
  {
    value: "Institute of Religion",
    label: "Institute of Religion",
    group: "Institutes & Schools",
  },
  {
    value: "Graduate School",
    label: "The Graduate School",
    group: "Institutes & Schools",
  },
  {
    value: "Graduate School of Law",
    label: "Graduate School of Law",
    group: "Institutes & Schools",
  },
  {
    value: "UST-SHS",
    label: "Senior High School (UST-SHS)",
    group: "Institutes & Schools",
  },
  {
    value: "UST-JHS",
    label: "Junior High School (UST-JHS)",
    group: "Institutes & Schools",
  },
  {
    value: "EHS",
    label: "Education High School (EHS)",
    group: "Institutes & Schools",
  },
] as const;

export type UstFlair = (typeof UST_FLAIRS)[number]["value"];
export type UstFlairOption = (typeof UST_FLAIRS)[number];

const UST_FLAIR_MAP = new Map<string, UstFlairOption>(
  UST_FLAIRS.map((item) => [item.value, item]),
);

export function isValidUstFlair(value: unknown): value is UstFlair {
  return typeof value === "string" && UST_FLAIR_MAP.has(value.trim());
}

export function getUstFlairOption(
  value: string | null | undefined,
): UstFlairOption | null {
  if (!value) return null;
  return UST_FLAIR_MAP.get(value.trim()) ?? null;
}

export function normalizeUstFlairs(
  values: unknown,
  maxFlairs: number | null = MAX_FLAIRS,
): UstFlair[] {
  if (!Array.isArray(values)) return [];
  const unique = new Set<UstFlair>();
  for (const item of values) {
    if (isValidUstFlair(item)) {
      unique.add(item.trim() as UstFlair);
      if (maxFlairs !== null && unique.size >= maxFlairs) break;
    }
  }
  return Array.from(unique);
}

export type UserProfile = {
  username: string;
  display_name: string | null;
  flairs: UstFlair[];
  updated_at: string | null;
};

export type ProfileUpdateInput = {
  display_name?: string | null;
  flairs?: UstFlair[];
};

export function createDefaultProfile(username: string): UserProfile {
  return {
    username,
    display_name: null,
    flairs: [],
    updated_at: null,
  };
}

export function validateProfileUpdate(rawInput: unknown):
  | {
    data: {
      display_name: string | null;
      flairs: UstFlair[];
    };
    error: null;
  }
  | { data: null; error: string } {
  if (!rawInput || typeof rawInput !== "object") {
    return { data: null, error: "Invalid profile payload." };
  }

  const input = rawInput as Record<string, unknown>;

  // Display name
  let displayName: string | null = null;
  if (input.display_name !== undefined && input.display_name !== null) {
    if (typeof input.display_name !== "string") {
      return { data: null, error: "Display name must be text." };
    }
    const trimmed = input.display_name.trim();
    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      return {
        data: null,
        error: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`,
      };
    }
    displayName = trimmed.length > 0 ? trimmed : null;
  }

  // UST College Flairs (array of strict enum values)
  let flairs: UstFlair[] = [];
  if (input.flairs !== undefined && input.flairs !== null) {
    if (!Array.isArray(input.flairs)) {
      return { data: null, error: "Flairs must be a list of UST units." };
    }

    const unique = new Set<UstFlair>();
    for (const rawFlair of input.flairs) {
      if (!isValidUstFlair(rawFlair)) {
        return {
          data: null,
          error: "One or more selected UST colleges or faculties are invalid.",
        };
      }
      unique.add(rawFlair.trim() as UstFlair);
    }

    if (unique.size > MAX_FLAIRS) {
      return {
        data: null,
        error: `You can attach up to ${MAX_FLAIRS} UST flairs.`,
      };
    }

    flairs = Array.from(unique);
  }

  return {
    data: {
      display_name: displayName,
      flairs,
    },
    error: null,
  };
}