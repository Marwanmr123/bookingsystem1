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
      appointments: {
        Row: {
          appt_date: string
          appt_time: string
          booking_number: number
          branch_id: string
          created_at: string
          duration_min: number
          id: string
          patient_age: number
          patient_gender: Database["public"]["Enums"]["patient_gender"]
          patient_id: string
          patient_name: string
          patient_phone: string
          slot: unknown
          status: Database["public"]["Enums"]["appointment_status"]
        }
        ComputedFields: never
        Insert: {
          appt_date: string
          appt_time: string
          booking_number: number
          branch_id: string
          created_at?: string
          duration_min?: number
          id?: string
          patient_age: number
          patient_gender: Database["public"]["Enums"]["patient_gender"]
          patient_id: string
          patient_name: string
          patient_phone: string
          slot?: never
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          appt_date?: string
          appt_time?: string
          booking_number?: number
          branch_id?: string
          created_at?: string
          duration_min?: number
          id?: string
          patient_age?: number
          patient_gender?: Database["public"]["Enums"]["patient_gender"]
          patient_id?: string
          patient_name?: string
          patient_phone?: string
          slot?: never
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id: string
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string
          table_name?: string
        }
        Relationships: []
      }
      booking_counter: {
        Row: {
          id: boolean
          next_number: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          next_number?: number
        }
        Update: {
          id?: boolean
          next_number?: number
        }
        Relationships: []
      }
      branches: {
        Row: {
          address_ar: string
          address_en: string
          id: string
          image_url: string | null
          maps_url: string
          name_ar: string
          name_en: string
          phone: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          address_ar?: string
          address_en?: string
          id?: string
          image_url?: string | null
          maps_url?: string
          name_ar: string
          name_en: string
          phone?: string
          slug: string
          sort_order?: number
        }
        Update: {
          address_ar?: string
          address_en?: string
          id?: string
          image_url?: string | null
          maps_url?: string
          name_ar?: string
          name_en?: string
          phone?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      medical_reports: {
        Row: {
          appointment_id: string
          content: string
          created_at: string
          created_by: string | null
          created_by_name: string
          id: string
          image_path: string | null
          patient_id: string
          report_date: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          content: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string
          id?: string
          image_path?: string | null
          patient_id: string
          report_date?: string
        }
        Update: {
          appointment_id?: string
          content?: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string
          id?: string
          image_path?: string | null
          patient_id?: string
          report_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_reports_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_reports_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          age: number | null
          created_at: string
          gender: Database["public"]["Enums"]["patient_gender"] | null
          id: string
          name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          gender?: Database["public"]["Enums"]["patient_gender"] | null
          id?: string
          name: string
          phone: string
          updated_at?: string
        }
        Update: {
          age?: number | null
          created_at?: string
          gender?: Database["public"]["Enums"]["patient_gender"] | null
          id?: string
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_exceptions: {
        Row: {
          branch_id: string | null
          created_at: string
          end_time: string | null
          exception_date: string
          id: string
          kind: Database["public"]["Enums"]["schedule_exception_kind"]
          note: string
          slot_minutes: number
          start_time: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          end_time?: string | null
          exception_date: string
          id?: string
          kind: Database["public"]["Enums"]["schedule_exception_kind"]
          note?: string
          slot_minutes?: number
          start_time?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          end_time?: string | null
          exception_date?: string
          id?: string
          kind?: Database["public"]["Enums"]["schedule_exception_kind"]
          note?: string
          slot_minutes?: number
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schedule_exceptions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          icon: string
          id: string
          name_ar: string
          name_en: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          icon?: string
          id?: string
          name_ar: string
          name_en: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          icon?: string
          id?: string
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          bio_ar: string
          bio_en: string
          doctor_name_ar: string
          doctor_name_en: string
          facebook_url: string
          id: boolean
          instagram_url: string
          intro_ar: string
          intro_en: string
          phone: string
          profile_image_url: string | null
          qualifications_ar: string
          qualifications_en: string
          specialty_ar: string
          specialty_en: string
          updated_at: string
          whatsapp: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          bio_ar?: string
          bio_en?: string
          doctor_name_ar?: string
          doctor_name_en?: string
          facebook_url?: string
          id?: boolean
          instagram_url?: string
          intro_ar?: string
          intro_en?: string
          phone?: string
          profile_image_url?: string | null
          qualifications_ar?: string
          qualifications_en?: string
          specialty_ar?: string
          specialty_en?: string
          updated_at?: string
          whatsapp?: string
          years_experience?: number | null
        }
        Update: {
          bio_ar?: string
          bio_en?: string
          doctor_name_ar?: string
          doctor_name_en?: string
          facebook_url?: string
          id?: boolean
          instagram_url?: string
          intro_ar?: string
          intro_en?: string
          phone?: string
          profile_image_url?: string | null
          qualifications_ar?: string
          qualifications_en?: string
          specialty_ar?: string
          specialty_en?: string
          updated_at?: string
          whatsapp?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_schedule: {
        Row: {
          branch_id: string
          created_at: string
          end_time: string
          id: string
          slot_minutes: number
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          end_time: string
          id?: string
          slot_minutes?: number
          start_time: string
          weekday: number
        }
        Update: {
          branch_id?: string
          created_at?: string
          end_time?: string
          id?: string
          slot_minutes?: number
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_schedule_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      working_times: { Args: { p_date: string }; Returns: { branch_id: string; slot_time: string }[] }
      delete_patient: { Args: { p_id: string }; Returns: undefined }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      book_appointment: {
        Args: {
          p_age: number
          p_branch: string
          p_date: string
          p_gender: Database["public"]["Enums"]["patient_gender"]
          p_name: string
          p_phone: string
          p_time: string
        }
        Returns: Json
      }
      claim_admin_access: { Args: Record<PropertyKey, never>; Returns: boolean }
      get_available_dates: {
        Args: { p_branch: string; p_days?: number }
        Returns: {
          available_date: string
        }[]
      }
      get_available_slots: {
        Args: { p_branch: string; p_date: string }
        Returns: {
          duration_min: number
          slot_time: string
        }[]
      }
      is_clinic_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      normalize_phone: { Args: { p: string }; Returns: string }
      reschedule_appointment: {
        Args: { p_branch: string; p_date: string; p_id: string; p_time: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "staff"
      appointment_status: "pending" | "confirmed" | "cancelled" | "postponed"
      patient_gender: "male" | "female"
      schedule_exception_kind: "closed" | "blocked" | "extra"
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
      app_role: ["admin", "staff"],
      appointment_status: ["pending", "confirmed", "cancelled", "postponed"],
      patient_gender: ["male", "female"],
      schedule_exception_kind: ["closed", "blocked", "extra"],
    },
  },
} as const
