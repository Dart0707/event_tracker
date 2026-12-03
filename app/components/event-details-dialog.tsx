"use client";

import type { EventRecord } from "@/lib/events";

type EventDetailsDialogProps = {
  event: EventRecord;
  onClose: () => void;
};

function formatEventDate(value: string | null) {
  if (!value) return "Date to be announced";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";

  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function EventDetailsDialog({
  event,
  onClose,
}: EventDetailsDialogProps) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="event-details-title"
        aria-modal="true"
        className="event-dialog event-details-dialog"
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">EVENT DETAILS · #{event.event_id}</p>
            <h2 id="event-details-title">{event.title}</h2>
          </div>
          <button
            aria-label="Close event details"
            className="dialog-close"
            onClick={onClose}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </div>

        <p className="event-details-description">{event.description}</p>

        <dl className="event-details-list">
          <div>
            <dt>Date and time</dt>
            <dd>{formatEventDate(event.event_date)}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{event.location}</dd>
          </div>
          <div>
            <dt>Organizer</dt>
            <dd>{event.author}</dd>
          </div>
          <div>
            <dt>Registration</dt>
            <dd>
              {event.registration_form ? (
                <a
                  href={event.registration_form}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Open registration form ↗
                </a>
              ) : (
                "No registration link"
              )}
            </dd>
          </div>
        </dl>

        <div className="dialog-actions">
          <button
            className="button button--quiet"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
