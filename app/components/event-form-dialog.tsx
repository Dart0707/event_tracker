"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FlairPicker } from "@/app/components/flair-picker";
import { CloseIcon } from "@/app/components/icons";
import {
  MAX_DEPARTMENT_LENGTH,
  type EventAudienceScope,
  type EventDraft,
  type EventRecord,
} from "@/lib/events";
import { normalizeUstFlairs, type UstFlair } from "@/lib/profiles";

type EventFormDialogProps = {
  event: EventRecord | null;
  submission?: boolean;
  onClose: () => void;
  onSave: (draft: EventDraft, eventId: number | null) => Promise<void>;
};

const AUDIENCE_OPTIONS: Array<{
  value: EventAudienceScope;
  label: string;
  hint: string;
}> = [
    {
      value: "all",
      label: "All UST",
      hint: "Open to everyone",
    },
    {
      value: "college",
      label: "College-only",
      hint: "One or more colleges",
    },
    {
      value: "department",
      label: "Department-only",
      hint: "Specific department",
    },
  ];

function toLocalDateTime(value?: string | null) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function EventFormDialog({
  event,
  submission = false,
  onClose,
  onSave,
}: EventFormDialogProps) {
  const initialFlairs = normalizeUstFlairs(event?.flairs, null);
  const initialScope: EventAudienceScope =
    event?.audience_scope ??
    (event?.department ? "department" : initialFlairs.length > 0 ? "college" : "all");

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [author, setAuthor] = useState(event?.author ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [eventDate, setEventDate] = useState(toLocalDateTime(event?.event_date));
  const [registrationForm, setRegistrationForm] = useState(
    event?.registration_form ?? "",
  );
  const [audienceScope, setAudienceScope] =
    useState<EventAudienceScope>(initialScope);
  const [flairs, setFlairs] = useState<UstFlair[]>(() =>
    initialScope === "department" ? initialFlairs.slice(0, 1) : initialFlairs,
  );
  const [department, setDepartment] = useState(event?.department ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleScopeChange(nextScope: EventAudienceScope) {
    setError("");
    setAudienceScope(nextScope);
    if (nextScope === "department" && flairs.length > 1) {
      setFlairs(flairs.slice(0, 1));
    }
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setError("");

    if (registrationForm) {
      try {
        const url = new URL(registrationForm);
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          setError("Use a secure web link for the registration form.");
          return;
        }
      } catch {
        setError("Enter a valid registration form URL.");
        return;
      }
    }

    const scopedFlairs =
      audienceScope === "all"
        ? []
        : audienceScope === "department"
          ? flairs.slice(0, 1)
          : flairs;

    if (audienceScope === "college" && scopedFlairs.length === 0) {
      setError("Select at least one UST college or faculty for a college-only event.");
      return;
    }

    const trimmedDepartment = department.trim();
    if (audienceScope === "department") {
      if (scopedFlairs.length !== 1) {
        setError("Select the college or faculty that this department belongs to.");
        return;
      }
      if (!trimmedDepartment) {
        setError("Enter the department name for a department-only event.");
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          author: author.trim(),
          location: location.trim(),
          event_date: new Date(eventDate).toISOString(),
          registration_form: registrationForm.trim() || null,
          flairs: scopedFlairs,
          audience_scope: audienceScope,
          department: audienceScope === "department" ? trimmedDepartment : null,
        },
        event?.event_id ?? null,
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save this event. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="event-form-title"
        aria-modal="true"
        className="event-dialog"
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <h2 id="event-form-title">
              {event
                ? "Edit event"
                : submission
                  ? "Submit an event"
                  : "Create an event"}
            </h2>
          </div>
          <button
            aria-label="Close dialog"
            className="dialog-close"
            onClick={onClose}
            type="button"
          >
            <CloseIcon width={16} height={16} />
          </button>
        </div>

        {submission && (
          <p className="login-intro">
            Your event will be reviewed by an admin before it appears publicly.
          </p>
        )}

        <form className="event-form" onSubmit={handleSubmit}>
          <label className="form-field form-field--wide">
            <span>Event name</span>
            <input
              autoFocus
              maxLength={120}
              onChange={(changeEvent) => setTitle(changeEvent.target.value)}
              placeholder="e.g. Campus Creators Summit"
              required
              value={title}
            />
          </label>

          <label className="form-field form-field--wide">
            <span>What is it about?</span>
            <textarea
              maxLength={1200}
              onChange={(changeEvent) =>
                setDescription(changeEvent.target.value)
              }
              placeholder="Share highlights, speakers, or what attendees can expect..."
              required
              rows={3}
              value={description}
            />
          </label>

          <label className="form-field">
            <span>Organizer</span>
            <input
              maxLength={100}
              onChange={(changeEvent) => setAuthor(changeEvent.target.value)}
              placeholder="Organization or team"
              required
              value={author}
            />
          </label>

          <label className="form-field">
            <span>Date and time</span>
            <input
              onChange={(changeEvent) => setEventDate(changeEvent.target.value)}
              required
              type="datetime-local"
              value={eventDate}
            />
          </label>

          <label className="form-field form-field--wide">
            <span>Location</span>
            <input
              maxLength={160}
              onChange={(changeEvent) => setLocation(changeEvent.target.value)}
              placeholder="Venue, campus building, or online"
              required
              value={location}
            />
          </label>

          <label className="form-field form-field--wide">
            <span>
              Registration link <em>optional</em>
            </span>
            <input
              onChange={(changeEvent) =>
                setRegistrationForm(changeEvent.target.value)
              }
              placeholder="https://..."
              type="url"
              value={registrationForm}
            />
          </label>

          <div className="form-field form-field--wide">
            <span>Event audience</span>
            <div
              aria-label="Event audience scope"
              className="audience-scope-group"
              role="radiogroup"
            >
              {AUDIENCE_OPTIONS.map((option) => {
                const isActive = audienceScope === option.value;
                return (
                  <button
                    aria-checked={isActive}
                    className={`audience-scope-option ${isActive ? "audience-scope-option--active" : ""
                      }`}
                    disabled={isSaving}
                    key={option.value}
                    onClick={() => handleScopeChange(option.value)}
                    role="radio"
                    type="button"
                  >
                    <strong>{option.label}</strong>
                    <span>{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {audienceScope === "college" && (
            <FlairPicker
              compact
              disabled={isSaving}
              emptyText="Select one or more UST colleges or faculties for this event."
              hint="(select 1 or more)"
              label="Colleges"
              onChange={(next) => {
                setFlairs(next);
                setError("");
              }}
              selectionMode="multiple"
              value={flairs}
            />
          )}

          {audienceScope === "department" && (
            <>
              <FlairPicker
                compact
                disabled={isSaving}
                emptyText="Pick the college or faculty that this department belongs to."
                hint="(select 1 college)"
                label="College / Faculty"
                onChange={(next) => {
                  setFlairs(next);
                  setError("");
                }}
                selectionMode="single"
                value={flairs.slice(0, 1)}
              />

              <label className="form-field form-field--wide">
                <span>
                  Department name <em>required</em>
                </span>
                <input
                  disabled={isSaving}
                  maxLength={MAX_DEPARTMENT_LENGTH}
                  onChange={(changeEvent) => {
                    setDepartment(changeEvent.target.value);
                    setError("");
                  }}
                  placeholder="e.g. Computer Science, Chemical Engineering, Journalism..."
                  required
                  type="text"
                  value={department}
                />
              </label>
            </>
          )}

          {error && (
            <p className="form-error form-field--wide" role="alert">
              {error}
            </p>
          )}

          <div className="dialog-actions form-field--wide">
            <button
              className="button button--quiet"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="button button--primary"
              disabled={isSaving}
              type="submit"
            >
              {isSaving
                ? submission
                  ? "Submitting..."
                  : "Saving..."
                : event
                  ? "Save changes"
                  : submission
                    ? "Request approval"
                    : "Create event"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
