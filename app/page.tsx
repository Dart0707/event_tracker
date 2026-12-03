"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EventDetailsDialog } from "@/app/components/event-details-dialog";
import { EventFormDialog } from "@/app/components/event-form-dialog";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  ExternalLinkIcon,
  GridIcon,
  InboxIcon,
  ListIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UserIcon,
} from "@/app/components/icons";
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

type EventFilter = "all" | "upcoming" | "past" | "open";
type ViewMode = "list" | "grid";
type EventTiming = "today" | "upcoming" | "past" | "tbd";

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

function getDateParts(value: string | null) {
  if (!value) return { month: "TBD", day: "—" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { month: "TBD", day: "—" };

  return {
    month: new Intl.DateTimeFormat("en", { month: "short" })
      .format(date)
      .toUpperCase(),
    day: new Intl.DateTimeFormat("en", { day: "numeric" }).format(date),
  };
}

function getEventTiming(value: string | null, now: Date | null): EventTiming {
  if (!value) return "tbd";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "tbd";
  if (!now) return "upcoming";

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) return "today";
  return date.getTime() >= now.getTime() ? "upcoming" : "past";
}

function getCountdownLabel(value: string | null, now: Date | null): string | null {
  if (!value || !now) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfEvent = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.round(
    (startOfEvent.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) return "Happening today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1) return `In ${diffDays} days`;
  return null;
}

const TIMING_LABELS: Record<EventTiming, string> = {
  today: "Today",
  upcoming: "Upcoming",
  past: "Past",
  tbd: "TBD",
};

export default function Home() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [submissions, setSubmissions] = useState<EventSubmission[]>([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<EventFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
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
  const [now, setNow] = useState<Date | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadEvents = useCallback(async () => {
    try {
      setNow(new Date());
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
        setNow(new Date());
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

  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (
        keyEvent.key === "/" &&
        !isCreating &&
        !isSubmittingRequest &&
        !editingEvent &&
        !viewingEvent &&
        !isLoginOpen
      ) {
        const target = keyEvent.target as HTMLElement | null;
        const isTyping =
          target?.tagName === "INPUT" ||
          target?.tagName === "TEXTAREA" ||
          target?.isContentEditable;
        if (!isTyping) {
          keyEvent.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCreating, isSubmittingRequest, editingEvent, viewingEvent, isLoginOpen]);

  const stats = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    let openRegistration = 0;

    for (const event of events) {
      const timing = getEventTiming(event.event_date, now);
      if (timing === "today" || timing === "upcoming" || timing === "tbd") {
        upcoming += 1;
      } else {
        past += 1;
      }
      if (event.registration_form) {
        openRegistration += 1;
      }
    }

    return {
      total: events.length,
      upcoming,
      past,
      openRegistration,
    };
  }, [events, now]);

  const nextUpcomingEvent = useMemo(() => {
    if (!now) return null;
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();

    return (
      events.find((event) => {
        if (!event.event_date) return false;
        const timestamp = new Date(event.event_date).getTime();
        return !Number.isNaN(timestamp) && timestamp >= startOfToday;
      }) ?? null
    );
  }, [events, now]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events.filter((event) => {
      if (activeFilter !== "all") {
        const timing = getEventTiming(event.event_date, now);
        if (
          activeFilter === "upcoming" &&
          timing !== "today" &&
          timing !== "upcoming" &&
          timing !== "tbd"
        ) {
          return false;
        }
        if (activeFilter === "past" && timing !== "past") {
          return false;
        }
        if (activeFilter === "open" && !event.registration_form) {
          return false;
        }
      }

      if (!query) return true;

      return [event.title, event.description, event.author, event.location]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [events, search, activeFilter, now]);

  const isFiltered = search.trim().length > 0 || activeFilter !== "all";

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
    setNotice(
      eventId === null
        ? "Event published to the community feed."
        : "Event changes saved.",
    );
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
      if (status === "approved") {
        setNotice("Event request approved and published.");
        await loadEvents();
      } else {
        setNotice("Event request rejected.");
      }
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
      setNotice("Signed out.");
      setNotice("");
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
      setNotice(`Deleted "${event.title}".`);
      await loadEvents();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "Could not delete event.",
      );
    }
  }

  return (
    <div className="page">
      <header className="header">
        <Link aria-label="Events home" className="wordmark" href="/">
          <span className="brand-name">Events Tracker</span>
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
              <PlusIcon width={15} height={15} />
              Submit an event
            </button>
          )}
          {user?.role === "admin" && (
            <button
              className="button button--primary"
              onClick={() => setIsCreating(true)}
              type="button"
            >
              <PlusIcon width={15} height={15} />
              New event
            </button>
          )}
        </div>
      </header>

      <main className="content">
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <h1>Discover upcoming events</h1>
              <p className="subtitle">
                {user?.role === "admin"
                  ? "Curate the community event calendar, publish announcements, and review incoming submissions."
                  : user?.role === "user"
                    ? "Explore upcoming gatherings or submit an event for community approval."
                    : "Stay in the loop with talks, workshops, and community gatherings."}
              </p>
            </div>
            <div className="hero-stats" aria-label="Event summary">
              <div className="stat-pill">
                <strong>{stats.total}</strong>
                <span>Total events</span>
              </div>
              <div className="stat-pill stat-pill--accent">
                <strong>{stats.upcoming}</strong>
                <span>Upcoming</span>
              </div>
              <div className="stat-pill">
                <strong>{stats.openRegistration}</strong>
                <span>Open reg</span>
              </div>
            </div>
          </div>
        </section>

        {notice && (
          <div className="notice" role="status">
            <span className="notice-content">
              <CheckIcon width={16} height={16} />
              <span>{notice}</span>
            </span>
            <button
              aria-label="Dismiss notice"
              className="notice-dismiss"
              onClick={() => setNotice("")}
              type="button"
            >
              <CloseIcon width={14} height={14} />
            </button>
          </div>
        )}

        {user?.role === "admin" && (
          <section
            aria-labelledby="submission-review-title"
            className="submission-review"
          >
            <div className="submission-review-heading">
              <div className="submission-review-title-group">
                <InboxIcon width={17} height={17} />
                <h2 id="submission-review-title">Pending event requests</h2>
                <span className="submission-count-badge">
                  {submissions.length}
                </span>
              </div>
            </div>
            {submissions.length === 0 ? (
              <p className="submission-empty">
                All caught up — no pending event requests to review.
              </p>
            ) : (
              <div className="submission-list">
                {submissions.map((submission) => (
                  <article
                    className="submission-card"
                    key={submission.submission_id}
                  >
                    <div className="submission-details">
                      <h3>{submission.title}</h3>
                      <div className="submission-meta">
                        <span className="submission-meta-item">
                          <UserIcon width={13} height={13} />
                          Submitted by {submission.submitted_by}
                        </span>
                        <span className="submission-meta-item">
                          <ClockIcon width={13} height={13} />
                          {formatEventDate(submission.event_date)}
                        </span>
                        <span className="submission-meta-item">
                          <MapPinIcon width={13} height={13} />
                          {submission.location}
                        </span>
                      </div>
                      <details className="submission-expander">
                        <summary>View full request</summary>
                        <dl className="submission-data">
                          <dt>Organizer</dt>
                          <dd>{submission.author}</dd>
                          <dt>Date &amp; time</dt>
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
                        className="button button--primary button--sm"
                        disabled={reviewingSubmission !== null}
                        onClick={() =>
                          void reviewSubmission(
                            submission.submission_id,
                            "approved",
                          )
                        }
                        type="button"
                      >
                        <CheckIcon width={14} height={14} />
                        {reviewingSubmission === submission.submission_id
                          ? "Reviewing..."
                          : "Approve"}
                      </button>
                      <button
                        className="button button--quiet button--sm"
                        disabled={reviewingSubmission !== null}
                        onClick={() =>
                          void reviewSubmission(
                            submission.submission_id,
                            "rejected",
                          )
                        }
                        type="button"
                      >
                        <CloseIcon width={14} height={14} />
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {!isLoading && !isFiltered && nextUpcomingEvent && (
          <section aria-label="Featured upcoming event" className="spotlight">
            <div>
              <div className="spotlight-badges">
                <span className="spotlight-tag">
                  Up next
                </span>
                {getCountdownLabel(nextUpcomingEvent.event_date, now) && (
                  <span className="countdown-pill">
                    {getCountdownLabel(nextUpcomingEvent.event_date, now)}
                  </span>
                )}
              </div>
              <h2 className="spotlight-title">
                <button
                  onClick={() => setViewingEvent(nextUpcomingEvent)}
                  type="button"
                >
                  {nextUpcomingEvent.title}
                </button>
              </h2>
              <p className="spotlight-desc">{nextUpcomingEvent.description}</p>
              <div className="details">
                <span className="detail-item">
                  <ClockIcon width={14} height={14} />
                  <span>{formatEventDate(nextUpcomingEvent.event_date)}</span>
                </span>
                <span className="detail-item">
                  <MapPinIcon width={14} height={14} />
                  <span>{nextUpcomingEvent.location}</span>
                </span>
                <span className="detail-item">
                  <UserIcon width={14} height={14} />
                  <span>{nextUpcomingEvent.author}</span>
                </span>
              </div>
            </div>
            <div className="spotlight-actions">
              <button
                className="button button--quiet"
                onClick={() => setViewingEvent(nextUpcomingEvent)}
                type="button"
              >
                View details
                <ArrowRightIcon width={14} height={14} />
              </button>
              {nextUpcomingEvent.registration_form && (
                <a
                  className="button button--primary"
                  href={nextUpcomingEvent.registration_form}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Register
                  <ExternalLinkIcon width={14} height={14} />
                </a>
              )}
            </div>
          </section>
        )}

        <div className="toolbar">
          <div className="toolbar-top">
            <label className="search">
              <SearchIcon width={17} height={17} />
              <input
                ref={searchInputRef}
                aria-label="Search events"
                onChange={(changeEvent) => setSearch(changeEvent.target.value)}
                onKeyDown={(keyEvent) => {
                  if (keyEvent.key === "Escape" && search) {
                    setSearch("");
                  }
                }}
                placeholder="Search events, organizers, descriptions, or locations..."
                type="search"
                value={search}
              />
              {search ? (
                <button
                  aria-label="Clear search"
                  className="search-clear"
                  onClick={() => setSearch("")}
                  type="button"
                >
                  <CloseIcon width={13} height={13} />
                </button>
              ) : (
                <kbd aria-hidden="true" className="search-kbd">
                  /
                </kbd>
              )}
            </label>

            <div className="view-toggle" role="group" aria-label="Layout view">
              <button
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                type="button"
              >
                <ListIcon width={15} height={15} />
                List
              </button>
              <button
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                type="button"
              >
                <GridIcon width={15} height={15} />
                Grid
              </button>
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-tabs" role="tablist" aria-label="Filter events">
              {(
                [
                  { id: "all", label: "All events", count: stats.total },
                  { id: "upcoming", label: "Upcoming", count: stats.upcoming },
                  { id: "past", label: "Past", count: stats.past },
                  {
                    id: "open",
                    label: "Open registration",
                    count: stats.openRegistration,
                  },
                ] as const
              ).map((tab) => (
                <button
                  aria-selected={activeFilter === tab.id}
                  className={`filter-tab ${activeFilter === tab.id ? "filter-tab--active" : ""
                    }`}
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  role="tab"
                  type="button"
                >
                  <span>{tab.label}</span>
                  <span className="filter-tab-count">{tab.count}</span>
                </button>
              ))}
            </div>
            {!isLoading && (
              <span className="results-summary">
                Showing {filteredEvents.length} of {events.length}{" "}
                {events.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="error" role="alert">
            <span>{error}</span>
            <button
              className="button button--quiet button--sm"
              onClick={() => void loadEvents()}
              type="button"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div aria-busy="true" aria-label="Loading events" className="skeleton-list">
            {[0, 1, 2].map((item) => (
              <div className="skeleton-card" key={item}>
                <div className="skeleton-box" style={{ height: 66, width: 62 }} />
                <div style={{ display: "grid", gap: 10 }}>
                  <div className="skeleton-box" style={{ height: 18, width: "52%" }} />
                  <div className="skeleton-box" style={{ height: 14, width: "86%" }} />
                  <div className="skeleton-box" style={{ height: 12, width: "38%" }} />
                </div>
              </div>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="empty">
            <h2>
              {events.length === 0 ? "No events yet" : "No matching events"}
            </h2>
            <p>
              {events.length === 0
                ? user?.role === "admin"
                  ? "Create your first event to launch the community calendar."
                  : "Check back soon for upcoming community events."
                : "No events match your current search or filter criteria."}
            </p>
            {events.length === 0 && user?.role === "admin" ? (
              <button
                className="button button--primary"
                onClick={() => setIsCreating(true)}
                type="button"
              >
                <PlusIcon width={15} height={15} />
                Create an event
              </button>
            ) : isFiltered ? (
              <button
                className="button button--quiet"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("all");
                }}
                type="button"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        ) : (
          <div
            className={`event-list ${viewMode === "grid" ? "event-list--grid" : ""
              }`}
          >
            {filteredEvents.map((event) => {
              const dateParts = getDateParts(event.event_date);
              const timing = getEventTiming(event.event_date, now);

              return (
                <article className="event-card" key={event.event_id}>
                  <div className="event-card-top">
                    <div
                      className={`date-block ${timing === "past" ? "date-block--past" : ""
                        }`}
                    >
                      <span>{dateParts.month}</span>
                      <strong>{dateParts.day}</strong>
                    </div>
                    {viewMode === "grid" && (
                      <span className={`status-badge status-badge--${timing}`}>
                        {TIMING_LABELS[timing]}
                      </span>
                    )}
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
                      {viewMode === "list" && (
                        <span className={`status-badge status-badge--${timing}`}>
                          {TIMING_LABELS[timing]}
                        </span>
                      )}
                    </div>

                    {event.description && (
                      <p className="description">{event.description}</p>
                    )}

                    <div className="details">
                      <span className="detail-item">
                        <ClockIcon width={13} height={13} />
                        <span>{formatEventDate(event.event_date)}</span>
                      </span>
                      <span className="detail-item">
                        <MapPinIcon width={13} height={13} />
                        <span>{event.location}</span>
                      </span>
                      <span className="detail-item">
                        <UserIcon width={13} height={13} />
                        <span>{event.author}</span>
                      </span>
                    </div>

                    <div className="card-footer">
                      {event.registration_form && (
                        <a
                          className="registration-pill"
                          href={event.registration_form}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Register
                          <ExternalLinkIcon width={12} height={12} />
                        </a>
                      )}
                      <button
                        className="view-details-button"
                        onClick={() => setViewingEvent(event)}
                        type="button"
                      >
                        View details
                        <ArrowRightIcon width={13} height={13} />
                      </button>
                    </div>
                  </div>

                  {user?.role === "admin" && (
                    <div className="event-actions">
                      <button
                        aria-label={`Edit ${event.title}`}
                        className="button button--ghost button--sm"
                        onClick={() => setEditingEvent(event)}
                        type="button"
                      >
                        <EditIcon width={13} height={13} />
                        Edit
                      </button>
                      <button
                        aria-label={`Delete ${event.title}`}
                        className="button button--danger-ghost button--sm"
                        onClick={() => void deleteEvent(event)}
                        type="button"
                      >
                        <TrashIcon width={13} height={13} />
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
          </div>
        </div>
      </footer>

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
          onEdit={
            user?.role === "admin"
              ? () => {
                const target = viewingEvent;
                setViewingEvent(null);
                setEditingEvent(target);
              }
              : undefined
          }
        />
      )}
      {isLoginOpen && (
        <LoginDialog
          onClose={() => setIsLoginOpen(false)}
          onLogin={(signedInUser) => {
            setUser(signedInUser);
            setIsLoginOpen(false);
            setNotice("");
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
    </div>
  );
}
