/**
 * Strict TypeScript database types for ReUseHub Supabase schema.
 * Matches supabase/migrations/202612190001_initial_schema.sql.
 *
 * Regenerate from a live linked project anytime with:
 *   pnpm run db:types
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ItemStatus = 'available' | 'reserved' | 'handed_over' | 'archived';
export type RequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled' | 'completed';
export type ItemCondition = 'like_new' | 'good' | 'fair';
export type UserRole = 'member' | 'admin';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type AuditTargetType = 'item' | 'user' | 'report';
export type WantedStatus = 'open' | 'fulfilled' | 'closed';
export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn';

export interface Database {
  public: {
    Tables: {
      departments: {
        Row: {
          id: number;
          name: string;
        };
        Insert: {
          id?: number;
          name: string;
        };
        Update: {
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: number;
          name: string;
          estimated_value: number;
        };
        Insert: {
          id?: number;
          name: string;
          estimated_value?: number;
        };
        Update: {
          id?: number;
          name?: string;
          estimated_value?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          department_id: number | null;
          role: UserRole;
          avatar_path: string | null;
          is_suspended: boolean;
          suspended_at: string | null;
          suspended_reason: string | null;
          flagged_for_review: boolean;
          flag_reason: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          department_id?: number | null;
          role?: UserRole;
          avatar_path?: string | null;
          is_suspended?: boolean;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          flagged_for_review?: boolean;
          flag_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          department_id?: number | null;
          role?: UserRole;
          avatar_path?: string | null;
          is_suspended?: boolean;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          flagged_for_review?: boolean;
          flag_reason?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_department_id_fkey';
            columns: ['department_id'];
            isOneToOne: false;
            referencedRelation: 'departments';
            referencedColumns: ['id'];
          },
        ];
      };
      items: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string | null;
          category_id: number | null;
          department_id: number | null;
          condition: ItemCondition;
          pickup_spot: string;
          status: ItemStatus;
          created_at: string;
          search_vector?: string | null;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string | null;
          category_id?: number | null;
          department_id?: number | null;
          condition: ItemCondition;
          pickup_spot: string;
          status?: ItemStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string | null;
          category_id?: number | null;
          department_id?: number | null;
          condition?: ItemCondition;
          pickup_spot?: string;
          status?: ItemStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'items_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'items_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'items_department_id_fkey';
            columns: ['department_id'];
            isOneToOne: false;
            referencedRelation: 'departments';
            referencedColumns: ['id'];
          },
        ];
      };
      item_images: {
        Row: {
          id: string;
          item_id: string;
          path: string;
          position: number;
        };
        Insert: {
          id?: string;
          item_id: string;
          path: string;
          position?: number;
        };
        Update: {
          id?: string;
          item_id?: string;
          path?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'item_images_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
        ];
      };
      requests: {
        Row: {
          id: string;
          item_id: string;
          requester_id: string;
          message: string | null;
          status: RequestStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          item_id: string;
          requester_id: string;
          message?: string | null;
          status?: RequestStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          item_id?: string;
          requester_id?: string;
          message?: string | null;
          status?: RequestStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'requests_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'requests_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      handovers: {
        Row: {
          id: string;
          request_id: string;
          item_id: string;
          owner_confirmed_at: string | null;
          requester_confirmed_at: string | null;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          request_id: string;
          item_id: string;
          owner_confirmed_at?: string | null;
          requester_confirmed_at?: string | null;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          request_id?: string;
          item_id?: string;
          owner_confirmed_at?: string | null;
          requester_confirmed_at?: string | null;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'handovers_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: true;
            referencedRelation: 'requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'handovers_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_items: {
        Row: {
          user_id: string;
          item_id: string;
        };
        Insert: {
          user_id: string;
          item_id: string;
        };
        Update: {
          user_id?: string;
          item_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_items_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_items_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      reports: {
        Row: {
          id: string;
          item_id: string | null;
          target_user_id: string | null;
          reporter_id: string;
          reason: string;
          status: ReportStatus;
          resolution_note: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          item_id?: string | null;
          target_user_id?: string | null;
          reporter_id: string;
          reason: string;
          status?: ReportStatus;
          resolution_note?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          item_id?: string | null;
          target_user_id?: string | null;
          reporter_id?: string;
          reason?: string;
          status?: ReportStatus;
          resolution_note?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          target_type: AuditTargetType;
          target_id: string;
          summary: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          target_type: AuditTargetType;
          target_id: string;
          summary: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          action?: string;
          target_type?: AuditTargetType;
          target_id?: string;
          summary?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      wanted_posts: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          description: string | null;
          category_id: number | null;
          needed_by: string | null;
          status: WantedStatus;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          title: string;
          description?: string | null;
          category_id?: number | null;
          needed_by?: string | null;
          status?: WantedStatus;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          title?: string;
          description?: string | null;
          category_id?: number | null;
          needed_by?: string | null;
          status?: WantedStatus;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wanted_posts_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wanted_posts_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      wanted_offers: {
        Row: {
          id: string;
          wanted_id: string;
          responder_id: string;
          item_id: string | null;
          message: string | null;
          status: OfferStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          wanted_id: string;
          responder_id: string;
          item_id?: string | null;
          message?: string | null;
          status?: OfferStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          wanted_id?: string;
          responder_id?: string;
          item_id?: string | null;
          message?: string | null;
          status?: OfferStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wanted_offers_wanted_id_fkey';
            columns: ['wanted_id'];
            isOneToOne: false;
            referencedRelation: 'wanted_posts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wanted_offers_responder_id_fkey';
            columns: ['responder_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wanted_offers_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
        ];
      };
      pickup_spots: {
        Row: {
          id: number;
          name: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      user_blocks: {
        Row: {
          blocker_id: string;
          blocked_id: string;
          created_at: string;
        };
        Insert: {
          blocker_id: string;
          blocked_id: string;
          created_at?: string;
        };
        Update: {
          blocker_id?: string;
          blocked_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      handover_feedback: {
        Row: {
          id: string;
          handover_id: string;
          author_id: string;
          target_user_id: string;
          rating: 'yes' | 'mostly' | 'no';
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          handover_id: string;
          author_id: string;
          target_user_id: string;
          rating: 'yes' | 'mostly' | 'no';
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          handover_id?: string;
          author_id?: string;
          target_user_id?: string;
          rating?: 'yes' | 'mostly' | 'no';
          comment?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      rate_limit_events: {
        Row: {
          id: number;
          user_id: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          action?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: number;
          event_type: 'signup' | 'item_listed' | 'request_made' | 'handover_completed';
          created_at: string;
        };
        Insert: {
          id?: number;
          event_type: 'signup' | 'item_listed' | 'request_made' | 'handover_completed';
          created_at?: string;
        };
        Update: {
          id?: number;
          event_type?: 'signup' | 'item_listed' | 'request_made' | 'handover_completed';
          created_at?: string;
        };
        Relationships: [];
      };
      feedback: {
        Row: {
          id: string;
          message: string;
          contact_email: string | null;
          page_path: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          message: string;
          contact_email?: string | null;
          page_path?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          message?: string;
          contact_email?: string | null;
          page_path?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      site_notices: {
        Row: {
          id: number;
          message: string | null;
          tone: 'butter' | 'persimmon' | 'pine';
          is_active: boolean;
          updated_at: string;
        };
        Insert: {
          id: number;
          message?: string | null;
          tone?: 'butter' | 'persimmon' | 'pine';
          is_active?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: number;
          message?: string | null;
          tone?: 'butter' | 'persimmon' | 'pine';
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_privileged_context: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_trusted_sync: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      search_browse_items: {
        Args: {
          p_query: string;
          p_category_id?: number | null;
          p_department_id?: number | null;
          p_condition?: string | null;
          p_sort?: string;
          p_page?: number;
          p_page_size?: number;
        };
        Returns: {
          id: string;
          title: string;
          description: string | null;
          condition: ItemCondition;
          pickup_spot: string;
          status: ItemStatus;
          created_at: string;
          category_name: string;
          department_name: string;
          cover_path: string | null;
          total_count: number;
        }[];
      };
      approve_request: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      decline_request: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      cancel_request: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      confirm_handover: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      get_user_dashboard_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_campus_impact_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_archive_item: {
        Args: { p_item_id: string; p_reason?: string | null };
        Returns: Json;
      };
      admin_remove_item: {
        Args: { p_item_id: string; p_reason?: string | null };
        Returns: Json;
      };
      admin_set_user_suspended: {
        Args: { p_user_id: string; p_suspend: boolean; p_reason?: string | null };
        Returns: Json;
      };
      admin_resolve_report: {
        Args: {
          p_report_id: string;
          p_resolution: 'resolved' | 'dismissed';
          p_note?: string | null;
          p_archive_item?: boolean;
        };
        Returns: Json;
      };
      get_admin_platform_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      accept_wanted_offer: {
        Args: { p_offer_id: string };
        Returns: Json;
      };
      get_owner_feedback_summary: {
        Args: { p_owner_id: string };
        Returns: Json;
      };
      check_db_rate_limit: {
        Args: { p_action: string; p_limit: number; p_window_seconds?: number };
        Returns: boolean;
      };
      get_honest_impact_metrics: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_export_handovers_csv: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          completed_date: string;
          category_name: string;
          department_name: string;
          estimated_value_inr: number;
        }>;
      };
      get_weekly_event_totals: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          week_start: string;
          signups: number;
          items_listed: number;
          requests_made: number;
          handovers_completed: number;
        }>;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
    };
    Enums: {
      item_status: ItemStatus;
      request_status: RequestStatus;
      wanted_status: WantedStatus;
      offer_status: OfferStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
