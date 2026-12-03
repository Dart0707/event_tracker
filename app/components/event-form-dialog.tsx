"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CloseIcon } from "@/app/components/icons";
import type { EventDraft, EventRecord } from "@/lib/events";

type EventFormDialogProps = {
  event: EventRecord | null;
  submission?: boolean;
  onClose: () => void;
  onSave: (draft: EventDraft, eventId: number | null) => Promise<void>;
};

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
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [author, setAuthor] = useState(event?.author ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [eventDate, setEventDate] = useState(toLocalDateTime(event?.event_date));
  const [registrationForm, setRegistrationForm] = useState(
    event?.registration_form ?? "",
  );
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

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
