export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      attendance: {
        Row: {
          attended: boolean
          member_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean
          member_id: string
          session_id: string
        }
        Update: {
          attended?: boolean
          member_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      charges: {
        Row: {
          amount: number
          charge_key: string
          created_at: string
          description: string
          due_date: string
          fee_type: Database["public"]["Enums"]["fee_type"]
          id: string
          member_id: string
          voided: boolean
        }
        ComputedFields: never
        Insert: {
          amount: number
          charge_key: string
          created_at?: string
          description?: string
          due_date: string
          fee_type: Database["public"]["Enums"]["fee_type"]
          id?: string
          member_id: string
          voided?: boolean
        }
        Update: {
          amount?: number
          charge_key?: string
          created_at?: string
          description?: string
          due_date?: string
          fee_type?: Database["public"]["Enums"]["fee_type"]
          id?: string
          member_id?: string
          voided?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "charges_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      club_settings: {
        Row: {
          auto_sessions: boolean
          big_ground: string
          club_name: string
          friday_match_fee: number
          home_ground: string
          id: number
          monthly_fee: number
          registration_fee: number
          session_end: string
          session_start: string
          tournament_fee: number
        }
        ComputedFields: never
        Insert: {
          auto_sessions?: boolean
          big_ground?: string
          club_name?: string
          friday_match_fee?: number
          home_ground?: string
          id?: number
          monthly_fee?: number
          registration_fee?: number
          session_end?: string
          session_start?: string
          tournament_fee?: number
        }
        Update: {
          auto_sessions?: boolean
          big_ground?: string
          club_name?: string
          friday_match_fee?: number
          home_ground?: string
          id?: number
          monthly_fee?: number
          registration_fee?: number
          session_end?: string
          session_start?: string
          tournament_fee?: number
        }
        Relationships: []
      }
      contributions: {
        Row: {
          contribution_date: string
          id: string
          item: string
          member_id: string
          notes: string
          quantity: number
          value: number
        }
        ComputedFields: never
        Insert: {
          contribution_date?: string
          id?: string
          item: string
          member_id: string
          notes?: string
          quantity: number
          value?: number
        }
        Update: {
          contribution_date?: string
          id?: string
          item?: string
          member_id?: string
          notes?: string
          quantity?: number
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "contributions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures: {
        Row: {
          created_at: string
          ground: string
          id: string
          kickoff: string
          kind: string
          match_date: string
          no_show_penalty: number
          opponent: string
          player_fee: number
          squad_cap: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ground?: string
          id?: string
          kickoff?: string
          kind?: string
          match_date: string
          no_show_penalty?: number
          opponent: string
          player_fee?: number
          squad_cap?: number
          status?: string
        }
        Update: {
          created_at?: string
          ground?: string
          id?: string
          kickoff?: string
          kind?: string
          match_date?: string
          no_show_penalty?: number
          opponent?: string
          player_fee?: number
          squad_cap?: number
          status?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          added_at: string
          id: string
          photo: string
          thumbnail: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          photo: string
          thumbnail: string
        }
        Update: {
          added_at?: string
          id?: string
          photo?: string
          thumbnail?: string
        }
        Relationships: []
      }
      match_players: {
        Row: {
          available: boolean
          confirmed: boolean
          fixture_id: string
          member_id: string
          no_show: boolean
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          confirmed?: boolean
          fixture_id: string
          member_id: string
          no_show?: boolean
        }
        Update: {
          available?: boolean
          confirmed?: boolean
          fixture_id?: string
          member_id?: string
          no_show?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "match_players_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_notes: {
        Row: {
          member_id: string
          notes: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          notes?: string
        }
        Update: {
          member_id?: string
          notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_notes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_photos: {
        Row: {
          member_id: string
          photo: string
        }
        ComputedFields: never
        Insert: {
          member_id: string
          photo: string
        }
        Update: {
          member_id?: string
          photo?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_photos_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          blood_group: string
          created_at: string
          date_of_birth: string | null
          emergency_contact_phone: string
          emergency_contact_relation: string
          full_name: string
          id: string
          joined_at: string
          local_address: string
          native_place: string
          phone: string
          position: string
          profession: string
          registration_paid: boolean
          status: Database["public"]["Enums"]["member_status"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          blood_group?: string
          created_at?: string
          date_of_birth?: string | null
          emergency_contact_phone?: string
          emergency_contact_relation?: string
          full_name: string
          id?: string
          joined_at?: string
          local_address?: string
          native_place?: string
          phone?: string
          position?: string
          profession?: string
          registration_paid?: boolean
          status?: Database["public"]["Enums"]["member_status"]
          user_id?: string | null
        }
        Update: {
          blood_group?: string
          created_at?: string
          date_of_birth?: string | null
          emergency_contact_phone?: string
          emergency_contact_relation?: string
          full_name?: string
          id?: string
          joined_at?: string
          local_address?: string
          native_place?: string
          phone?: string
          position?: string
          profession?: string
          registration_paid?: boolean
          status?: Database["public"]["Enums"]["member_status"]
          user_id?: string | null
        }
        Relationships: []
      }
      payment_allocations: {
        Row: {
          amount: number
          charge_id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          charge_id: string
          payment_id: string
        }
        Update: {
          amount?: number
          charge_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_charge_id_fkey"
            columns: ["charge_id"]
            isOneToOne: false
            referencedRelation: "charge_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_charge_id_fkey"
            columns: ["charge_id"]
            isOneToOne: false
            referencedRelation: "charges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          fee_type: Database["public"]["Enums"]["fee_type"]
          id: string
          member_id: string
          method: string
          payment_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          fee_type: Database["public"]["Enums"]["fee_type"]
          id?: string
          member_id: string
          method?: string
          payment_date?: string
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          fee_type?: Database["public"]["Enums"]["fee_type"]
          id?: string
          member_id?: string
          method?: string
          payment_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      session_overrides: {
        Row: {
          disabled: boolean
          session_date: string
        }
        ComputedFields: never
        Insert: {
          disabled?: boolean
          session_date: string
        }
        Update: {
          disabled?: boolean
          session_date?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          ends_at: string
          ground: string
          id: string
          session_date: string
          source: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          ends_at?: string
          ground?: string
          id?: string
          session_date: string
          source?: string
          starts_at?: string
          status?: string
        }
        Update: {
          ends_at?: string
          ground?: string
          id?: string
          session_date?: string
          source?: string
          starts_at?: string
          status?: string
        }
        Relationships: []
      }
      thulli_contributions: {
        Row: {
          amount: number
          contribution_date: string
          created_at: string
          id: string
          member_id: string
          method: string
          notes: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          contribution_date?: string
          created_at?: string
          id?: string
          member_id: string
          method?: string
          notes?: string
          status?: string
        }
        Update: {
          amount?: number
          contribution_date?: string
          created_at?: string
          id?: string
          member_id?: string
          method?: string
          notes?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "thulli_contributions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      charge_balances: {
        Row: {
          amount: number | null
          charge_key: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          fee_type: Database["public"]["Enums"]["fee_type"] | null
          id: string | null
          member_id: string | null
          outstanding: number | null
          status: string | null
          voided: boolean | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          charge_key?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          fee_type?: Database["public"]["Enums"]["fee_type"] | null
          id?: string | null
          member_id?: string | null
          outstanding?: never
          status?: never
          voided?: boolean | null
        }
        Update: {
          amount?: number | null
          charge_key?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          fee_type?: Database["public"]["Enums"]["fee_type"] | null
          id?: string | null
          member_id?: string | null
          outstanding?: never
          status?: never
          voided?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "charges_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      charge_monthly_fee: {
        Args: { _member_id?: string; _month: string }
        Returns: number
      }
      club_finance_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          charged: number
          collected: number
          fee_type: Database["public"]["Enums"]["fee_type"]
          outstanding: number
        }[]
      }
      contribution_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          item: string
          quantity: number
          value: number
        }[]
      }
      generate_daily_session: { Args: { _date?: string }; Returns: undefined }
      generate_monthly_charges: { Args: { _month?: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      link_member_account: {
        Args: { _member_id: string; _registration_id: string }
        Returns: undefined
      }
      mark_payment_paid: { Args: { _payment_id: string }; Returns: undefined }
      my_member_id: { Args: Record<PropertyKey, never>; Returns: string }
      record_payment: {
        Args: {
          _amount: number
          _date: string
          _fee_type: Database["public"]["Enums"]["fee_type"]
          _member_id: string
          _method: string
          _status?: string
        }
        Returns: string
      }
      save_my_emergency_details: {
        Args: {
          _blood_group: string
          _contact_phone: string
          _contact_relation: string
        }
        Returns: undefined
      }
      save_session: {
        Args: {
          _confirmed?: boolean
          _date: string
          _disable_auto?: boolean
          _end: string
          _ground: string
          _start: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "member"
      fee_type:
        | "Membership Fee"
        | "Monthly Fee"
        | "Friday Match Fee"
        | "Tournament Fee"
      member_status: "pending" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "member"],
      fee_type: [
        "Membership Fee",
        "Monthly Fee",
        "Friday Match Fee",
        "Tournament Fee",
      ],
      member_status: ["pending", "approved", "rejected"],
    },
  },
} as const
