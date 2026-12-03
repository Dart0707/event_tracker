export type Database = {
  public: {
    Tables: {
      events: {
        Row: {
          event_id: number;
          title: string;
          description: string;
          author: string;
          location: string;
          event_date: string | null;
          registration_form: string | null;
        };
        Insert: {
          event_id?: number;
          title: string;
          description: string;
          author: string;
          location: string;
          event_date?: string | null;
          registration_form?: string | null;
        };
        Update: {
          event_id?: number;
          title?: string;
          description?: string;
          author?: string;
          location?: string;
          event_date?: string | null;
          registration_form?: string | null;
        };
        Relationships: [];
      };
      event_submissions: {
        Row: {
          submission_id: number;
          title: string;
          description: string;
          author: string;
          location: string;
          event_date: string;
          registration_form: string | null;
          submitted_by: string;
          status: "pending" | "approved" | "rejected";
          created_at: string;
          reviewed_at: string | null;
          event_id: number | null;
        };
        Insert: {
          submission_id?: number;
          title: string;
          description: string;
          author: string;
          location: string;
          event_date: string;
          registration_form?: string | null;
          submitted_by: string;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          reviewed_at?: string | null;
          event_id?: number | null;
        };
        Update: {
          submission_id?: number;
          title?: string;
          description?: string;
          author?: string;
          location?: string;
          event_date?: string;
          registration_form?: string | null;
          submitted_by?: string;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          reviewed_at?: string | null;
          event_id?: number | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      approve_event_submission: {
        Args: { submission_id_input: number };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
