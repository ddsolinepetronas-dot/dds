export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      attendance_records: {
        Row: {
          id: string
          session_id: string | null
          user_id: string | null
          employee_name: string
          employee_registration: string | null
          sector: string | null
          position: string | null
          signature_data: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id?: string | null
          user_id?: string | null
          employee_name: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          signature_data?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string | null
          user_id?: string | null
          employee_name?: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          signature_data?: string | null
          created_at?: string
        }
      }
      dds_answers: {
        Row: {
          id: string
          participation_id: string
          question_id: string
          selected_answer: string
          is_correct: boolean
          answered_at: string
        }
        Insert: {
          id?: string
          participation_id: string
          question_id: string
          selected_answer: string
          is_correct: boolean
          answered_at?: string
        }
        Update: {
          id?: string
          participation_id?: string
          question_id?: string
          selected_answer?: string
          is_correct?: boolean
          answered_at?: string
        }
      }
      dds_participations: {
        Row: {
          id: string
          dds_session_id: string
          user_id: string
          employee_name: string
          employee_registration: string | null
          sector: string | null
          position: string | null
          score: number
          passing_score: number
          passed: boolean
          signature_data: string
          completed_at: string
        }
        Insert: {
          id?: string
          dds_session_id: string
          user_id: string
          employee_name: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          score: number
          passing_score: number
          passed: boolean
          signature_data: string
          completed_at?: string
        }
        Update: {
          id?: string
          dds_session_id?: string
          user_id?: string
          employee_name?: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          score?: number
          passing_score?: number
          passed?: boolean
          signature_data?: string
          completed_at?: string
        }
      }
      dds_questions: {
        Row: {
          id: string
          dds_session_id: string
          question: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          correct_answer: string
          created_at: string
        }
        Insert: {
          id?: string
          dds_session_id: string
          question: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          correct_answer: string
          created_at?: string
        }
        Update: {
          id?: string
          dds_session_id?: string
          question?: string
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          correct_answer?: string
          created_at?: string
        }
      }
      dds_sessions: {
        Row: {
          id: string
          title: string
          description: string | null
          content_text: string | null
          video_url: string | null
          is_active: boolean
          questions_to_draw: number
          passing_score: number
          created_by: string | null
          created_at: string
          updated_at: string
          sector: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          content_text?: string | null
          video_url?: string | null
          is_active?: boolean
          questions_to_draw?: number
          passing_score?: number
          created_by?: string | null
          created_at?: string
          updated_at?: string
          sector?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          content_text?: string | null
          video_url?: string | null
          is_active?: boolean
          questions_to_draw?: number
          passing_score?: number
          created_by?: string | null
          created_at?: string
          updated_at?: string
          sector?: string | null
        }
      }
      dds_presence_day: {
        Row: {
          id: string
          dds_session_id: string
          user_id: string | null
          employee_name: string
          employee_registration: string | null
          sector: string | null
          position: string | null
          signature_data: string
          presence_date: string
          created_at: string
        }
        Insert: {
          id?: string
          dds_session_id: string
          user_id?: string | null
          employee_name: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          signature_data: string
          presence_date?: string
          created_at?: string
        }
        Update: {
          id?: string
          dds_session_id?: string
          user_id?: string | null
          employee_name?: string
          employee_registration?: string | null
          sector?: string | null
          position?: string | null
          signature_data?: string
          presence_date?: string
          created_at?: string
        }
      }
      dds_day_questions: {
        Row: {
          id: string
          dds_session_id: string
          question_id: string
          question_order: number
          drawn_date: string
          created_at: string
          title: string | null
          description: string | null
          content_text: string | null
          video_url: string | null
        }
        Insert: {
          id?: string
          dds_session_id: string
          question_id: string
          question_order: number
          drawn_date?: string
          created_at?: string
          title?: string | null
          description?: string | null
          content_text?: string | null
          video_url?: string | null
        }
        Update: {
          id?: string
          dds_session_id?: string
          question_id?: string
          question_order?: number
          drawn_date?: string
          created_at?: string
          title?: string | null
          description?: string | null
          content_text?: string | null
          video_url?: string | null
        }
      }
      feedbacks: {
        Row: {
          id: string
          user_id: string | null
          training_id: string | null
          type: string
          rating: number
          comment: string
          is_anonymous: boolean
          employee_name: string | null
          employee_registration: string | null
          sector: string | null
          created_at: string
          resolved_at: string | null
          is_resolved: boolean
        }
        Insert: {
          id?: string
          user_id?: string | null
          training_id?: string | null
          type: string
          rating?: number
          comment: string
          is_anonymous?: boolean
          employee_name?: string | null
          employee_registration?: string | null
          sector?: string | null
          created_at?: string
          resolved_at?: string | null
          is_resolved?: boolean
        }
        Update: {
          id?: string
          user_id?: string | null
          training_id?: string | null
          type?: string
          rating?: number
          comment?: string
          is_anonymous?: boolean
          employee_name?: string | null
          employee_registration?: string | null
          sector?: string | null
          created_at?: string
          resolved_at?: string | null
          is_resolved?: boolean
        }
      }
      profiles: {
        Row: {
          id: string
          user_id: string
          full_name: string
          registration: string | null
          position: string | null
          sector: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          full_name: string
          registration?: string | null
          position?: string | null
          sector?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          full_name?: string
          registration?: string | null
          position?: string | null
          sector?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      training_sessions: {
        Row: {
          id: string
          title: string
          description: string
          content: string
          video_url: string | null
          is_active: boolean
          created_by: string
          created_at: string
          updated_at: string
          sector: string
        }
        Insert: {
          id?: string
          title: string
          description: string
          content: string
          video_url?: string | null
          is_active?: boolean
          created_by: string
          created_at?: string
          updated_at?: string
          sector: string
        }
        Update: {
          id?: string
          title?: string
          description?: string
          content?: string
          video_url?: string | null
          is_active?: boolean
          created_by?: string
          created_at?: string
          updated_at?: string
          sector?: string
        }
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: Database['public']['Enums']['app_role']
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: Database['public']['Enums']['app_role']
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: Database['public']['Enums']['app_role']
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      handle_updated_at: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      has_role: {
        Args: {
          _user_id: string
          _role: Database['public']['Enums']['app_role']
        }
        Returns: boolean
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "employee"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never