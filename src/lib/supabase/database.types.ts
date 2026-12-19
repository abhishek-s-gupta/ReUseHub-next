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
      profiles: {
        Row: {
          id: string;
          full_name: string;
          department_id: number | null;
          role: UserRole;
          avatar_path: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          department_id?: number | null;
          role?: UserRole;
          avatar_path?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          department_id?: number | null;
          role?: UserRole;
          avatar_path?: string | null;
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
    };
    Enums: {
      item_status: ItemStatus;
      request_status: RequestStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
