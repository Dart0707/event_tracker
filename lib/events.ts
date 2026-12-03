export type EventRecord = {
  event_id: number;
  title: string;
  description: string;
  author: string;
  location: string;
  event_date: string | null;
  registration_form: string | null;
};

export type EventDraft = Omit<
  EventRecord,
  "event_id" | "event_date"
> & {
  event_date: string;
};

export type EventSubmission = EventDraft & {
  submission_id: number;
  submitted_by: string;
  status: "pending";
  created_at: string;
};
