import type { EventAudienceScope } from "./events";
import type { UstFlair } from "./profiles";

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
          flairs: UstFlair[];
          audience_scope: EventAudienceScope;
          department: string | null;
        };
        Insert: {
          event_id?: number;
          title: string;
          description: string;
          author: string;
          location: string;
          event_date?: string | null;
          registration_form?: string | null;
          flairs?: UstFlair[];
          audience_scope?: EventAudienceScope;
          department?: string | null;
        };
        Update: {
          event_id?: number;
          title?: string;
          description?: string;
          author?: string;
          location?: string;
          event_date?: string | null;
          registration_form?: string | null;
          flairs?: UstFlair[];
          audience_scope?: EventAudienceScope;
          department?: string | null;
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
          flairs: UstFlair[];
          audience_scope: EventAudienceScope;
          department: string | null;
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
          flairs?: UstFlair[];
          audience_scope?: EventAudienceScope;
          department?: string | null;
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
          flairs?: UstFlair[];
          audience_scope?: EventAudienceScope;
          department?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          username: string;
          display_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          flairs: UstFlair[];
          updated_at: string | null;
        };
        Insert: {
          username: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          flairs?: UstFlair[];
          updated_at?: string | null;
        };
        Update: {
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          flairs?: UstFlair[];
          updated_at?: string | null;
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