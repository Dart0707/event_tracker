"use client";

import { useEffect } from "react";
import { EventAudienceBadges } from "@/app/components/flair-badge";
import {
  ClockIcon,
  CloseIcon,
  EditIcon,
  ExternalLinkIcon,
  MapPinIcon,
  UserIcon,
} from "@/app/components/icons";
import type { EventRecord } from "@/lib/events";

type EventDetailsDialogProps = {
  event: EventRecord;
  onClose: () => void;
  onEdit?: () => void;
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
  onEdit,
}: EventDetailsDialogProps) {
  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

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
            {(event.flairs?.length > 0 || event.department) && (
              <div className="event-details-flairs">
                <EventAudienceBadges
                  department={event.department}
                  flairs={event.flairs}
                />
              </div>
            )}
          </div>
          <button
            aria-label="Close event details"
            className="dialog-close"
            onClick={onClose}
            type="button"
          >
            <CloseIcon width={16} height={16} />
          </button>
        </div>

        <div className="event-details-description-box">
          <p className="event-details-description">{event.description}</p>
        </div>

        <dl className="event-details-list">
          <div className="event-details-item">
            <dt>
              <ClockIcon width={14} height={14} />
              Date and time
            </dt>
            <dd>{formatEventDate(event.event_date)}</dd>
          </div>
          <div className="event-details-item">
            <dt>
              <MapPinIcon width={14} height={14} />
              Location
            </dt>
            <dd>{event.location}</dd>
          </div>
          <div className="event-details-item">
            <dt>
              <UserIcon width={14} height={14} />
              Organizer
            </dt>
            <dd>{event.author}</dd>
          </div>
          <div className="event-details-item">
            <dt>
              <ExternalLinkIcon width={14} height={14} />
              Registration
            </dt>
            <dd>
              {event.registration_form ? (
                <a
                  href={event.registration_form}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Open registration form
                  <ExternalLinkIcon width={13} height={13} />
                </a>
              ) : (
                "No registration link provided"
              )}
            </dd>
          </div>
        </dl>

        <div className="dialog-actions">
          {onEdit && (
            <button
              className="button button--quiet"
              onClick={onEdit}
              type="button"
            >
              <EditIcon width={14} height={14} />
              Edit event
            </button>
          )}
          <div className="dialog-actions-right">
            <button
              className="button button--quiet"
              onClick={onClose}
              type="button"
            >
              Close
            </button>
            {event.registration_form && (
              <a
                className="button button--primary"
                href={event.registration_form}
                rel="noopener noreferrer"
                target="_blank"
              >
                Register now
                <ExternalLinkIcon width={14} height={14} />
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
