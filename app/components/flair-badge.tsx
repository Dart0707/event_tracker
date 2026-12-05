import { getUstFlairOption, normalizeUstFlairs } from "@/lib/profiles";

type FlairBadgeProps = {
  flair: string | null | undefined;
  variant?: "light" | "dark";
  className?: string;
};

export function FlairBadge({
  flair,
  variant = "light",
  className = "",
}: FlairBadgeProps) {
  const option = getUstFlairOption(flair);
  if (!option) return null;

  const classes = [
    "flair-badge",
    variant === "dark" ? "flair-badge--dark" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} title={`UST — ${option.label}`}>
      {option.value}
    </span>
  );
}

type FlairBadgeListProps = {
  flairs: readonly string[] | null | undefined;
  variant?: "light" | "dark";
  className?: string;
};

export function FlairBadgeList({
  flairs,
  variant = "light",
  className = "",
}: FlairBadgeListProps) {
  const validFlairs = normalizeUstFlairs(flairs, null);
  if (validFlairs.length === 0) return null;

  return (
    <span className={["flair-list", className].filter(Boolean).join(" ")}>
      {validFlairs.map((flair) => (
        <FlairBadge flair={flair} key={flair} variant={variant} />
      ))}
    </span>
  );
}

type EventAudienceBadgesProps = {
  flairs: readonly string[] | null | undefined;
  department?: string | null;
  variant?: "light" | "dark";
  className?: string;
};

export function EventAudienceBadges({
  flairs,
  department,
  variant = "light",
  className = "",
}: EventAudienceBadgesProps) {
  const validFlairs = normalizeUstFlairs(flairs, null);
  const trimmedDepartment = department?.trim() ?? "";

  if (validFlairs.length === 0 && !trimmedDepartment) return null;

  return (
    <span className={["flair-list", className].filter(Boolean).join(" ")}>
      {validFlairs.map((flair) => (
        <FlairBadge flair={flair} key={flair} variant={variant} />
      ))}
      {trimmedDepartment && (
        <span
          className={[
            "department-badge",
            variant === "dark" ? "department-badge--dark" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          title={`Department-only: ${trimmedDepartment}`}
        >
          Dept · {trimmedDepartment}
        </span>
      )}
    </span>
  );
}
