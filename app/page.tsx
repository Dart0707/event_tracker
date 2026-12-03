"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EventDetailsDialog } from "@/app/components/event-details-dialog";
import { EventFormDialog } from "@/app/components/event-form-dialog";
import { LoginDialog } from "@/app/components/login-dialog";
import type { AppUser } from "@/lib/auth-types";
import type {
  EventDraft,
  EventRecord,
  EventSubmission,
} from "@/lib/events";

type ApiResult = {
  events?: EventRecord[];
  error?: string;
};

type SubmissionsResult = {
  submissions?: EventSubmission[];
  error?: string;
};

type SessionResult = { user: AppUser | null; error?: string };

async function requestEvents() {
  const response = await fetch("/api/events", { cache: "no-store" });
  const result = (await response.json()) as ApiResult;
  if (!response.ok) throw new Error(result.error ?? "Could not load events.");
  return result.events ?? [];
}

async function requestSubmissions() {
  const response = await fetch("/api/event-submissions", { cache: "no-store" });
  const result = (await response.json()) as SubmissionsResult;
  if (!response.ok) {
    throw new Error(result.error ?? "Could not load event submissions.");
  }
  return result.submissions ?? [];
}

function formatEventDate(value: string | null) {
  if (!value) return "Date to be announced";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";

  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function Home() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [submissions, setSubmissions] = useState<EventSubmission[]>([]);
  const [search, setSearch] = useState("");
  const [viewingEvent, setViewingEvent] = useState<EventRecord | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventRecord | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [reviewingSubmission, setReviewingSubmission] = useState<number | null>(
    null,
  );
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEvents = useCallback(async () => {
    try {
      setEvents(await requestEvents());
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not connect to Supabase.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const sessionResponse = await fetch("/api/auth/me", {
          cache: "no-store",
        });
        const session = (await sessionResponse.json()) as SessionResult;
        if (!sessionResponse.ok) {
          throw new Error(session.error ?? "Could not check your session.");
        }
        if (active) setUser(session.user);

        const loadedEvents = await requestEvents();
        if (active) {
          setEvents(loadedEvents);
          setError("");
        }
        if (session.user?.role === "admin") {
          const loadedSubmissions = await requestSubmissions();
          if (active) setSubmissions(loadedSubmissions);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not connect to the event service.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return events;
    return events.filter((event) =>
      [event.title, event.description, event.author, event.location]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [events, search]);

  async function saveEvent(draft: EventDraft, eventId: number | null) {
    const response = await fetch(
      eventId === null ? "/api/events" : `/api/events/${eventId}`,
      {
        method: eventId === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      },
    );
    const result = (await response.json()) as ApiResult;
    if (!response.ok) throw new Error(result.error ?? "Could not save event.");
    setIsCreating(false);
    setEditingEvent(null);
    await loadEvents();
  }

  async function submitEventRequest(draft: EventDraft, eventId: number | null) {
    if (eventId !== null) throw new Error("A new submission cannot edit an event.");

    const response = await fetch("/api/event-submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(result.error ?? "Could not submit event.");
    }

    setIsSubmittingRequest(false);
    setNotice("Your event request was sent to an admin for approval.");
  }

  async function reviewSubmission(
    submissionId: number,
    status: "approved" | "rejected",
  ) {
    setError("");
    setReviewingSubmission(submissionId);
    try {
      const response = await fetch(`/api/event-submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "Could not review event submission.");
      }

      setSubmissions(await requestSubmissions());
      if (status === "approved") await loadEvents();
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not review event submission.",
      );
    } finally {
      setReviewingSubmission(null);
    }
  }

  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out.");
      setUser(null);
      setSubmissions([]);
      setIsCreating(false);
      setIsSubmittingRequest(false);
      setEditingEvent(null);
    } catch (logoutError) {
      setError(
        logoutError instanceof Error ? logoutError.message : "Could not sign out.",
      );
    }
  }

  async function deleteEvent(event: EventRecord) {
    if (!window.confirm(`Delete "${event.title}"?`)) return;

    try {
      const response = await fetch(`/api/events/${event.event_id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok) throw new Error(result.error ?? "Could not delete event.");
      await loadEvents();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "Could not delete event.",
      );
    }
  }

  return (
    <main className="page">
      <header className="header">
        <Link aria-label="home" className="wordmark" href="/">
          UST Event Tracker
        </Link>
        <div className="account-actions">
          <span className="role-badge">
            {user ? `${user.role} · ${user.username}` : "Guest view"}
          </span>
          {user ? (
            <button
              className="button button--quiet"
              onClick={() => void signOut()}
              type="button"
            >
              Sign out
            </button>
          ) : (
            <button
              className="button button--quiet"
              onClick={() => setIsLoginOpen(true)}
              type="button"
            >
              Sign in
            </button>
          )}
          {user?.role === "user" && (
            <button
              className="button button--primary"
              onClick={() => {
                setNotice("");
                setIsSubmittingRequest(true);
              }}
              type="button"
            >
              Submit an event
            </button>
          )}
          {user?.role === "admin" && (
            <button
              className="button button--primary"
              onClick={() => setIsCreating(true)}
              type="button"
            >
              <span aria-hidden="true">+</span> New event
            </button>
          )}
        </div>
      </header>

      <section className="content">
        <p className="eyebrow">EVENT TRACKER</p>
        <div className="title-row">
          <div>
            <h1>Your events</h1>
            <p className="subtitle">
              {user?.role === "admin"
                ? "Manage the events you’re hosting."
                : user?.role === "user"
                  ? "Browse events or request approval for one of your own."
                  : "Browse events and find something to join."}
            </p>
          </div>
          <span className="event-count">{events.length} events</span>
        </div>

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}

        {user?.role === "admin" && (
          <section
            aria-labelledby="submission-review-title"
            className="submission-review"
          >
            <div className="submission-review-heading">
              <h2 id="submission-review-title">Pending event requests</h2>
              <span>{submissions.length}</span>
            </div>
            {submissions.length === 0 ? (
              <p className="submission-empty">No event requests to review.</p>
            ) : (
              <div className="submission-list">
                {submissions.map((submission) => (
                  <article
                    className="submission-card"
                    key={submission.submission_id}
                  >
                    <div className="submission-details">
                      <h3>{submission.title}</h3>
                      <p className="submission-meta">
                        Submitted by {submission.submitted_by}
                      </p>
                      <details className="submission-expander">
                        <summary>View full request</summary>
                        <dl className="submission-data">
                          <dt>Organizer</dt>
                          <dd>{submission.author}</dd>
                          <dt>Date and time</dt>
                          <dd>{formatEventDate(submission.event_date)}</dd>
                          <dt>Location</dt>
                          <dd>{submission.location}</dd>
                          <dt>Description</dt>
                          <dd>{submission.description}</dd>
                          {submission.registration_form && (
                            <>
                              <dt>Registration</dt>
                              <dd>
                                <a
                                  href={submission.registration_form}
                                  rel="noopener noreferrer"
                                  target="_blank"
                                >
                                  Open registration form ↗
                                </a>
                              </dd>
                            </>
                          )}
                        </dl>
                      </details>
                    </div>
                    <div className="submission-actions">
                      <button
                        className="button button--primary"
                        disabled={reviewingSubmission !== null}
                        onClick={() =>
                          void reviewSubmission(
                            submission.submission_id,
                            "approved",
                          )
                        }
                        type="button"
                      >
                        {reviewingSubmission === submission.submission_id
                          ? "Reviewing..."
                          : "Approve"}
                      </button>
                      <button
                        className="button button--quiet"
                        disabled={reviewingSubmission !== null}
                        onClick={() =>
                          void reviewSubmission(
                            submission.submission_id,
                            "rejected",
                          )
                        }
                        type="button"
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <label className="search">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search events"
            onChange={(changeEvent) => setSearch(changeEvent.target.value)}
            placeholder="Search events, organizers, or locations"
            type="search"
            value={search}
          />
        </label>

        {error && (
          <div className="error" role="alert">
            <span>{error}</span>
            <button onClick={() => void loadEvents()} type="button">Retry</button>
          </div>
        )}

        {isLoading ? (
          <p className="message">Loading events…</p>
        ) : filteredEvents.length === 0 ? (
          <div className="empty">
            <span aria-hidden="true" className="empty-icon">✳</span>
            <h2>{events.length === 0 ? "No events yet" : "No matching events"}</h2>
            <p>
              {events.length === 0
                ? user?.role === "admin"
                  ? "Create your first event to get started."
                  : "Check back soon for upcoming events."
                : "Try a different search."}
            </p>
            {events.length === 0 && user?.role === "admin" && (
              <button
                className="button button--primary"
                onClick={() => setIsCreating(true)}
                type="button"
              >
                + Create an event
              </button>
            )}
          </div>
        ) : (
          <div className="event-list">
            {filteredEvents.map((event) => (
              <article className="event-card" key={event.event_id}>
                <div className="date-block">
                  <span>
                    {event.event_date
                      ? new Intl.DateTimeFormat("en", {
                          month: "short",
                          timeZone: "UTC",
                        })
                          .format(new Date(event.event_date))
                          .toUpperCase()
                      : "TBD"}
                  </span>
                  <strong>
                    {event.event_date
                      ? new Intl.DateTimeFormat("en", {
                          day: "numeric",
                          timeZone: "UTC",
                        }).format(new Date(event.event_date))
                      : "—"}
                  </strong>
                </div>
                <div className="event-info">
                  <div className="event-heading">
                    <h2>
                      <button
                        className="event-title-button"
                        onClick={() => setViewingEvent(event)}
                        type="button"
                      >
                        {event.title}
                      </button>
                    </h2>
                  </div>
                  <div className="details">
                    <span>{formatEventDate(event.event_date)}</span>
                  </div>
                  {event.registration_form && (
                    <a
                      className="registration"
                      href={event.registration_form}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Registration form ↗
                    </a>
                  )}
                  <button
                    className="view-details-button"
                    onClick={() => setViewingEvent(event)}
                    type="button"
                  >
                    View all details
                  </button>
                </div>
                {user?.role === "admin" && (
                  <div className="event-actions">
                    <button
                      aria-label={`Edit ${event.title}`}
                      onClick={() => setEditingEvent(event)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      aria-label={`Delete ${event.title}`}
                      className="delete"
                      onClick={() => void deleteEvent(event)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {(isCreating || isSubmittingRequest || editingEvent) && (
        <EventFormDialog
          event={editingEvent}
          key={editingEvent?.event_id ?? "new-event"}
          onClose={() => {
            setIsCreating(false);
            setIsSubmittingRequest(false);
            setEditingEvent(null);
          }}
          onSave={isSubmittingRequest ? submitEventRequest : saveEvent}
          submission={isSubmittingRequest}
        />
      )}
      {viewingEvent && (
        <EventDetailsDialog
          event={viewingEvent}
          onClose={() => setViewingEvent(null)}
        />
      )}
      {isLoginOpen && (
        <LoginDialog
          onClose={() => setIsLoginOpen(false)}
          onLogin={(signedInUser) => {
            setUser(signedInUser);
            setIsLoginOpen(false);
            void loadEvents();
            if (signedInUser.role === "admin") {
              void requestSubmissions()
                .then(setSubmissions)
                .catch((loadError: unknown) =>
                  setError(
                    loadError instanceof Error
                      ? loadError.message
                      : "Could not load event submissions.",
                  ),
                );
            } else {
              setSubmissions([]);
            }
          }}
        />
      )}
    </main>
  );
}
