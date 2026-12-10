export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.5';
  };
  public: {
    Tables: {
      ai_comments: {
        Row: {
          clinic_id: string | null;
          comment_date: string;
          created_at: string | null;
          good_points: string | null;
          id: string;
          improvement_points: string | null;
          raw_ai_response: Json | null;
          suggestion_for_tomorrow: string | null;
          summary: string | null;
          updated_at: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          comment_date: string;
          created_at?: string | null;
          good_points?: string | null;
          id?: string;
          improvement_points?: string | null;
          raw_ai_response?: Json | null;
          suggestion_for_tomorrow?: string | null;
          summary?: string | null;
          updated_at?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          comment_date?: string;
          created_at?: string | null;
          good_points?: string | null;
          id?: string;
          improvement_points?: string | null;
          raw_ai_response?: Json | null;
          suggestion_for_tomorrow?: string | null;
          summary?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_ai_comments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_ai_comments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      appointments: {
        Row: {
          appointment_date: string;
          appointment_number: string | null;
          appointment_type: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          duration_minutes: number;
          end_time: string;
          id: string;
          notes: string | null;
          patient_id: string;
          priority: string | null;
          reminder_sent_at: string | null;
          requested_menus: string[] | null;
          special_requests: string | null;
          staff_id: string | null;
          start_time: string;
          status: string;
          symptoms: string | null;
          updated_at: string;
        };
        Insert: {
          appointment_date: string;
          appointment_number?: string | null;
          appointment_type?: string | null;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          duration_minutes?: number;
          end_time: string;
          id?: string;
          notes?: string | null;
          patient_id: string;
          priority?: string | null;
          reminder_sent_at?: string | null;
          requested_menus?: string[] | null;
          special_requests?: string | null;
          staff_id?: string | null;
          start_time: string;
          status?: string;
          symptoms?: string | null;
          updated_at?: string;
        };
        Update: {
          appointment_date?: string;
          appointment_number?: string | null;
          appointment_type?: string | null;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          duration_minutes?: number;
          end_time?: string;
          id?: string;
          notes?: string | null;
          patient_id?: string;
          priority?: string | null;
          reminder_sent_at?: string | null;
          requested_menus?: string[] | null;
          special_requests?: string | null;
          staff_id?: string | null;
          start_time?: string;
          status?: string;
          symptoms?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'appointments_cancelled_by_fkey';
            columns: ['cancelled_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'appointments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'appointments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'appointments_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'appointments_patient_id_fkey';
            columns: ['patient_id'];
            isOneToOne: false;
            referencedRelation: 'patients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'appointments_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          clinic_id: string | null;
          created_at: string | null;
          details: Json | null;
          error_message: string | null;
          event_type: string;
          id: string;
          ip_address: unknown;
          success: boolean;
          target_id: string | null;
          target_table: string | null;
          user_agent: string | null;
          user_email: string | null;
          user_id: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string | null;
          details?: Json | null;
          error_message?: string | null;
          event_type: string;
          id?: string;
          ip_address?: unknown;
          success?: boolean;
          target_id?: string | null;
          target_table?: string | null;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string | null;
          details?: Json | null;
          error_message?: string | null;
          event_type?: string;
          id?: string;
          ip_address?: unknown;
          success?: boolean;
          target_id?: string | null;
          target_table?: string | null;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_logs_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      beta_feedback: {
        Row: {
          actual_behavior: string | null;
          affected_feature: string | null;
          assigned_to: string | null;
          attachments: string[] | null;
          category: string;
          clinic_id: string;
          created_at: string | null;
          description: string;
          expected_behavior: string | null;
          id: string;
          priority: string;
          resolution: string | null;
          resolved_at: string | null;
          severity: string;
          status: string;
          steps_to_reproduce: string | null;
          title: string;
          updated_at: string | null;
          user_id: string;
          user_name: string;
        };
        Insert: {
          actual_behavior?: string | null;
          affected_feature?: string | null;
          assigned_to?: string | null;
          attachments?: string[] | null;
          category: string;
          clinic_id: string;
          created_at?: string | null;
          description: string;
          expected_behavior?: string | null;
          id?: string;
          priority?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          severity: string;
          status?: string;
          steps_to_reproduce?: string | null;
          title: string;
          updated_at?: string | null;
          user_id: string;
          user_name: string;
        };
        Update: {
          actual_behavior?: string | null;
          affected_feature?: string | null;
          assigned_to?: string | null;
          attachments?: string[] | null;
          category?: string;
          clinic_id?: string;
          created_at?: string | null;
          description?: string;
          expected_behavior?: string | null;
          id?: string;
          priority?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          severity?: string;
          status?: string;
          steps_to_reproduce?: string | null;
          title?: string;
          updated_at?: string | null;
          user_id?: string;
          user_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'beta_feedback_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'beta_feedback_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      beta_usage_metrics: {
        Row: {
          average_load_time: number;
          average_session_duration: number;
          clinic_id: string;
          created_at: string | null;
          daily_active_rate: number;
          daily_report_completion_rate: number;
          daily_report_submissions: number;
          dashboard_view_count: number;
          data_accuracy: number;
          error_rate: number;
          feature_adoption_rate: Json;
          id: string;
          login_count: number;
          patient_analysis_view_count: number;
          period_end: string;
          period_start: string;
          unique_users: number;
          updated_at: string | null;
        };
        Insert: {
          average_load_time?: number;
          average_session_duration?: number;
          clinic_id: string;
          created_at?: string | null;
          daily_active_rate?: number;
          daily_report_completion_rate?: number;
          daily_report_submissions?: number;
          dashboard_view_count?: number;
          data_accuracy?: number;
          error_rate?: number;
          feature_adoption_rate?: Json;
          id?: string;
          login_count?: number;
          patient_analysis_view_count?: number;
          period_end: string;
          period_start: string;
          unique_users?: number;
          updated_at?: string | null;
        };
        Update: {
          average_load_time?: number;
          average_session_duration?: number;
          clinic_id?: string;
          created_at?: string | null;
          daily_active_rate?: number;
          daily_report_completion_rate?: number;
          daily_report_submissions?: number;
          dashboard_view_count?: number;
          data_accuracy?: number;
          error_rate?: number;
          feature_adoption_rate?: Json;
          id?: string;
          login_count?: number;
          patient_analysis_view_count?: number;
          period_end?: string;
          period_start?: string;
          unique_users?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'beta_usage_metrics_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'beta_usage_metrics_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      billing_audit_logs: {
        Row: {
          actor_type: string;
          actor_user_id: string | null;
          after_state: Json | null;
          before_state: Json | null;
          created_at: string;
          event_type: string;
          id: string;
          internal_actor: string | null;
          metadata: Json;
          org_root_clinic_id: string | null;
          request_id: string | null;
          stripe_event_id: string | null;
        };
        Insert: {
          actor_type: string;
          actor_user_id?: string | null;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          event_type: string;
          id?: string;
          internal_actor?: string | null;
          metadata?: Json;
          org_root_clinic_id?: string | null;
          request_id?: string | null;
          stripe_event_id?: string | null;
        };
        Update: {
          actor_type?: string;
          actor_user_id?: string | null;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          event_type?: string;
          id?: string;
          internal_actor?: string | null;
          metadata?: Json;
          org_root_clinic_id?: string | null;
          request_id?: string | null;
          stripe_event_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'billing_audit_logs_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'billing_audit_logs_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      billing_overrides: {
        Row: {
          created_at: string;
          created_by_internal: string;
          expired_audited_at: string | null;
          expires_at: string;
          id: string;
          metadata: Json;
          org_root_clinic_id: string;
          override_state: string;
          reason: string;
          revoked_at: string | null;
          revoked_by_internal: string | null;
          starts_at: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by_internal: string;
          expired_audited_at?: string | null;
          expires_at: string;
          id?: string;
          metadata?: Json;
          org_root_clinic_id: string;
          override_state: string;
          reason: string;
          revoked_at?: string | null;
          revoked_by_internal?: string | null;
          starts_at?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by_internal?: string;
          expired_audited_at?: string | null;
          expires_at?: string;
          id?: string;
          metadata?: Json;
          org_root_clinic_id?: string;
          override_state?: string;
          reason?: string;
          revoked_at?: string | null;
          revoked_by_internal?: string | null;
          starts_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'billing_overrides_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'billing_overrides_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      blocks: {
        Row: {
          block_type: string | null;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          end_time: string;
          id: string;
          is_active: boolean | null;
          is_deleted: boolean | null;
          reason: string | null;
          recurrence_end_date: string | null;
          recurrence_rule: string | null;
          resource_id: string;
          start_time: string;
          updated_at: string;
        };
        Insert: {
          block_type?: string | null;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          end_time: string;
          id?: string;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          reason?: string | null;
          recurrence_end_date?: string | null;
          recurrence_rule?: string | null;
          resource_id: string;
          start_time: string;
          updated_at?: string;
        };
        Update: {
          block_type?: string | null;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          end_time?: string;
          id?: string;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          reason?: string | null;
          recurrence_end_date?: string | null;
          recurrence_rule?: string | null;
          resource_id?: string;
          start_time?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blocks_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blocks_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blocks_resource_id_fkey';
            columns: ['resource_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'blocks_resource_id_fkey';
            columns: ['resource_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
        ];
      };
      booking_confirmation_events: {
        Row: {
          clinic_id: string;
          event_id: string;
          first_confirmed_at: string;
          reservation_id: string;
        };
        Insert: {
          clinic_id: string;
          event_id?: string;
          first_confirmed_at?: string;
          reservation_id: string;
        };
        Update: {
          clinic_id?: string;
          event_id?: string;
          first_confirmed_at?: string;
          reservation_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_confirmation_events_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: true;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'booking_confirmation_events_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: true;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      booking_contract_evidence: {
        Row: {
          authority: string;
          authority_location: string;
          clinic_id: string;
          contract_status: string;
          decision: string;
          id: string;
          observed_at: string;
          revision: number;
          rule_version: string;
          valid_from: string;
          valid_until: string;
        };
        Insert: {
          authority: string;
          authority_location: string;
          clinic_id: string;
          contract_status: string;
          decision: string;
          id: string;
          observed_at: string;
          revision: number;
          rule_version: string;
          valid_from: string;
          valid_until: string;
        };
        Update: {
          authority?: string;
          authority_location?: string;
          clinic_id?: string;
          contract_status?: string;
          decision?: string;
          id?: string;
          observed_at?: string;
          revision?: number;
          rule_version?: string;
          valid_from?: string;
          valid_until?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_contract_evidence_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_contract_evidence_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      booking_fee_evaluations: {
        Row: {
          base_yen: number;
          basis_at: string | null;
          clinic_id: string;
          dry_run: boolean;
          evaluated_at: string;
          evaluated_yen: number | null;
          first_confirmed_at: string;
          id: string;
          os_evidence_id: string | null;
          outcome: string;
          policy_version: string;
          reason: string;
          request_id: string;
          reservation_id: string;
          review_reason: string | null;
          supersedes_id: string | null;
          works_evidence_id: string | null;
        };
        Insert: {
          base_yen: number;
          basis_at?: string | null;
          clinic_id: string;
          dry_run?: boolean;
          evaluated_at?: string;
          evaluated_yen?: number | null;
          first_confirmed_at: string;
          id?: string;
          os_evidence_id?: string | null;
          outcome: string;
          policy_version: string;
          reason: string;
          request_id: string;
          reservation_id: string;
          review_reason?: string | null;
          supersedes_id?: string | null;
          works_evidence_id?: string | null;
        };
        Update: {
          base_yen?: number;
          basis_at?: string | null;
          clinic_id?: string;
          dry_run?: boolean;
          evaluated_at?: string;
          evaluated_yen?: number | null;
          first_confirmed_at?: string;
          id?: string;
          os_evidence_id?: string | null;
          outcome?: string;
          policy_version?: string;
          reason?: string;
          request_id?: string;
          reservation_id?: string;
          review_reason?: string | null;
          supersedes_id?: string | null;
          works_evidence_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_fee_evaluations_os_evidence_id_clinic_id_fkey';
            columns: ['os_evidence_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'booking_contract_evidence';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'booking_fee_evaluations_policy_version_fkey';
            columns: ['policy_version'];
            isOneToOne: false;
            referencedRelation: 'booking_fee_policies';
            referencedColumns: ['version'];
          },
          {
            foreignKeyName: 'booking_fee_evaluations_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'booking_confirmation_events';
            referencedColumns: ['reservation_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'booking_fee_evaluations_supersedes_id_reservation_id_clini_fkey';
            columns: ['supersedes_id', 'reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'booking_fee_evaluations';
            referencedColumns: ['id', 'reservation_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'booking_fee_evaluations_works_evidence_id_clinic_id_fkey';
            columns: ['works_evidence_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'booking_contract_evidence';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      booking_fee_policies: {
        Row: {
          base_yen: number;
          basis: string;
          cancellation_rule: string;
          contract_rule: string;
          customer_rule: string;
          dry_run: boolean;
          no_show_rule: string;
          tax_rule: string;
          version: string;
        };
        Insert: {
          base_yen?: number;
          basis: string;
          cancellation_rule: string;
          contract_rule: string;
          customer_rule: string;
          dry_run?: boolean;
          no_show_rule: string;
          tax_rule: string;
          version: string;
        };
        Update: {
          base_yen?: number;
          basis?: string;
          cancellation_rule?: string;
          contract_rule?: string;
          customer_rule?: string;
          dry_run?: boolean;
          no_show_rule?: string;
          tax_rule?: string;
          version?: string;
        };
        Relationships: [];
      };
      calendar_feed_tokens: {
        Row: {
          clinic_id: string | null;
          created_at: string;
          created_by: string | null;
          feed_type: string;
          id: string;
          is_active: boolean;
          label: string | null;
          revoked_at: string | null;
          staff_profile_id: string | null;
          token_hash: string;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          feed_type: string;
          id?: string;
          is_active?: boolean;
          label?: string | null;
          revoked_at?: string | null;
          staff_profile_id?: string | null;
          token_hash: string;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          feed_type?: string;
          id?: string;
          is_active?: boolean;
          label?: string | null;
          revoked_at?: string | null;
          staff_profile_id?: string | null;
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'calendar_feed_tokens_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'calendar_feed_tokens_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'calendar_feed_tokens_staff_profile_id_fkey';
            columns: ['staff_profile_id'];
            isOneToOne: false;
            referencedRelation: 'staff_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      care_episodes: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          customer_id: string;
          ended_on: string | null;
          episode_name: string | null;
          id: string;
          primary_problem_text: string | null;
          started_on: string;
          status: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          customer_id: string;
          ended_on?: string | null;
          episode_name?: string | null;
          id?: string;
          primary_problem_text?: string | null;
          started_on: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string;
          ended_on?: string | null;
          episode_name?: string | null;
          id?: string;
          primary_problem_text?: string | null;
          started_on?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'care_episodes_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'care_episodes_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'care_episodes_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'care_episodes_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
        ];
      };
      chat_messages: {
        Row: {
          created_at: string | null;
          id: string;
          message_text: string;
          response_data: Json | null;
          sender: string;
          sent_at: string | null;
          session_id: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          message_text: string;
          response_data?: Json | null;
          sender: string;
          sent_at?: string | null;
          session_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          message_text?: string;
          response_data?: Json | null;
          sender?: string;
          sent_at?: string | null;
          session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'chat_messages_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'chat_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      chat_sessions: {
        Row: {
          clinic_id: string | null;
          context_data: Json | null;
          created_at: string | null;
          id: string;
          is_admin_session: boolean | null;
          session_end_time: string | null;
          session_start_time: string | null;
          updated_at: string | null;
          user_id: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          context_data?: Json | null;
          created_at?: string | null;
          id?: string;
          is_admin_session?: boolean | null;
          session_end_time?: string | null;
          session_start_time?: string | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          context_data?: Json | null;
          created_at?: string | null;
          id?: string;
          is_admin_session?: boolean | null;
          session_end_time?: string | null;
          session_start_time?: string | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'chat_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'chat_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinic_feature_flags: {
        Row: {
          clinic_id: string;
          line_booking_enabled: boolean;
          line_chat_enabled: boolean;
          line_notification_enabled: boolean;
          mobile_uiux_daily_report_write_enabled: boolean;
          mobile_uiux_enabled: boolean;
          mobile_uiux_real_data_enabled: boolean;
          mobile_uiux_reservation_write_enabled: boolean;
          mobile_uiux_settings_write_enabled: boolean;
          mobile_uiux_write_enabled: boolean;
          rollout_phase: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          clinic_id: string;
          line_booking_enabled?: boolean;
          line_chat_enabled?: boolean;
          line_notification_enabled?: boolean;
          mobile_uiux_daily_report_write_enabled?: boolean;
          mobile_uiux_enabled?: boolean;
          mobile_uiux_real_data_enabled?: boolean;
          mobile_uiux_reservation_write_enabled?: boolean;
          mobile_uiux_settings_write_enabled?: boolean;
          mobile_uiux_write_enabled?: boolean;
          rollout_phase?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          clinic_id?: string;
          line_booking_enabled?: boolean;
          line_chat_enabled?: boolean;
          line_notification_enabled?: boolean;
          mobile_uiux_daily_report_write_enabled?: boolean;
          mobile_uiux_enabled?: boolean;
          mobile_uiux_real_data_enabled?: boolean;
          mobile_uiux_reservation_write_enabled?: boolean;
          mobile_uiux_settings_write_enabled?: boolean;
          mobile_uiux_write_enabled?: boolean;
          rollout_phase?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_feature_flags_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_feature_flags_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinic_line_chat_settings: {
        Row: {
          auto_reply_enabled: boolean;
          auto_reply_message: string;
          clinic_id: string;
          created_at: string;
          retention_days: number;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          auto_reply_enabled?: boolean;
          auto_reply_message?: string;
          clinic_id: string;
          created_at?: string;
          retention_days?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          auto_reply_enabled?: boolean;
          auto_reply_message?: string;
          clinic_id?: string;
          created_at?: string;
          retention_days?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_line_chat_settings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_line_chat_settings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinic_line_credential_generations: {
        Row: {
          clinic_id: string;
          created_at: string;
          id: string;
          replaced_at: string | null;
          status: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          id: string;
          replaced_at?: string | null;
          status?: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          id?: string;
          replaced_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_line_credential_generations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_line_credential_generations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinic_line_credentials: {
        Row: {
          access_token_encrypted: string | null;
          access_token_key_id: string | null;
          app_endpoint_id: string | null;
          app_type: string;
          assertion_kid: string;
          assertion_private_key_encrypted: string;
          bot_display_name: string | null;
          bot_picture_url: string | null;
          bot_user_id: string | null;
          channel_secret_encrypted: string;
          clinic_id: string;
          created_at: string;
          credential_fingerprint: string | null;
          credential_generation_id: string;
          credentials_verified_at: string | null;
          is_active: boolean;
          last_metadata_verified_at: string | null;
          last_push_test_error: string | null;
          last_push_test_sent_at: string | null;
          last_token_test_error: string | null;
          last_token_verified_at: string | null;
          last_webhook_received_at: string | null;
          liff_id: string | null;
          login_channel_id: string | null;
          messaging_channel_id: string;
          oa_basic_id: string | null;
          provider_identity_verified_at: string | null;
          setup_completed_at: string | null;
          token_expires_at: string | null;
          updated_at: string;
          updated_by: string | null;
          webhook_verified_at: string | null;
        };
        Insert: {
          access_token_encrypted?: string | null;
          access_token_key_id?: string | null;
          app_endpoint_id?: string | null;
          app_type?: string;
          assertion_kid: string;
          assertion_private_key_encrypted: string;
          bot_display_name?: string | null;
          bot_picture_url?: string | null;
          bot_user_id?: string | null;
          channel_secret_encrypted: string;
          clinic_id: string;
          created_at?: string;
          credential_fingerprint?: string | null;
          credential_generation_id?: string;
          credentials_verified_at?: string | null;
          is_active?: boolean;
          last_metadata_verified_at?: string | null;
          last_push_test_error?: string | null;
          last_push_test_sent_at?: string | null;
          last_token_test_error?: string | null;
          last_token_verified_at?: string | null;
          last_webhook_received_at?: string | null;
          liff_id?: string | null;
          login_channel_id?: string | null;
          messaging_channel_id: string;
          oa_basic_id?: string | null;
          provider_identity_verified_at?: string | null;
          setup_completed_at?: string | null;
          token_expires_at?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          webhook_verified_at?: string | null;
        };
        Update: {
          access_token_encrypted?: string | null;
          access_token_key_id?: string | null;
          app_endpoint_id?: string | null;
          app_type?: string;
          assertion_kid?: string;
          assertion_private_key_encrypted?: string;
          bot_display_name?: string | null;
          bot_picture_url?: string | null;
          bot_user_id?: string | null;
          channel_secret_encrypted?: string;
          clinic_id?: string;
          created_at?: string;
          credential_fingerprint?: string | null;
          credential_generation_id?: string;
          credentials_verified_at?: string | null;
          is_active?: boolean;
          last_metadata_verified_at?: string | null;
          last_push_test_error?: string | null;
          last_push_test_sent_at?: string | null;
          last_token_test_error?: string | null;
          last_token_verified_at?: string | null;
          last_webhook_received_at?: string | null;
          liff_id?: string | null;
          login_channel_id?: string | null;
          messaging_channel_id?: string;
          oa_basic_id?: string | null;
          provider_identity_verified_at?: string | null;
          setup_completed_at?: string | null;
          token_expires_at?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          webhook_verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_line_credentials_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_line_credentials_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_line_credentials_current_generation_fkey';
            columns: ['clinic_id', 'credential_generation_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
        ];
      };
      clinic_line_setup_sessions: {
        Row: {
          clinic_id: string;
          consumed_at: string | null;
          created_at: string;
          created_by: string;
          credential_fingerprint: string;
          encrypted_private_jwk: string | null;
          encrypted_verification_payload: string | null;
          expires_at: string;
          id: string;
          provider_identity_verified: boolean;
          public_jwk: Json;
          public_key_kid: string | null;
          push_test_retry_key: string;
          status: string;
          updated_at: string;
          verification_claim_token: string | null;
          verification_claimed_at: string | null;
          verification_request_digest: string | null;
          verified_at: string | null;
        };
        Insert: {
          clinic_id: string;
          consumed_at?: string | null;
          created_at?: string;
          created_by: string;
          credential_fingerprint: string;
          encrypted_private_jwk?: string | null;
          encrypted_verification_payload?: string | null;
          expires_at?: string;
          id?: string;
          provider_identity_verified?: boolean;
          public_jwk: Json;
          public_key_kid?: string | null;
          push_test_retry_key?: string;
          status?: string;
          updated_at?: string;
          verification_claim_token?: string | null;
          verification_claimed_at?: string | null;
          verification_request_digest?: string | null;
          verified_at?: string | null;
        };
        Update: {
          clinic_id?: string;
          consumed_at?: string | null;
          created_at?: string;
          created_by?: string;
          credential_fingerprint?: string;
          encrypted_private_jwk?: string | null;
          encrypted_verification_payload?: string | null;
          expires_at?: string;
          id?: string;
          provider_identity_verified?: boolean;
          public_jwk?: Json;
          public_key_kid?: string | null;
          push_test_retry_key?: string;
          status?: string;
          updated_at?: string;
          verification_claim_token?: string | null;
          verification_claimed_at?: string | null;
          verification_request_digest?: string | null;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_line_setup_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_line_setup_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinic_settings: {
        Row: {
          category: string;
          clinic_id: string;
          created_at: string;
          id: string;
          settings: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          category: string;
          clinic_id: string;
          created_at?: string;
          id?: string;
          settings?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          category?: string;
          clinic_id?: string;
          created_at?: string;
          id?: string;
          settings?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinic_settings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinic_settings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      clinics: {
        Row: {
          address: string | null;
          billing_activated_at: string | null;
          billing_activation_error: string | null;
          billing_activation_failed_at: string | null;
          billing_activation_requested_at: string | null;
          billing_activation_status: string;
          created_at: string | null;
          id: string;
          is_active: boolean | null;
          name: string;
          opening_date: string | null;
          parent_id: string | null;
          phone_number: string | null;
          updated_at: string | null;
        };
        Insert: {
          address?: string | null;
          billing_activated_at?: string | null;
          billing_activation_error?: string | null;
          billing_activation_failed_at?: string | null;
          billing_activation_requested_at?: string | null;
          billing_activation_status?: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          name: string;
          opening_date?: string | null;
          parent_id?: string | null;
          phone_number?: string | null;
          updated_at?: string | null;
        };
        Update: {
          address?: string | null;
          billing_activated_at?: string | null;
          billing_activation_error?: string | null;
          billing_activation_failed_at?: string | null;
          billing_activation_requested_at?: string | null;
          billing_activation_status?: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          name?: string;
          opening_date?: string | null;
          parent_id?: string | null;
          phone_number?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinics_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinics_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      critical_incidents: {
        Row: {
          acknowledged_at: string | null;
          affected_clinics: string[] | null;
          affected_users: number;
          assigned_team: string[] | null;
          category: string;
          created_at: string | null;
          description: string;
          detected_at: string;
          id: string;
          impact_description: string;
          incident_commander: string | null;
          mitigation_steps: string[] | null;
          prevention_measures: string[] | null;
          resolved_at: string | null;
          root_cause: string | null;
          severity: string;
          status: string;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          acknowledged_at?: string | null;
          affected_clinics?: string[] | null;
          affected_users?: number;
          assigned_team?: string[] | null;
          category: string;
          created_at?: string | null;
          description: string;
          detected_at?: string;
          id?: string;
          impact_description: string;
          incident_commander?: string | null;
          mitigation_steps?: string[] | null;
          prevention_measures?: string[] | null;
          resolved_at?: string | null;
          root_cause?: string | null;
          severity: string;
          status?: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          acknowledged_at?: string | null;
          affected_clinics?: string[] | null;
          affected_users?: number;
          assigned_team?: string[] | null;
          category?: string;
          created_at?: string | null;
          description?: string;
          detected_at?: string;
          id?: string;
          impact_description?: string;
          incident_commander?: string | null;
          mitigation_steps?: string[] | null;
          prevention_measures?: string[] | null;
          resolved_at?: string | null;
          root_cause?: string | null;
          severity?: string;
          status?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      csp_violations: {
        Row: {
          blocked_uri: string | null;
          client_ip: unknown;
          clinic_id: string | null;
          column_number: number | null;
          created_at: string | null;
          disposition: string | null;
          document_uri: string;
          effective_directive: string | null;
          id: string;
          is_false_positive: boolean | null;
          line_number: number | null;
          notes: string | null;
          original_policy: string | null;
          referrer: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          script_sample: string | null;
          severity: string;
          source_file: string | null;
          threat_score: number | null;
          updated_at: string | null;
          user_agent: string | null;
          violated_directive: string;
        };
        Insert: {
          blocked_uri?: string | null;
          client_ip?: unknown;
          clinic_id?: string | null;
          column_number?: number | null;
          created_at?: string | null;
          disposition?: string | null;
          document_uri: string;
          effective_directive?: string | null;
          id?: string;
          is_false_positive?: boolean | null;
          line_number?: number | null;
          notes?: string | null;
          original_policy?: string | null;
          referrer?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          script_sample?: string | null;
          severity?: string;
          source_file?: string | null;
          threat_score?: number | null;
          updated_at?: string | null;
          user_agent?: string | null;
          violated_directive: string;
        };
        Update: {
          blocked_uri?: string | null;
          client_ip?: unknown;
          clinic_id?: string | null;
          column_number?: number | null;
          created_at?: string | null;
          disposition?: string | null;
          document_uri?: string;
          effective_directive?: string | null;
          id?: string;
          is_false_positive?: boolean | null;
          line_number?: number | null;
          notes?: string | null;
          original_policy?: string | null;
          referrer?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          script_sample?: string | null;
          severity?: string;
          source_file?: string | null;
          threat_score?: number | null;
          updated_at?: string | null;
          user_agent?: string | null;
          violated_directive?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'csp_violations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'csp_violations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      customer_insurance_coverages: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          customer_id: string;
          effective_from: string;
          effective_to: string | null;
          id: string;
          notes: string | null;
          patient_burden_rate: number;
          payer_context_code: string;
          updated_at: string;
          updated_by: string | null;
          verification_status: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          customer_id: string;
          effective_from: string;
          effective_to?: string | null;
          id?: string;
          notes?: string | null;
          patient_burden_rate: number;
          payer_context_code?: string;
          updated_at?: string;
          updated_by?: string | null;
          verification_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string;
          effective_from?: string;
          effective_to?: string | null;
          id?: string;
          notes?: string | null;
          patient_burden_rate?: number;
          payer_context_code?: string;
          updated_at?: string;
          updated_by?: string | null;
          verification_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'customer_insurance_coverages_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customer_insurance_coverages_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customer_insurance_coverages_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'customer_insurance_coverages_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
        ];
      };
      customers: {
        Row: {
          clinic_id: string;
          consent_date: string | null;
          consent_marketing: boolean | null;
          consent_reminder: boolean | null;
          created_at: string;
          created_by: string | null;
          custom_attributes: Json | null;
          deleted_at: string | null;
          deleted_by: string | null;
          email: string | null;
          id: string;
          is_deleted: boolean | null;
          last_visit_date: string | null;
          lifetime_value: number | null;
          line_credential_generation_id: string | null;
          line_display_name: string | null;
          line_user_id: string | null;
          name: string;
          name_kana: string | null;
          normalized_phone: string | null;
          notes: string | null;
          phone: string;
          segment: string | null;
          tags: string[] | null;
          total_revenue: number | null;
          total_visits: number | null;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          consent_date?: string | null;
          consent_marketing?: boolean | null;
          consent_reminder?: boolean | null;
          created_at?: string;
          created_by?: string | null;
          custom_attributes?: Json | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          email?: string | null;
          id?: string;
          is_deleted?: boolean | null;
          last_visit_date?: string | null;
          lifetime_value?: number | null;
          line_credential_generation_id?: string | null;
          line_display_name?: string | null;
          line_user_id?: string | null;
          name: string;
          name_kana?: string | null;
          normalized_phone?: string | null;
          notes?: string | null;
          phone: string;
          segment?: string | null;
          tags?: string[] | null;
          total_revenue?: number | null;
          total_visits?: number | null;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          consent_date?: string | null;
          consent_marketing?: boolean | null;
          consent_reminder?: boolean | null;
          created_at?: string;
          created_by?: string | null;
          custom_attributes?: Json | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          email?: string | null;
          id?: string;
          is_deleted?: boolean | null;
          last_visit_date?: string | null;
          lifetime_value?: number | null;
          line_credential_generation_id?: string | null;
          line_display_name?: string | null;
          line_user_id?: string | null;
          name?: string;
          name_kana?: string | null;
          normalized_phone?: string | null;
          notes?: string | null;
          phone?: string;
          segment?: string | null;
          tags?: string[] | null;
          total_revenue?: number | null;
          total_visits?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'customers_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customers_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customers_line_generation_fkey';
            columns: ['clinic_id', 'line_credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
        ];
      };
      daily_report_item_tag_definitions: {
        Row: {
          category: string;
          code: string;
          created_at: string;
          description: string | null;
          is_active: boolean;
          name: string;
          severity: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          category: string;
          code: string;
          created_at?: string;
          description?: string | null;
          is_active?: boolean;
          name: string;
          severity?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          category?: string;
          code?: string;
          created_at?: string;
          description?: string | null;
          is_active?: boolean;
          name?: string;
          severity?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      daily_report_item_tags: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          daily_report_item_id: string;
          id: string;
          note: string | null;
          tag_code: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          daily_report_item_id: string;
          id?: string;
          note?: string | null;
          tag_code: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          daily_report_item_id?: string;
          id?: string;
          note?: string | null;
          tag_code?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_report_item_tags_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_item_tags_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_item_tags_item_id_fkey';
            columns: ['daily_report_item_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'daily_report_items';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_item_tags_tag_code_fkey';
            columns: ['tag_code'];
            isOneToOne: false;
            referencedRelation: 'daily_report_item_tag_definitions';
            referencedColumns: ['code'];
          },
        ];
      };
      daily_report_items: {
        Row: {
          amount_source: string;
          billing_type: string;
          care_episode_id: string | null;
          clinic_id: string;
          coverage_resolution_source: string | null;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          customer_insurance_coverage_id: string | null;
          daily_report_id: string;
          duration_minutes: number;
          estimate_status: string;
          fee: number;
          id: string;
          menu_billing_profile_id: string | null;
          menu_id: string | null;
          next_reservation_end_time: string | null;
          next_reservation_id: string | null;
          next_reservation_start_time: string | null;
          notes: string | null;
          patient_burden_rate: number | null;
          patient_name: string;
          payment_method_id: string | null;
          pricing_confirmed_at: string | null;
          pricing_snapshot_status: string;
          report_date: string;
          reservation_id: string | null;
          revenue_context_code: string;
          revenue_context_source: string;
          source: string;
          staff_resource_id: string | null;
          treatment_name: string;
          updated_at: string;
          updated_by: string | null;
          visit_ordinal_in_episode: number | null;
          visit_stage_code: string | null;
        };
        Insert: {
          amount_source?: string;
          billing_type?: string;
          care_episode_id?: string | null;
          clinic_id: string;
          coverage_resolution_source?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          customer_insurance_coverage_id?: string | null;
          daily_report_id: string;
          duration_minutes?: number;
          estimate_status?: string;
          fee?: number;
          id?: string;
          menu_billing_profile_id?: string | null;
          menu_id?: string | null;
          next_reservation_end_time?: string | null;
          next_reservation_id?: string | null;
          next_reservation_start_time?: string | null;
          notes?: string | null;
          patient_burden_rate?: number | null;
          patient_name: string;
          payment_method_id?: string | null;
          pricing_confirmed_at?: string | null;
          pricing_snapshot_status?: string;
          report_date: string;
          reservation_id?: string | null;
          revenue_context_code?: string;
          revenue_context_source?: string;
          source?: string;
          staff_resource_id?: string | null;
          treatment_name: string;
          updated_at?: string;
          updated_by?: string | null;
          visit_ordinal_in_episode?: number | null;
          visit_stage_code?: string | null;
        };
        Update: {
          amount_source?: string;
          billing_type?: string;
          care_episode_id?: string | null;
          clinic_id?: string;
          coverage_resolution_source?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          customer_insurance_coverage_id?: string | null;
          daily_report_id?: string;
          duration_minutes?: number;
          estimate_status?: string;
          fee?: number;
          id?: string;
          menu_billing_profile_id?: string | null;
          menu_id?: string | null;
          next_reservation_end_time?: string | null;
          next_reservation_id?: string | null;
          next_reservation_start_time?: string | null;
          notes?: string | null;
          patient_burden_rate?: number | null;
          patient_name?: string;
          payment_method_id?: string | null;
          pricing_confirmed_at?: string | null;
          pricing_snapshot_status?: string;
          report_date?: string;
          reservation_id?: string | null;
          revenue_context_code?: string;
          revenue_context_source?: string;
          source?: string;
          staff_resource_id?: string | null;
          treatment_name?: string;
          updated_at?: string;
          updated_by?: string | null;
          visit_ordinal_in_episode?: number | null;
          visit_stage_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_report_items_care_episode_id_fkey';
            columns: ['care_episode_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'care_episodes';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_customer_insurance_coverage_id_fkey';
            columns: ['customer_insurance_coverage_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customer_insurance_coverages';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_daily_report_id_fkey';
            columns: ['daily_report_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'daily_reports';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_menu_billing_profile_id_fkey';
            columns: ['menu_billing_profile_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menu_billing_profiles';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_menu_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_next_reservation_id_fkey';
            columns: ['next_reservation_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_next_reservation_id_fkey';
            columns: ['next_reservation_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_payment_method_id_fkey';
            columns: ['payment_method_id'];
            isOneToOne: false;
            referencedRelation: 'master_payment_methods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_revenue_context_code_fkey';
            columns: ['revenue_context_code'];
            isOneToOne: false;
            referencedRelation: 'revenue_contexts';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'daily_report_items_staff_resource_id_fkey';
            columns: ['staff_resource_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_staff_resource_id_fkey';
            columns: ['staff_resource_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'daily_report_items_visit_stage_code_fkey';
            columns: ['visit_stage_code'];
            isOneToOne: false;
            referencedRelation: 'visit_stage_definitions';
            referencedColumns: ['code'];
          },
        ];
      };
      daily_reports: {
        Row: {
          aggregate_source: string;
          clinic_id: string;
          created_at: string | null;
          id: string;
          insurance_revenue: number | null;
          new_patients: number | null;
          private_revenue: number | null;
          report_date: string;
          report_text: string | null;
          staff_id: string | null;
          total_patients: number | null;
          total_revenue: number | null;
          updated_at: string | null;
        };
        Insert: {
          aggregate_source?: string;
          clinic_id: string;
          created_at?: string | null;
          id?: string;
          insurance_revenue?: number | null;
          new_patients?: number | null;
          private_revenue?: number | null;
          report_date: string;
          report_text?: string | null;
          staff_id?: string | null;
          total_patients?: number | null;
          total_revenue?: number | null;
          updated_at?: string | null;
        };
        Update: {
          aggregate_source?: string;
          clinic_id?: string;
          created_at?: string | null;
          id?: string;
          insurance_revenue?: number | null;
          new_patients?: number | null;
          private_revenue?: number | null;
          report_date?: string;
          report_text?: string | null;
          staff_id?: string | null;
          total_patients?: number | null;
          total_revenue?: number | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_reports_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_reports_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_reports_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      email_logs: {
        Row: {
          clinic_id: string;
          created_at: string;
          detail: Json;
          event_type: string;
          id: string;
          outbox_id: string | null;
          provider: string;
          provider_message_id: string | null;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          detail?: Json;
          event_type: string;
          id?: string;
          outbox_id?: string | null;
          provider?: string;
          provider_message_id?: string | null;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          detail?: Json;
          event_type?: string;
          id?: string;
          outbox_id?: string | null;
          provider?: string;
          provider_message_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'email_logs_outbox_id_fkey';
            columns: ['outbox_id'];
            isOneToOne: false;
            referencedRelation: 'email_outbox';
            referencedColumns: ['id'];
          },
        ];
      };
      email_outbox: {
        Row: {
          attempts: number;
          clinic_id: string;
          created_at: string;
          customer_id: string | null;
          dedupe_key: string;
          from_email: string | null;
          id: string;
          last_error: string | null;
          next_attempt_at: string;
          payload: Json;
          provider: string;
          provider_message_id: string | null;
          resend_idempotency_key: string;
          reservation_id: string | null;
          sent_at: string | null;
          status: string;
          subject: string | null;
          template_type: string;
          to_email: string;
          updated_at: string;
        };
        Insert: {
          attempts?: number;
          clinic_id: string;
          created_at?: string;
          customer_id?: string | null;
          dedupe_key: string;
          from_email?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          payload?: Json;
          provider?: string;
          provider_message_id?: string | null;
          resend_idempotency_key: string;
          reservation_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject?: string | null;
          template_type: string;
          to_email: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          clinic_id?: string;
          created_at?: string;
          customer_id?: string | null;
          dedupe_key?: string;
          from_email?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          payload?: Json;
          provider?: string;
          provider_message_id?: string | null;
          resend_idempotency_key?: string;
          reservation_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject?: string | null;
          template_type?: string;
          to_email?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      encryption_keys: {
        Row: {
          algorithm: string;
          created_at: string | null;
          id: string;
          is_active: boolean | null;
          key_name: string;
          rotated_at: string | null;
        };
        Insert: {
          algorithm?: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          key_name: string;
          rotated_at?: string | null;
        };
        Update: {
          algorithm?: string;
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          key_name?: string;
          rotated_at?: string | null;
        };
        Relationships: [];
      };
      improvement_backlog: {
        Row: {
          affected_clinics: string[] | null;
          assigned_to: string | null;
          business_value: number;
          category: string;
          completed_at: string | null;
          created_at: string | null;
          created_by: string;
          description: string;
          estimated_effort: string;
          id: string;
          milestone: string | null;
          priority: string;
          related_feedback_ids: string[] | null;
          started_at: string | null;
          status: string;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          affected_clinics?: string[] | null;
          assigned_to?: string | null;
          business_value: number;
          category: string;
          completed_at?: string | null;
          created_at?: string | null;
          created_by: string;
          description: string;
          estimated_effort: string;
          id?: string;
          milestone?: string | null;
          priority: string;
          related_feedback_ids?: string[] | null;
          started_at?: string | null;
          status?: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          affected_clinics?: string[] | null;
          assigned_to?: string | null;
          business_value?: number;
          category?: string;
          completed_at?: string | null;
          created_at?: string | null;
          created_by?: string;
          description?: string;
          estimated_effort?: string;
          id?: string;
          milestone?: string | null;
          priority?: string;
          related_feedback_ids?: string[] | null;
          started_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      insurance_fee_items: {
        Row: {
          amount_yen: number | null;
          applicable_conditions_json: Json;
          auto_calculation_allowed: boolean;
          billing_scope: string;
          calculation_basis: string | null;
          category: string;
          confidence: string;
          created_at: string;
          exclusion_conditions_json: Json;
          id: string;
          item_code: string;
          item_name: string;
          manual_amount_required: boolean;
          official_label: string | null;
          required_inputs_json: Json;
          schedule_code: string;
          sort_order: number;
          source_id: string;
          source_snapshot_hash: string | null;
          unit: string;
          updated_at: string;
          warning_codes_json: Json;
        };
        Insert: {
          amount_yen?: number | null;
          applicable_conditions_json?: Json;
          auto_calculation_allowed?: boolean;
          billing_scope: string;
          calculation_basis?: string | null;
          category: string;
          confidence?: string;
          created_at?: string;
          exclusion_conditions_json?: Json;
          id?: string;
          item_code: string;
          item_name: string;
          manual_amount_required?: boolean;
          official_label?: string | null;
          required_inputs_json?: Json;
          schedule_code: string;
          sort_order?: number;
          source_id: string;
          source_snapshot_hash?: string | null;
          unit: string;
          updated_at?: string;
          warning_codes_json?: Json;
        };
        Update: {
          amount_yen?: number | null;
          applicable_conditions_json?: Json;
          auto_calculation_allowed?: boolean;
          billing_scope?: string;
          calculation_basis?: string | null;
          category?: string;
          confidence?: string;
          created_at?: string;
          exclusion_conditions_json?: Json;
          id?: string;
          item_code?: string;
          item_name?: string;
          manual_amount_required?: boolean;
          official_label?: string | null;
          required_inputs_json?: Json;
          schedule_code?: string;
          sort_order?: number;
          source_id?: string;
          source_snapshot_hash?: string | null;
          unit?: string;
          updated_at?: string;
          warning_codes_json?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'insurance_fee_items_schedule_code_fkey';
            columns: ['schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
          {
            foreignKeyName: 'insurance_fee_items_source_id_fkey';
            columns: ['source_id'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_sources';
            referencedColumns: ['source_id'];
          },
          {
            foreignKeyName: 'insurance_fee_items_source_snapshot_fkey';
            columns: ['source_id', 'source_snapshot_hash'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_source_snapshots';
            referencedColumns: ['source_id', 'content_hash'];
          },
        ];
      };
      insurance_fee_revision_diffs: {
        Row: {
          created_at: string;
          diff_type: string;
          id: string;
          item_code: string;
          new_amount_yen: number | null;
          new_conditions_json: Json | null;
          new_label: string | null;
          new_schedule_code: string;
          notes: string | null;
          old_amount_yen: number | null;
          old_conditions_json: Json | null;
          old_label: string | null;
          old_schedule_code: string | null;
          review_status: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
        };
        Insert: {
          created_at?: string;
          diff_type: string;
          id?: string;
          item_code: string;
          new_amount_yen?: number | null;
          new_conditions_json?: Json | null;
          new_label?: string | null;
          new_schedule_code: string;
          notes?: string | null;
          old_amount_yen?: number | null;
          old_conditions_json?: Json | null;
          old_label?: string | null;
          old_schedule_code?: string | null;
          review_status?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          created_at?: string;
          diff_type?: string;
          id?: string;
          item_code?: string;
          new_amount_yen?: number | null;
          new_conditions_json?: Json | null;
          new_label?: string | null;
          new_schedule_code?: string;
          notes?: string | null;
          old_amount_yen?: number | null;
          old_conditions_json?: Json | null;
          old_label?: string | null;
          old_schedule_code?: string | null;
          review_status?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'insurance_fee_revision_diffs_new_schedule_fkey';
            columns: ['new_schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
          {
            foreignKeyName: 'insurance_fee_revision_diffs_old_schedule_fkey';
            columns: ['old_schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
        ];
      };
      insurance_fee_schedules: {
        Row: {
          created_at: string;
          effective_from: string;
          effective_to: string | null;
          id: string;
          is_locked: boolean;
          notes: string | null;
          payer_context_code: string;
          profession_type: string;
          replacement_schedule_code: string | null;
          revision_reason: string | null;
          schedule_code: string;
          schedule_name: string;
          schedule_status: string;
          source_id: string;
          source_snapshot_hash: string | null;
          supersedes_schedule_code: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          effective_from: string;
          effective_to?: string | null;
          id?: string;
          is_locked?: boolean;
          notes?: string | null;
          payer_context_code: string;
          profession_type: string;
          replacement_schedule_code?: string | null;
          revision_reason?: string | null;
          schedule_code: string;
          schedule_name: string;
          schedule_status?: string;
          source_id: string;
          source_snapshot_hash?: string | null;
          supersedes_schedule_code?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          effective_from?: string;
          effective_to?: string | null;
          id?: string;
          is_locked?: boolean;
          notes?: string | null;
          payer_context_code?: string;
          profession_type?: string;
          replacement_schedule_code?: string | null;
          revision_reason?: string | null;
          schedule_code?: string;
          schedule_name?: string;
          schedule_status?: string;
          source_id?: string;
          source_snapshot_hash?: string | null;
          supersedes_schedule_code?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'insurance_fee_schedules_replacement_fkey';
            columns: ['replacement_schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
          {
            foreignKeyName: 'insurance_fee_schedules_source_id_fkey';
            columns: ['source_id'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_sources';
            referencedColumns: ['source_id'];
          },
          {
            foreignKeyName: 'insurance_fee_schedules_source_snapshot_fkey';
            columns: ['source_id', 'source_snapshot_hash'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_source_snapshots';
            referencedColumns: ['source_id', 'content_hash'];
          },
          {
            foreignKeyName: 'insurance_fee_schedules_supersedes_fkey';
            columns: ['supersedes_schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
        ];
      };
      insurance_fee_source_snapshots: {
        Row: {
          byte_size: number | null;
          content_hash: string;
          created_at: string;
          document_date: string | null;
          document_title: string;
          fetched_or_recorded_at: string;
          file_path_or_storage_key: string | null;
          id: string;
          mime_type: string | null;
          notes: string | null;
          source_id: string;
          source_url: string | null;
        };
        Insert: {
          byte_size?: number | null;
          content_hash: string;
          created_at?: string;
          document_date?: string | null;
          document_title: string;
          fetched_or_recorded_at?: string;
          file_path_or_storage_key?: string | null;
          id?: string;
          mime_type?: string | null;
          notes?: string | null;
          source_id: string;
          source_url?: string | null;
        };
        Update: {
          byte_size?: number | null;
          content_hash?: string;
          created_at?: string;
          document_date?: string | null;
          document_title?: string;
          fetched_or_recorded_at?: string;
          file_path_or_storage_key?: string | null;
          id?: string;
          mime_type?: string | null;
          notes?: string | null;
          source_id?: string;
          source_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'insurance_fee_source_snapshots_source_id_fkey';
            columns: ['source_id'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_sources';
            referencedColumns: ['source_id'];
          },
        ];
      };
      insurance_fee_sources: {
        Row: {
          created_at: string;
          document_date: string | null;
          effective_from: string | null;
          effective_to: string | null;
          notes: string | null;
          publisher: string;
          reliability: string;
          source_id: string;
          source_url: string | null;
          target_domain: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          document_date?: string | null;
          effective_from?: string | null;
          effective_to?: string | null;
          notes?: string | null;
          publisher: string;
          reliability: string;
          source_id: string;
          source_url?: string | null;
          target_domain: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          document_date?: string | null;
          effective_from?: string | null;
          effective_to?: string | null;
          notes?: string | null;
          publisher?: string;
          reliability?: string;
          source_id?: string;
          source_url?: string | null;
          target_domain?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      insurance_fee_warning_definitions: {
        Row: {
          applies_to_payer_context_code: string | null;
          applies_to_profession_type: string | null;
          auto_block_calculation: boolean;
          created_at: string;
          is_active: boolean;
          manual_review_required: boolean;
          message: string;
          severity: string;
          sort_order: number;
          updated_at: string;
          warning_code: string;
        };
        Insert: {
          applies_to_payer_context_code?: string | null;
          applies_to_profession_type?: string | null;
          auto_block_calculation?: boolean;
          created_at?: string;
          is_active?: boolean;
          manual_review_required?: boolean;
          message: string;
          severity: string;
          sort_order?: number;
          updated_at?: string;
          warning_code: string;
        };
        Update: {
          applies_to_payer_context_code?: string | null;
          applies_to_profession_type?: string | null;
          auto_block_calculation?: boolean;
          created_at?: string;
          is_active?: boolean;
          manual_review_required?: boolean;
          message?: string;
          severity?: string;
          sort_order?: number;
          updated_at?: string;
          warning_code?: string;
        };
        Relationships: [];
      };
      internal_job_runs: {
        Row: {
          job_name: string;
          last_successful_run_at: string | null;
          updated_at: string;
        };
        Insert: {
          job_name: string;
          last_successful_run_at?: string | null;
          updated_at?: string;
        };
        Update: {
          job_name?: string;
          last_successful_run_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      line_chat_outbox: {
        Row: {
          attempts: number;
          claim_token: string | null;
          claimed_at: string | null;
          clinic_id: string;
          conversation_id: string;
          created_at: string;
          credential_generation_id: string;
          id: string;
          last_error_code: string | null;
          message_id: string;
          next_attempt_at: string;
          sent_at: string | null;
          status: string;
        };
        Insert: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          clinic_id: string;
          conversation_id: string;
          created_at?: string;
          credential_generation_id: string;
          id?: string;
          last_error_code?: string | null;
          message_id: string;
          next_attempt_at?: string;
          sent_at?: string | null;
          status?: string;
        };
        Update: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          clinic_id?: string;
          conversation_id?: string;
          created_at?: string;
          credential_generation_id?: string;
          id?: string;
          last_error_code?: string | null;
          message_id?: string;
          next_attempt_at?: string;
          sent_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_chat_outbox_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_chat_outbox_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_chat_outbox_conversation_clinic_fkey';
            columns: [
              'conversation_id',
              'clinic_id',
              'credential_generation_id',
            ];
            isOneToOne: false;
            referencedRelation: 'line_conversations';
            referencedColumns: ['id', 'clinic_id', 'credential_generation_id'];
          },
          {
            foreignKeyName: 'line_chat_outbox_message_conversation_fkey';
            columns: [
              'message_id',
              'clinic_id',
              'conversation_id',
              'credential_generation_id',
            ];
            isOneToOne: false;
            referencedRelation: 'line_messages';
            referencedColumns: [
              'id',
              'clinic_id',
              'conversation_id',
              'credential_generation_id',
            ];
          },
        ];
      };
      line_contacts: {
        Row: {
          blocked_at: string | null;
          clinic_id: string;
          created_at: string;
          credential_generation_id: string;
          customer_id: string | null;
          display_name: string | null;
          followed_at: string | null;
          id: string;
          line_user_id: string;
          picture_url: string | null;
          unfollowed_at: string | null;
          updated_at: string;
        };
        Insert: {
          blocked_at?: string | null;
          clinic_id: string;
          created_at?: string;
          credential_generation_id: string;
          customer_id?: string | null;
          display_name?: string | null;
          followed_at?: string | null;
          id?: string;
          line_user_id: string;
          picture_url?: string | null;
          unfollowed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          blocked_at?: string | null;
          clinic_id?: string;
          created_at?: string;
          credential_generation_id?: string;
          customer_id?: string | null;
          display_name?: string | null;
          followed_at?: string | null;
          id?: string;
          line_user_id?: string;
          picture_url?: string | null;
          unfollowed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_contacts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_contacts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_contacts_credential_generation_fkey';
            columns: ['clinic_id', 'credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
          {
            foreignKeyName: 'line_contacts_customer_identity_fkey';
            columns: [
              'clinic_id',
              'customer_id',
              'credential_generation_id',
              'line_user_id',
            ];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: [
              'clinic_id',
              'id',
              'line_credential_generation_id',
              'line_user_id',
            ];
          },
        ];
      };
      line_conversations: {
        Row: {
          assigned_membership_id: string | null;
          clinic_id: string;
          closed_at: string | null;
          contact_id: string;
          created_at: string;
          credential_generation_id: string;
          id: string;
          last_inbound_at: string | null;
          last_message_at: string | null;
          last_outbound_at: string | null;
          status: string;
          unread_count: number;
          updated_at: string;
        };
        Insert: {
          assigned_membership_id?: string | null;
          clinic_id: string;
          closed_at?: string | null;
          contact_id: string;
          created_at?: string;
          credential_generation_id: string;
          id?: string;
          last_inbound_at?: string | null;
          last_message_at?: string | null;
          last_outbound_at?: string | null;
          status?: string;
          unread_count?: number;
          updated_at?: string;
        };
        Update: {
          assigned_membership_id?: string | null;
          clinic_id?: string;
          closed_at?: string | null;
          contact_id?: string;
          created_at?: string;
          credential_generation_id?: string;
          id?: string;
          last_inbound_at?: string | null;
          last_message_at?: string | null;
          last_outbound_at?: string | null;
          status?: string;
          unread_count?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_conversations_assignee_clinic_fkey';
            columns: ['assigned_membership_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_clinic_memberships';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'line_conversations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_conversations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_conversations_contact_generation_fkey';
            columns: ['contact_id', 'clinic_id', 'credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'line_contacts';
            referencedColumns: ['id', 'clinic_id', 'credential_generation_id'];
          },
        ];
      };
      line_job_heartbeats: {
        Row: {
          clinic_id: string | null;
          id: string;
          job_name: string;
          last_completed_at: string | null;
          last_error_code: string | null;
          last_started_at: string | null;
          last_status: string;
          updated_at: string;
        };
        Insert: {
          clinic_id?: string | null;
          id?: string;
          job_name: string;
          last_completed_at?: string | null;
          last_error_code?: string | null;
          last_started_at?: string | null;
          last_status?: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string | null;
          id?: string;
          job_name?: string;
          last_completed_at?: string | null;
          last_error_code?: string | null;
          last_started_at?: string | null;
          last_status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_job_heartbeats_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_job_heartbeats_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      line_message_outbox: {
        Row: {
          attempts: number;
          claim_token: string | null;
          claimed_at: string | null;
          clinic_id: string;
          created_at: string;
          credential_generation_id: string | null;
          customer_id: string | null;
          id: string;
          last_error: string | null;
          line_user_id: string;
          message_type: string;
          next_attempt_at: string;
          payload: Json;
          sent_at: string | null;
          status: string;
        };
        Insert: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          clinic_id: string;
          created_at?: string;
          credential_generation_id?: string | null;
          customer_id?: string | null;
          id?: string;
          last_error?: string | null;
          line_user_id: string;
          message_type: string;
          next_attempt_at?: string;
          payload?: Json;
          sent_at?: string | null;
          status?: string;
        };
        Update: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          clinic_id?: string;
          created_at?: string;
          credential_generation_id?: string | null;
          customer_id?: string | null;
          id?: string;
          last_error?: string | null;
          line_user_id?: string;
          message_type?: string;
          next_attempt_at?: string;
          payload?: Json;
          sent_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_message_outbox_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_message_outbox_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_message_outbox_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'line_message_outbox_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'line_message_outbox_generation_fkey';
            columns: ['clinic_id', 'credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
        ];
      };
      line_messages: {
        Row: {
          clinic_id: string;
          contact_id: string;
          conversation_id: string;
          created_at: string;
          credential_generation_id: string;
          direction: string;
          id: string;
          line_message_id: string | null;
          message_type: string;
          occurred_at: string;
          sent_by: string | null;
          status: string;
          text_content: string | null;
          unsent_at: string | null;
          updated_at: string;
          webhook_event_id: string | null;
        };
        Insert: {
          clinic_id: string;
          contact_id: string;
          conversation_id: string;
          created_at?: string;
          credential_generation_id: string;
          direction: string;
          id?: string;
          line_message_id?: string | null;
          message_type?: string;
          occurred_at?: string;
          sent_by?: string | null;
          status?: string;
          text_content?: string | null;
          unsent_at?: string | null;
          updated_at?: string;
          webhook_event_id?: string | null;
        };
        Update: {
          clinic_id?: string;
          contact_id?: string;
          conversation_id?: string;
          created_at?: string;
          credential_generation_id?: string;
          direction?: string;
          id?: string;
          line_message_id?: string | null;
          message_type?: string;
          occurred_at?: string;
          sent_by?: string | null;
          status?: string;
          text_content?: string | null;
          unsent_at?: string | null;
          updated_at?: string;
          webhook_event_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'line_messages_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_messages_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_messages_conversation_contact_generation_fkey';
            columns: [
              'conversation_id',
              'clinic_id',
              'contact_id',
              'credential_generation_id',
            ];
            isOneToOne: false;
            referencedRelation: 'line_conversations';
            referencedColumns: [
              'id',
              'clinic_id',
              'contact_id',
              'credential_generation_id',
            ];
          },
          {
            foreignKeyName: 'line_messages_webhook_event_contact_fkey';
            columns: [
              'webhook_event_id',
              'clinic_id',
              'contact_id',
              'credential_generation_id',
            ];
            isOneToOne: false;
            referencedRelation: 'line_webhook_events';
            referencedColumns: [
              'id',
              'clinic_id',
              'contact_id',
              'credential_generation_id',
            ];
          },
        ];
      };
      line_unsend_tombstones: {
        Row: {
          clinic_id: string;
          created_at: string;
          credential_generation_id: string;
          line_message_digest: string;
          unsent_at: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          credential_generation_id: string;
          line_message_digest: string;
          unsent_at: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          credential_generation_id?: string;
          line_message_digest?: string;
          unsent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_unsend_tombstones_clinic_id_credential_generation_id_fkey';
            columns: ['clinic_id', 'credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
        ];
      };
      line_webhook_events: {
        Row: {
          clinic_id: string;
          contact_id: string | null;
          created_at: string;
          credential_generation_id: string;
          error_code: string | null;
          event_type: string;
          id: string;
          is_redelivery: boolean;
          line_user_id: string | null;
          occurred_at: string | null;
          payload_digest: string;
          processed_at: string | null;
          status: string;
          unsend_message_id: string | null;
          webhook_event_id: string;
        };
        Insert: {
          clinic_id: string;
          contact_id?: string | null;
          created_at?: string;
          credential_generation_id: string;
          error_code?: string | null;
          event_type: string;
          id?: string;
          is_redelivery?: boolean;
          line_user_id?: string | null;
          occurred_at?: string | null;
          payload_digest: string;
          processed_at?: string | null;
          status?: string;
          unsend_message_id?: string | null;
          webhook_event_id: string;
        };
        Update: {
          clinic_id?: string;
          contact_id?: string | null;
          created_at?: string;
          credential_generation_id?: string;
          error_code?: string | null;
          event_type?: string;
          id?: string;
          is_redelivery?: boolean;
          line_user_id?: string | null;
          occurred_at?: string | null;
          payload_digest?: string;
          processed_at?: string | null;
          status?: string;
          unsend_message_id?: string | null;
          webhook_event_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'line_webhook_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_webhook_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'line_webhook_events_contact_identity_fkey';
            columns: [
              'contact_id',
              'clinic_id',
              'credential_generation_id',
              'line_user_id',
            ];
            isOneToOne: false;
            referencedRelation: 'line_contacts';
            referencedColumns: [
              'id',
              'clinic_id',
              'credential_generation_id',
              'line_user_id',
            ];
          },
          {
            foreignKeyName: 'line_webhook_events_generation_fkey';
            columns: ['clinic_id', 'credential_generation_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
        ];
      };
      manager_clinic_assignments: {
        Row: {
          assigned_at: string;
          assigned_by: string | null;
          clinic_id: string;
          created_at: string;
          id: string;
          manager_user_id: string;
          revoke_reason: string | null;
          revoked_at: string | null;
          revoked_by: string | null;
          updated_at: string;
        };
        Insert: {
          assigned_at?: string;
          assigned_by?: string | null;
          clinic_id: string;
          created_at?: string;
          id?: string;
          manager_user_id: string;
          revoke_reason?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          updated_at?: string;
        };
        Update: {
          assigned_at?: string;
          assigned_by?: string | null;
          clinic_id?: string;
          created_at?: string;
          id?: string;
          manager_user_id?: string;
          revoke_reason?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'manager_clinic_assignments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'manager_clinic_assignments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      master_categories: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          name: string;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      master_patient_types: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          name: string;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      master_payment_methods: {
        Row: {
          created_at: string | null;
          id: string;
          is_active: boolean | null;
          name: string;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          name: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          is_active?: boolean | null;
          name?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      menu_billing_profiles: {
        Row: {
          calculation_method: string;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          default_patient_burden_rate: number | null;
          effective_from: string;
          effective_to: string | null;
          fixed_amount_yen: number | null;
          id: string;
          is_active: boolean;
          is_deleted: boolean;
          menu_id: string;
          profession_type: string | null;
          requires_review: boolean;
          revenue_context_code: string;
          source_template_profile_id: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          calculation_method: string;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          default_patient_burden_rate?: number | null;
          effective_from: string;
          effective_to?: string | null;
          fixed_amount_yen?: number | null;
          id?: string;
          is_active?: boolean;
          is_deleted?: boolean;
          menu_id: string;
          profession_type?: string | null;
          requires_review?: boolean;
          revenue_context_code: string;
          source_template_profile_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          calculation_method?: string;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          default_patient_burden_rate?: number | null;
          effective_from?: string;
          effective_to?: string | null;
          fixed_amount_yen?: number | null;
          id?: string;
          is_active?: boolean;
          is_deleted?: boolean;
          menu_id?: string;
          profession_type?: string | null;
          requires_review?: boolean;
          revenue_context_code?: string;
          source_template_profile_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'menu_billing_profiles_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_billing_profiles_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_billing_profiles_menu_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'menu_billing_profiles_revenue_context_code_fkey';
            columns: ['revenue_context_code'];
            isOneToOne: false;
            referencedRelation: 'revenue_contexts';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'menu_billing_profiles_source_template_profile_id_fkey';
            columns: ['source_template_profile_id'];
            isOneToOne: false;
            referencedRelation: 'menu_template_billing_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      menu_categories: {
        Row: {
          color_code: string | null;
          created_at: string;
          description: string | null;
          display_order: number | null;
          icon_name: string | null;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        Insert: {
          color_code?: string | null;
          created_at?: string;
          description?: string | null;
          display_order?: number | null;
          icon_name?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          color_code?: string | null;
          created_at?: string;
          description?: string | null;
          display_order?: number | null;
          icon_name?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      menu_template_billing_profiles: {
        Row: {
          calculation_method: string;
          created_at: string;
          created_by: string | null;
          default_patient_burden_rate: number | null;
          effective_from: string;
          effective_to: string | null;
          fixed_amount_yen: number | null;
          id: string;
          is_active: boolean;
          is_deleted: boolean;
          menu_template_id: string;
          owner_clinic_id: string;
          profession_type: string | null;
          requires_review: boolean;
          revenue_context_code: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          calculation_method: string;
          created_at?: string;
          created_by?: string | null;
          default_patient_burden_rate?: number | null;
          effective_from: string;
          effective_to?: string | null;
          fixed_amount_yen?: number | null;
          id?: string;
          is_active?: boolean;
          is_deleted?: boolean;
          menu_template_id: string;
          owner_clinic_id: string;
          profession_type?: string | null;
          requires_review?: boolean;
          revenue_context_code: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          calculation_method?: string;
          created_at?: string;
          created_by?: string | null;
          default_patient_burden_rate?: number | null;
          effective_from?: string;
          effective_to?: string | null;
          fixed_amount_yen?: number | null;
          id?: string;
          is_active?: boolean;
          is_deleted?: boolean;
          menu_template_id?: string;
          owner_clinic_id?: string;
          profession_type?: string | null;
          requires_review?: boolean;
          revenue_context_code?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'menu_template_billing_profiles_menu_template_id_fkey';
            columns: ['menu_template_id'];
            isOneToOne: false;
            referencedRelation: 'menu_templates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_template_billing_profiles_owner_clinic_id_fkey';
            columns: ['owner_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_template_billing_profiles_owner_clinic_id_fkey';
            columns: ['owner_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_template_billing_profiles_revenue_context_code_fkey';
            columns: ['revenue_context_code'];
            isOneToOne: false;
            referencedRelation: 'revenue_contexts';
            referencedColumns: ['code'];
          },
        ];
      };
      menu_templates: {
        Row: {
          category: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number | null;
          duration_minutes: number;
          id: string;
          is_active: boolean | null;
          is_deleted: boolean | null;
          is_insurance_applicable: boolean | null;
          name: string;
          options: Json | null;
          owner_clinic_id: string;
          price: number;
          updated_at: string;
        };
        Insert: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number | null;
          duration_minutes: number;
          id?: string;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          is_insurance_applicable?: boolean | null;
          name: string;
          options?: Json | null;
          owner_clinic_id: string;
          price: number;
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number | null;
          duration_minutes?: number;
          id?: string;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          is_insurance_applicable?: boolean | null;
          name?: string;
          options?: Json | null;
          owner_clinic_id?: string;
          price?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'menu_templates_owner_clinic_id_fkey';
            columns: ['owner_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menu_templates_owner_clinic_id_fkey';
            columns: ['owner_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      menus: {
        Row: {
          body_parts: string[] | null;
          buffer_after_minutes: number | null;
          buffer_before_minutes: number | null;
          category: string | null;
          category_id: string | null;
          clinic_id: string;
          code: string | null;
          color: string | null;
          contraindications: string[] | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          description: string | null;
          display_order: number | null;
          duration_minutes: number;
          equipment_required: string[] | null;
          icon: string | null;
          id: string;
          insurance_points: number | null;
          insurance_type: string | null;
          is_active: boolean | null;
          is_deleted: boolean | null;
          is_insurance_applicable: boolean | null;
          is_public: boolean | null;
          max_concurrent: number | null;
          max_sessions_per_day: number | null;
          name: string;
          options: Json | null;
          price: number;
          required_qualifications: string[] | null;
          requires_device: string | null;
          requires_room: boolean | null;
          treatment_type: string | null;
          updated_at: string;
        };
        Insert: {
          body_parts?: string[] | null;
          buffer_after_minutes?: number | null;
          buffer_before_minutes?: number | null;
          category?: string | null;
          category_id?: string | null;
          clinic_id: string;
          code?: string | null;
          color?: string | null;
          contraindications?: string[] | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          description?: string | null;
          display_order?: number | null;
          duration_minutes: number;
          equipment_required?: string[] | null;
          icon?: string | null;
          id?: string;
          insurance_points?: number | null;
          insurance_type?: string | null;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          is_insurance_applicable?: boolean | null;
          is_public?: boolean | null;
          max_concurrent?: number | null;
          max_sessions_per_day?: number | null;
          name: string;
          options?: Json | null;
          price: number;
          required_qualifications?: string[] | null;
          requires_device?: string | null;
          requires_room?: boolean | null;
          treatment_type?: string | null;
          updated_at?: string;
        };
        Update: {
          body_parts?: string[] | null;
          buffer_after_minutes?: number | null;
          buffer_before_minutes?: number | null;
          category?: string | null;
          category_id?: string | null;
          clinic_id?: string;
          code?: string | null;
          color?: string | null;
          contraindications?: string[] | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          description?: string | null;
          display_order?: number | null;
          duration_minutes?: number;
          equipment_required?: string[] | null;
          icon?: string | null;
          id?: string;
          insurance_points?: number | null;
          insurance_type?: string | null;
          is_active?: boolean | null;
          is_deleted?: boolean | null;
          is_insurance_applicable?: boolean | null;
          is_public?: boolean | null;
          max_concurrent?: number | null;
          max_sessions_per_day?: number | null;
          name?: string;
          options?: Json | null;
          price?: number;
          required_qualifications?: string[] | null;
          requires_device?: string | null;
          requires_room?: boolean | null;
          treatment_type?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'menus_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'menu_categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menus_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'menus_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      mfa_setup_sessions: {
        Row: {
          backup_codes: Json;
          clinic_id: string;
          completed_at: string | null;
          created_at: string;
          expires_at: string;
          id: string;
          secret_key: string;
          user_id: string;
        };
        Insert: {
          backup_codes?: Json;
          clinic_id: string;
          completed_at?: string | null;
          created_at?: string;
          expires_at: string;
          id?: string;
          secret_key: string;
          user_id: string;
        };
        Update: {
          backup_codes?: Json;
          clinic_id?: string;
          completed_at?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          secret_key?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_mfa_setup_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_mfa_setup_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      mfa_usage_stats: {
        Row: {
          backup_code_uses: number;
          clinic_id: string;
          created_at: string;
          id: string;
          mfa_enabled_users: number;
          period_end: string;
          period_start: string;
          total_users: number;
          totp_attempts: number;
          totp_successes: number;
        };
        Insert: {
          backup_code_uses?: number;
          clinic_id: string;
          created_at?: string;
          id?: string;
          mfa_enabled_users?: number;
          period_end: string;
          period_start: string;
          total_users?: number;
          totp_attempts?: number;
          totp_successes?: number;
        };
        Update: {
          backup_code_uses?: number;
          clinic_id?: string;
          created_at?: string;
          id?: string;
          mfa_enabled_users?: number;
          period_end?: string;
          period_start?: string;
          total_users?: number;
          totp_attempts?: number;
          totp_successes?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_mfa_stats_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_mfa_stats_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          clinic_id: string | null;
          created_at: string;
          id: string;
          is_read: boolean;
          message: string;
          read_at: string | null;
          related_entity_id: string | null;
          related_entity_type: string | null;
          title: string;
          type: string;
          user_id: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message: string;
          read_at?: string | null;
          related_entity_id?: string | null;
          related_entity_type?: string | null;
          title: string;
          type?: string;
          user_id?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          read_at?: string | null;
          related_entity_id?: string | null;
          related_entity_type?: string | null;
          title?: string;
          type?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      onboarding_states: {
        Row: {
          clinic_id: string | null;
          completed_at: string | null;
          created_at: string;
          current_step: string;
          id: string;
          metadata: Json | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          clinic_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          current_step?: string;
          id?: string;
          metadata?: Json | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          clinic_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          current_step?: string;
          id?: string;
          metadata?: Json | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'onboarding_states_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'onboarding_states_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      patient_identity_aliases: {
        Row: {
          alias: string;
          alias_type: string;
          clinic_id: string;
          created_at: string;
          customer_id: string;
          id: string;
          normalized_alias: string;
          source: string;
          updated_at: string;
        };
        Insert: {
          alias: string;
          alias_type?: string;
          clinic_id: string;
          created_at?: string;
          customer_id: string;
          id?: string;
          normalized_alias: string;
          source?: string;
          updated_at?: string;
        };
        Update: {
          alias?: string;
          alias_type?: string;
          clinic_id?: string;
          created_at?: string;
          customer_id?: string;
          id?: string;
          normalized_alias?: string;
          source?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'patient_identity_aliases_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patient_identity_aliases_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patient_identity_aliases_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_identity_aliases_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
        ];
      };
      patient_outreach_campaigns: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          message_body: string;
          name: string;
          segment_snapshot: Json;
          sent_at: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          message_body: string;
          name: string;
          segment_snapshot?: Json;
          sent_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          message_body?: string;
          name?: string;
          segment_snapshot?: Json;
          sent_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'patient_outreach_campaigns_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patient_outreach_campaigns_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      patient_outreach_recipients: {
        Row: {
          booked_reservation_id: string | null;
          campaign_id: string;
          clinic_id: string;
          created_at: string;
          customer_id: string;
          delivery_status: string;
          id: string;
          line_user_id: string;
          sent_at: string | null;
        };
        Insert: {
          booked_reservation_id?: string | null;
          campaign_id: string;
          clinic_id: string;
          created_at?: string;
          customer_id: string;
          delivery_status?: string;
          id?: string;
          line_user_id: string;
          sent_at?: string | null;
        };
        Update: {
          booked_reservation_id?: string | null;
          campaign_id?: string;
          clinic_id?: string;
          created_at?: string;
          customer_id?: string;
          delivery_status?: string;
          id?: string;
          line_user_id?: string;
          sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'patient_outreach_recipients_booked_reservation_clinic_fkey';
            columns: ['booked_reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_outreach_recipients_booked_reservation_clinic_fkey';
            columns: ['booked_reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_outreach_recipients_campaign_clinic_fkey';
            columns: ['campaign_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_outreach_campaigns';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_outreach_recipients_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_outreach_recipients_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
        ];
      };
      patient_staff_preferences: {
        Row: {
          clinic_id: string;
          customer_id: string;
          id: string;
          notification_enabled: boolean;
          registered_at: string;
          staff_id: string;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          customer_id: string;
          id?: string;
          notification_enabled?: boolean;
          registered_at?: string;
          staff_id: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          customer_id?: string;
          id?: string;
          notification_enabled?: boolean;
          registered_at?: string;
          staff_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'patient_staff_preferences_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patient_staff_preferences_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patient_staff_preferences_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_staff_preferences_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_staff_preferences_staff_clinic_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'patient_staff_preferences_staff_clinic_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
        ];
      };
      patients: {
        Row: {
          address: string | null;
          clinic_id: string | null;
          created_at: string | null;
          date_of_birth: string | null;
          gender: string | null;
          id: string;
          last_visit_date: string | null;
          name: string;
          phone_number: string | null;
          registration_date: string | null;
          updated_at: string | null;
        };
        Insert: {
          address?: string | null;
          clinic_id?: string | null;
          created_at?: string | null;
          date_of_birth?: string | null;
          gender?: string | null;
          id?: string;
          last_visit_date?: string | null;
          name: string;
          phone_number?: string | null;
          registration_date?: string | null;
          updated_at?: string | null;
        };
        Update: {
          address?: string | null;
          clinic_id?: string | null;
          created_at?: string | null;
          date_of_birth?: string | null;
          gender?: string | null;
          id?: string;
          last_visit_date?: string | null;
          name?: string;
          phone_number?: string | null;
          registration_date?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'patients_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'patients_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          clinic_id: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_active: boolean;
          language_preference: string | null;
          last_login_at: string | null;
          phone_number: string | null;
          role: string;
          timezone: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          avatar_url?: string | null;
          clinic_id?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id?: string;
          is_active?: boolean;
          language_preference?: string | null;
          last_login_at?: string | null;
          phone_number?: string | null;
          role?: string;
          timezone?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          clinic_id?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          language_preference?: string | null;
          last_login_at?: string | null;
          phone_number?: string | null;
          role?: string;
          timezone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      public_booking_requests: {
        Row: {
          clinic_id: string;
          created_at: string;
          key_digest: string;
          line_generation: string | null;
          request_digest: string;
          reservation_id: string;
          response: Json;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          key_digest: string;
          line_generation?: string | null;
          request_digest: string;
          reservation_id: string;
          response: Json;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          key_digest?: string;
          line_generation?: string | null;
          request_digest?: string;
          reservation_id?: string;
          response?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'public_booking_requests_clinic_id_line_generation_fkey';
            columns: ['clinic_id', 'line_generation'];
            isOneToOne: false;
            referencedRelation: 'clinic_line_credential_generations';
            referencedColumns: ['clinic_id', 'id'];
          },
          {
            foreignKeyName: 'public_booking_requests_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'public_booking_requests_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      registered_devices: {
        Row: {
          auto_trust_after_days: number | null;
          blocked_at: string | null;
          blocked_reason: string | null;
          clinic_id: string;
          created_at: string;
          device_fingerprint: string;
          device_info: Json;
          device_name: string | null;
          id: string;
          last_ip_address: unknown;
          last_seen_at: string;
          trust_level: string;
          trusted_at: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          auto_trust_after_days?: number | null;
          blocked_at?: string | null;
          blocked_reason?: string | null;
          clinic_id: string;
          created_at?: string;
          device_fingerprint: string;
          device_info?: Json;
          device_name?: string | null;
          id?: string;
          last_ip_address?: unknown;
          last_seen_at?: string;
          trust_level?: string;
          trusted_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          auto_trust_after_days?: number | null;
          blocked_at?: string | null;
          blocked_reason?: string | null;
          clinic_id?: string;
          created_at?: string;
          device_fingerprint?: string;
          device_info?: Json;
          device_name?: string | null;
          id?: string;
          last_ip_address?: unknown;
          last_seen_at?: string;
          trust_level?: string;
          trusted_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'registered_devices_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'registered_devices_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      reservation_acquisition_attributions: {
        Row: {
          clinic_id: string;
          jti: string;
          listing_consent_id: string;
          menu_consent_id: string;
          menu_id: string;
          priority_consent_id: string | null;
          proposal_id: string | null;
          proposal_version: string | null;
          recorded_at: string;
          reservation_id: string;
          source: string;
          surface: string;
        };
        Insert: {
          clinic_id: string;
          jti: string;
          listing_consent_id: string;
          menu_consent_id: string;
          menu_id: string;
          priority_consent_id?: string | null;
          proposal_id?: string | null;
          proposal_version?: string | null;
          recorded_at?: string;
          reservation_id: string;
          source: string;
          surface: string;
        };
        Update: {
          clinic_id?: string;
          jti?: string;
          listing_consent_id?: string;
          menu_consent_id?: string;
          menu_id?: string;
          priority_consent_id?: string | null;
          proposal_id?: string | null;
          proposal_version?: string | null;
          recorded_at?: string;
          reservation_id?: string;
          source?: string;
          surface?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reservation_acquisition_attri_listing_consent_id_clinic_id_fkey';
            columns: ['listing_consent_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listing_consents';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_acquisition_attri_menu_consent_id_clinic_id_me_fkey';
            columns: ['menu_consent_id', 'clinic_id', 'menu_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listing_consents';
            referencedColumns: ['id', 'clinic_id', 'menu_id'];
          },
          {
            foreignKeyName: 'reservation_acquisition_attri_priority_consent_id_clinic_i_fkey';
            columns: ['priority_consent_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listing_consents';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_acquisition_attributi_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_acquisition_attributi_reservation_id_clinic_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      reservation_history: {
        Row: {
          action: string;
          change_reason: string | null;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          ip_address: unknown;
          new_value: Json | null;
          old_value: Json | null;
          reservation_id: string;
          user_agent: string | null;
        };
        Insert: {
          action: string;
          change_reason?: string | null;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          ip_address?: unknown;
          new_value?: Json | null;
          old_value?: Json | null;
          reservation_id: string;
          user_agent?: string | null;
        };
        Update: {
          action?: string;
          change_reason?: string | null;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          ip_address?: unknown;
          new_value?: Json | null;
          old_value?: Json | null;
          reservation_id?: string;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reservation_history_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_history_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_history_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_history_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      reservation_notifications: {
        Row: {
          channel: string;
          clinic_id: string;
          created_at: string;
          detail: Json;
          email_outbox_id: string | null;
          id: string;
          notification_type: string;
          reservation_id: string;
          scheduled_for: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          channel?: string;
          clinic_id: string;
          created_at?: string;
          detail?: Json;
          email_outbox_id?: string | null;
          id?: string;
          notification_type: string;
          reservation_id: string;
          scheduled_for?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          channel?: string;
          clinic_id?: string;
          created_at?: string;
          detail?: Json;
          email_outbox_id?: string | null;
          id?: string;
          notification_type?: string;
          reservation_id?: string;
          scheduled_for?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reservation_notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_notifications_email_outbox_id_fkey';
            columns: ['email_outbox_id'];
            isOneToOne: false;
            referencedRelation: 'email_outbox';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_notifications_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_notifications_reservation_id_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      reservation_rewards: {
        Row: {
          clinic_id: string;
          created_at: string;
          id: string;
          metadata: Json;
          reservation_id: string;
          reward_type: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          id?: string;
          metadata?: Json;
          reservation_id: string;
          reward_type: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          id?: string;
          metadata?: Json;
          reservation_id?: string;
          reward_type?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reservation_rewards_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_rewards_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservation_rewards_reservation_clinic_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservation_rewards_reservation_clinic_fkey';
            columns: ['reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      reservations: {
        Row: {
          actual_price: number | null;
          booker_name: string | null;
          booker_phone: string | null;
          campaign_id: string | null;
          cancellation_reason: string | null;
          channel: string;
          clinic_id: string;
          confirmation_sent: boolean | null;
          confirmation_sent_at: string | null;
          created_at: string;
          created_by: string | null;
          customer_id: string;
          deleted_at: string | null;
          deleted_by: string | null;
          end_time: string;
          id: string;
          intake_responses: Json | null;
          is_deleted: boolean | null;
          is_recurring: boolean | null;
          is_staff_requested: boolean;
          menu_id: string;
          no_show_reason: string | null;
          notes: string | null;
          payment_status: string | null;
          price: number | null;
          recurrence_parent_id: string | null;
          reminder_sent: boolean | null;
          reminder_sent_at: string | null;
          reservation_group_id: string | null;
          selected_options: Json | null;
          staff_id: string;
          staff_nomination_fee: number;
          start_time: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          actual_price?: number | null;
          booker_name?: string | null;
          booker_phone?: string | null;
          campaign_id?: string | null;
          cancellation_reason?: string | null;
          channel?: string;
          clinic_id: string;
          confirmation_sent?: boolean | null;
          confirmation_sent_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          end_time: string;
          id?: string;
          intake_responses?: Json | null;
          is_deleted?: boolean | null;
          is_recurring?: boolean | null;
          is_staff_requested?: boolean;
          menu_id: string;
          no_show_reason?: string | null;
          notes?: string | null;
          payment_status?: string | null;
          price?: number | null;
          recurrence_parent_id?: string | null;
          reminder_sent?: boolean | null;
          reminder_sent_at?: string | null;
          reservation_group_id?: string | null;
          selected_options?: Json | null;
          staff_id: string;
          staff_nomination_fee?: number;
          start_time: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          actual_price?: number | null;
          booker_name?: string | null;
          booker_phone?: string | null;
          campaign_id?: string | null;
          cancellation_reason?: string | null;
          channel?: string;
          clinic_id?: string;
          confirmation_sent?: boolean | null;
          confirmation_sent_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          end_time?: string;
          id?: string;
          intake_responses?: Json | null;
          is_deleted?: boolean | null;
          is_recurring?: boolean | null;
          is_staff_requested?: boolean;
          menu_id?: string;
          no_show_reason?: string | null;
          notes?: string | null;
          payment_status?: string | null;
          price?: number | null;
          recurrence_parent_id?: string | null;
          reminder_sent?: boolean | null;
          reminder_sent_at?: string | null;
          reservation_group_id?: string | null;
          selected_options?: Json | null;
          staff_id?: string;
          staff_nomination_fee?: number;
          start_time?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reservations_campaign_clinic_fkey';
            columns: ['campaign_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_outreach_campaigns';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_menu_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_staff_id_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_staff_id_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
        ];
      };
      resources: {
        Row: {
          clinic_id: string;
          color: string | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          deleted_by: string | null;
          display_order: number | null;
          email: string | null;
          id: string;
          is_active: boolean | null;
          is_bookable: boolean | null;
          is_deleted: boolean | null;
          max_concurrent: number | null;
          name: string;
          nomination_fee: number;
          phone: string | null;
          qualifications: string[] | null;
          specialties: string[] | null;
          staff_code: string | null;
          supported_menus: string[] | null;
          type: string;
          updated_at: string;
          working_hours: Json;
        };
        Insert: {
          clinic_id: string;
          color?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          display_order?: number | null;
          email?: string | null;
          id?: string;
          is_active?: boolean | null;
          is_bookable?: boolean | null;
          is_deleted?: boolean | null;
          max_concurrent?: number | null;
          name: string;
          nomination_fee?: number;
          phone?: string | null;
          qualifications?: string[] | null;
          specialties?: string[] | null;
          staff_code?: string | null;
          supported_menus?: string[] | null;
          type: string;
          updated_at?: string;
          working_hours?: Json;
        };
        Update: {
          clinic_id?: string;
          color?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          deleted_by?: string | null;
          display_order?: number | null;
          email?: string | null;
          id?: string;
          is_active?: boolean | null;
          is_bookable?: boolean | null;
          is_deleted?: boolean | null;
          max_concurrent?: number | null;
          name?: string;
          nomination_fee?: number;
          phone?: string | null;
          qualifications?: string[] | null;
          specialties?: string[] | null;
          staff_code?: string | null;
          supported_menus?: string[] | null;
          type?: string;
          updated_at?: string;
          working_hours?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'resources_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'resources_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      revenue_contexts: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          is_analysis_target: boolean;
          is_insurance_related: boolean;
          is_selectable: boolean;
          name: string;
          rollup_category: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          is_analysis_target?: boolean;
          is_insurance_related?: boolean;
          is_selectable?: boolean;
          name: string;
          rollup_category: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          is_analysis_target?: boolean;
          is_insurance_related?: boolean;
          is_selectable?: boolean;
          name?: string;
          rollup_category?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      revenue_estimate_lines: {
        Row: {
          amount_role: string | null;
          clinic_id: string;
          created_at: string;
          fee_item_code: string | null;
          id: string;
          insurance_fee_item_id: string | null;
          label: string;
          line_type: string;
          quantity: number;
          revenue_estimate_id: string;
          schedule_code: string | null;
          sort_order: number;
          source_snapshot_hash: string | null;
          total_amount: number;
          unit_amount: number;
        };
        Insert: {
          amount_role?: string | null;
          clinic_id: string;
          created_at?: string;
          fee_item_code?: string | null;
          id?: string;
          insurance_fee_item_id?: string | null;
          label: string;
          line_type: string;
          quantity?: number;
          revenue_estimate_id: string;
          schedule_code?: string | null;
          sort_order?: number;
          source_snapshot_hash?: string | null;
          total_amount?: number;
          unit_amount?: number;
        };
        Update: {
          amount_role?: string | null;
          clinic_id?: string;
          created_at?: string;
          fee_item_code?: string | null;
          id?: string;
          insurance_fee_item_id?: string | null;
          label?: string;
          line_type?: string;
          quantity?: number;
          revenue_estimate_id?: string;
          schedule_code?: string | null;
          sort_order?: number;
          source_snapshot_hash?: string | null;
          total_amount?: number;
          unit_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'revenue_estimate_lines_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_estimate_id_fkey';
            columns: ['revenue_estimate_id'];
            isOneToOne: false;
            referencedRelation: 'revenue_estimates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_fee_item_id_fkey';
            columns: ['insurance_fee_item_id'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_schedule_code_fkey';
            columns: ['schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_schedule_item_fkey';
            columns: ['schedule_code', 'fee_item_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_items';
            referencedColumns: ['schedule_code', 'item_code'];
          },
          {
            foreignKeyName: 'revenue_estimate_lines_source_snapshot_hash_fkey';
            columns: ['source_snapshot_hash'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_source_snapshots';
            referencedColumns: ['content_hash'];
          },
        ];
      };
      revenue_estimate_overrides: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          override_amount: number;
          override_reason_code: string | null;
          previous_amount: number | null;
          reason: string;
          revenue_estimate_id: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          override_amount: number;
          override_reason_code?: string | null;
          previous_amount?: number | null;
          reason: string;
          revenue_estimate_id: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          override_amount?: number;
          override_reason_code?: string | null;
          previous_amount?: number | null;
          reason?: string;
          revenue_estimate_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'revenue_estimate_overrides_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_overrides_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_overrides_estimate_id_fkey';
            columns: ['revenue_estimate_id'];
            isOneToOne: false;
            referencedRelation: 'revenue_estimates';
            referencedColumns: ['id'];
          },
        ];
      };
      revenue_estimate_warnings: {
        Row: {
          clinic_id: string;
          created_at: string;
          id: string;
          message: string;
          revenue_estimate_id: string;
          severity: string;
          warning_code: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          id?: string;
          message: string;
          revenue_estimate_id: string;
          severity?: string;
          warning_code: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          id?: string;
          message?: string;
          revenue_estimate_id?: string;
          severity?: string;
          warning_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'revenue_estimate_warnings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_warnings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimate_warnings_estimate_id_fkey';
            columns: ['revenue_estimate_id'];
            isOneToOne: false;
            referencedRelation: 'revenue_estimates';
            referencedColumns: ['id'];
          },
        ];
      };
      revenue_estimates: {
        Row: {
          calculated_at: string | null;
          calculation_version: string;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          daily_report_item_id: string;
          disclaimer: string;
          estimate_status: string;
          estimated_total: number;
          id: string;
          revenue_context_code: string;
          source_snapshot_hash: string | null;
          updated_at: string;
          updated_by: string | null;
          used_schedule_code: string | null;
        };
        Insert: {
          calculated_at?: string | null;
          calculation_version?: string;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          daily_report_item_id: string;
          disclaimer?: string;
          estimate_status?: string;
          estimated_total?: number;
          id?: string;
          revenue_context_code: string;
          source_snapshot_hash?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          used_schedule_code?: string | null;
        };
        Update: {
          calculated_at?: string | null;
          calculation_version?: string;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          daily_report_item_id?: string;
          disclaimer?: string;
          estimate_status?: string;
          estimated_total?: number;
          id?: string;
          revenue_context_code?: string;
          source_snapshot_hash?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          used_schedule_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'revenue_estimates_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimates_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimates_context_fkey';
            columns: ['revenue_context_code'];
            isOneToOne: false;
            referencedRelation: 'revenue_contexts';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'revenue_estimates_item_id_fkey';
            columns: ['daily_report_item_id'];
            isOneToOne: true;
            referencedRelation: 'daily_report_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenue_estimates_source_snapshot_hash_fkey';
            columns: ['source_snapshot_hash'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_source_snapshots';
            referencedColumns: ['content_hash'];
          },
          {
            foreignKeyName: 'revenue_estimates_used_schedule_code_fkey';
            columns: ['used_schedule_code'];
            isOneToOne: false;
            referencedRelation: 'insurance_fee_schedules';
            referencedColumns: ['schedule_code'];
          },
        ];
      };
      revenues: {
        Row: {
          amount: number;
          category_id: string | null;
          clinic_id: string | null;
          created_at: string | null;
          id: string;
          insurance_revenue: number | null;
          menu_id: string | null;
          patient_id: string | null;
          patient_type_id: string | null;
          payment_method_id: string | null;
          private_revenue: number | null;
          revenue_date: string;
          treatment_menu_id: string | null;
          updated_at: string | null;
          visit_id: string | null;
        };
        Insert: {
          amount: number;
          category_id?: string | null;
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          insurance_revenue?: number | null;
          menu_id?: string | null;
          patient_id?: string | null;
          patient_type_id?: string | null;
          payment_method_id?: string | null;
          private_revenue?: number | null;
          revenue_date: string;
          treatment_menu_id?: string | null;
          updated_at?: string | null;
          visit_id?: string | null;
        };
        Update: {
          amount?: number;
          category_id?: string | null;
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          insurance_revenue?: number | null;
          menu_id?: string | null;
          patient_id?: string | null;
          patient_type_id?: string | null;
          payment_method_id?: string | null;
          private_revenue?: number | null;
          revenue_date?: string;
          treatment_menu_id?: string | null;
          updated_at?: string | null;
          visit_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'revenues_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'master_categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_menu_id_fkey';
            columns: ['menu_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_patient_id_fkey';
            columns: ['patient_id'];
            isOneToOne: false;
            referencedRelation: 'patients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_patient_type_id_fkey';
            columns: ['patient_type_id'];
            isOneToOne: false;
            referencedRelation: 'master_patient_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_payment_method_id_fkey';
            columns: ['payment_method_id'];
            isOneToOne: false;
            referencedRelation: 'master_payment_methods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'revenues_visit_id_fkey';
            columns: ['visit_id'];
            isOneToOne: false;
            referencedRelation: 'visits';
            referencedColumns: ['id'];
          },
        ];
      };
      security_alerts: {
        Row: {
          client_ip: unknown;
          clinic_id: string | null;
          created_at: string | null;
          details: Json | null;
          id: string;
          message: string;
          resolved_at: string | null;
          resolved_by: string | null;
          severity: string;
          source: string | null;
          status: string | null;
          title: string;
          type: string;
          updated_at: string | null;
          user_agent: string | null;
        };
        Insert: {
          client_ip?: unknown;
          clinic_id?: string | null;
          created_at?: string | null;
          details?: Json | null;
          id?: string;
          message: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity: string;
          source?: string | null;
          status?: string | null;
          title: string;
          type: string;
          updated_at?: string | null;
          user_agent?: string | null;
        };
        Update: {
          client_ip?: unknown;
          clinic_id?: string | null;
          created_at?: string | null;
          details?: Json | null;
          id?: string;
          message?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity?: string;
          source?: string | null;
          status?: string | null;
          title?: string;
          type?: string;
          updated_at?: string | null;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'security_alerts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'security_alerts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      security_events: {
        Row: {
          actions_taken: Json | null;
          assigned_to: string | null;
          clinic_id: string | null;
          correlation_id: string | null;
          created_at: string;
          event_category: string;
          event_data: Json;
          event_description: string;
          event_type: string;
          geolocation: Json | null;
          id: string;
          ip_address: unknown;
          resolution_notes: string | null;
          resolved_at: string | null;
          session_id: string | null;
          severity_level: string;
          source_component: string | null;
          status: string;
          updated_at: string | null;
          user_agent: string | null;
          user_id: string | null;
        };
        Insert: {
          actions_taken?: Json | null;
          assigned_to?: string | null;
          clinic_id?: string | null;
          correlation_id?: string | null;
          created_at?: string;
          event_category: string;
          event_data?: Json;
          event_description: string;
          event_type: string;
          geolocation?: Json | null;
          id?: string;
          ip_address?: unknown;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          session_id?: string | null;
          severity_level?: string;
          source_component?: string | null;
          status?: string;
          updated_at?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          actions_taken?: Json | null;
          assigned_to?: string | null;
          clinic_id?: string | null;
          correlation_id?: string | null;
          created_at?: string;
          event_category?: string;
          event_data?: Json;
          event_description?: string;
          event_type?: string;
          geolocation?: Json | null;
          id?: string;
          ip_address?: unknown;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          session_id?: string | null;
          severity_level?: string;
          source_component?: string | null;
          status?: string;
          updated_at?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'security_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'security_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'security_events_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'user_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_policies: {
        Row: {
          allowed_ip_ranges: unknown[] | null;
          block_concurrent_different_ips: boolean;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          effective_from: string;
          effective_until: string | null;
          id: string;
          is_active: boolean;
          max_concurrent_sessions: number;
          max_devices_per_user: number;
          max_idle_minutes: number;
          max_session_hours: number;
          notify_new_device_login: boolean;
          notify_suspicious_activity: boolean;
          remember_device_days: number;
          require_device_registration: boolean;
          require_ip_whitelist: boolean;
          role: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          allowed_ip_ranges?: unknown[] | null;
          block_concurrent_different_ips?: boolean;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          effective_from?: string;
          effective_until?: string | null;
          id?: string;
          is_active?: boolean;
          max_concurrent_sessions?: number;
          max_devices_per_user?: number;
          max_idle_minutes?: number;
          max_session_hours?: number;
          notify_new_device_login?: boolean;
          notify_suspicious_activity?: boolean;
          remember_device_days?: number;
          require_device_registration?: boolean;
          require_ip_whitelist?: boolean;
          role?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          allowed_ip_ranges?: unknown[] | null;
          block_concurrent_different_ips?: boolean;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          effective_from?: string;
          effective_until?: string | null;
          id?: string;
          is_active?: boolean;
          max_concurrent_sessions?: number;
          max_devices_per_user?: number;
          max_idle_minutes?: number;
          max_session_hours?: number;
          notify_new_device_login?: boolean;
          notify_suspicious_activity?: boolean;
          remember_device_days?: number;
          require_device_registration?: boolean;
          require_ip_whitelist?: boolean;
          role?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'session_policies_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'session_policies_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      shift_request_audit_logs: {
        Row: {
          action: string;
          actor_role: string;
          actor_user_id: string;
          after_data: Json | null;
          before_data: Json | null;
          clinic_id: string;
          created_at: string;
          id: string;
          period_id: string | null;
          request_id: string | null;
        };
        Insert: {
          action: string;
          actor_role: string;
          actor_user_id: string;
          after_data?: Json | null;
          before_data?: Json | null;
          clinic_id: string;
          created_at?: string;
          id?: string;
          period_id?: string | null;
          request_id?: string | null;
        };
        Update: {
          action?: string;
          actor_role?: string;
          actor_user_id?: string;
          after_data?: Json | null;
          before_data?: Json | null;
          clinic_id?: string;
          created_at?: string;
          id?: string;
          period_id?: string | null;
          request_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'shift_request_audit_logs_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_request_audit_logs_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_request_audit_logs_period_id_fkey';
            columns: ['period_id'];
            isOneToOne: false;
            referencedRelation: 'shift_request_periods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_request_audit_logs_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'shift_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      shift_request_periods: {
        Row: {
          clinic_id: string;
          created_at: string;
          created_by: string;
          id: string;
          period_end: string;
          period_start: string;
          status: string;
          submission_deadline: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          created_by: string;
          id?: string;
          period_end: string;
          period_start: string;
          status?: string;
          submission_deadline: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          period_end?: string;
          period_start?: string;
          status?: string;
          submission_deadline?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shift_request_periods_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_request_periods_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      shift_requests: {
        Row: {
          clinic_id: string;
          converted_shift_id: string | null;
          created_at: string;
          end_time: string;
          id: string;
          note: string | null;
          period_id: string;
          priority: number;
          rejection_reason: string | null;
          request_type: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          staff_id: string;
          start_time: string;
          status: string;
          submitted_by: string;
          submitted_for_role: string;
          updated_at: string;
        };
        Insert: {
          clinic_id: string;
          converted_shift_id?: string | null;
          created_at?: string;
          end_time: string;
          id?: string;
          note?: string | null;
          period_id: string;
          priority?: number;
          rejection_reason?: string | null;
          request_type: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          staff_id: string;
          start_time: string;
          status?: string;
          submitted_by: string;
          submitted_for_role: string;
          updated_at?: string;
        };
        Update: {
          clinic_id?: string;
          converted_shift_id?: string | null;
          created_at?: string;
          end_time?: string;
          id?: string;
          note?: string | null;
          period_id?: string;
          priority?: number;
          rejection_reason?: string | null;
          request_type?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          staff_id?: string;
          start_time?: string;
          status?: string;
          submitted_by?: string;
          submitted_for_role?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shift_requests_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_requests_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_requests_converted_shift_id_fkey';
            columns: ['converted_shift_id'];
            isOneToOne: false;
            referencedRelation: 'staff_shifts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_requests_period_id_fkey';
            columns: ['period_id'];
            isOneToOne: false;
            referencedRelation: 'shift_request_periods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_requests_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shift_requests_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id'];
          },
        ];
      };
      staff: {
        Row: {
          clinic_id: string | null;
          created_at: string | null;
          email: string;
          hire_date: string | null;
          id: string;
          is_therapist: boolean | null;
          name: string;
          password_hash: string;
          role: string;
          updated_at: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string | null;
          email: string;
          hire_date?: string | null;
          id?: string;
          is_therapist?: boolean | null;
          name: string;
          password_hash: string;
          role: string;
          updated_at?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string | null;
          email?: string;
          hire_date?: string | null;
          id?: string;
          is_therapist?: boolean | null;
          name?: string;
          password_hash?: string;
          role?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_availability_events: {
        Row: {
          available_datetime: string;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          reward_type: string;
          staff_id: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          available_datetime: string;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          reward_type?: string;
          staff_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          available_datetime?: string;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          reward_type?: string;
          staff_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_availability_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_availability_events_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_availability_events_staff_clinic_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_events_staff_clinic_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
        ];
      };
      staff_availability_notifications: {
        Row: {
          availability_event_id: string;
          booked_at: string | null;
          booked_reservation_id: string | null;
          clinic_id: string;
          created_at: string;
          customer_id: string;
          id: string;
          line_outbox_id: string | null;
          line_user_id: string;
          sent_at: string | null;
          status: string;
        };
        Insert: {
          availability_event_id: string;
          booked_at?: string | null;
          booked_reservation_id?: string | null;
          clinic_id: string;
          created_at?: string;
          customer_id: string;
          id?: string;
          line_outbox_id?: string | null;
          line_user_id: string;
          sent_at?: string | null;
          status?: string;
        };
        Update: {
          availability_event_id?: string;
          booked_at?: string | null;
          booked_reservation_id?: string | null;
          clinic_id?: string;
          created_at?: string;
          customer_id?: string;
          id?: string;
          line_outbox_id?: string | null;
          line_user_id?: string;
          sent_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_availability_notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_customer_clinic_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_event_clinic_fkey';
            columns: ['availability_event_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_availability_events';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_outbox_clinic_fkey';
            columns: ['line_outbox_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'line_message_outbox';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_reservation_clinic_fkey';
            columns: ['booked_reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservation_list_view';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'staff_availability_notifications_reservation_clinic_fkey';
            columns: ['booked_reservation_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'reservations';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      staff_clinic_memberships: {
        Row: {
          can_help: boolean;
          clinic_id: string;
          created_at: string;
          id: string;
          membership_type: string;
          priority: number;
          resource_id: string | null;
          staff_profile_id: string;
          updated_at: string;
        };
        Insert: {
          can_help?: boolean;
          clinic_id: string;
          created_at?: string;
          id?: string;
          membership_type?: string;
          priority?: number;
          resource_id?: string | null;
          staff_profile_id: string;
          updated_at?: string;
        };
        Update: {
          can_help?: boolean;
          clinic_id?: string;
          created_at?: string;
          id?: string;
          membership_type?: string;
          priority?: number;
          resource_id?: string | null;
          staff_profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_clinic_memberships_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_clinic_memberships_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_clinic_memberships_resource_id_fkey';
            columns: ['resource_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_clinic_memberships_resource_id_fkey';
            columns: ['resource_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id'];
          },
          {
            foreignKeyName: 'staff_clinic_memberships_staff_profile_id_fkey';
            columns: ['staff_profile_id'];
            isOneToOne: false;
            referencedRelation: 'staff_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          clinic_id: string;
          created_at: string;
          created_by: string;
          email: string;
          expires_at: string;
          id: string;
          role: string;
          token: string;
          updated_at: string;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          clinic_id: string;
          created_at?: string;
          created_by: string;
          email: string;
          expires_at?: string;
          id?: string;
          role?: string;
          token?: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          clinic_id?: string;
          created_at?: string;
          created_by?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          role?: string;
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_invites_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_invites_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_performance: {
        Row: {
          clinic_id: string | null;
          created_at: string | null;
          id: string;
          notes: string | null;
          patient_count: number | null;
          performance_date: string;
          revenue_generated: number | null;
          satisfaction_score: number | null;
          staff_id: string | null;
          updated_at: string | null;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          patient_count?: number | null;
          performance_date: string;
          revenue_generated?: number | null;
          satisfaction_score?: number | null;
          staff_id?: string | null;
          updated_at?: string | null;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          patient_count?: number | null;
          performance_date?: string;
          revenue_generated?: number | null;
          satisfaction_score?: number | null;
          staff_id?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_performance_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_performance_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_performance_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_preferences: {
        Row: {
          clinic_id: string;
          created_at: string;
          id: string;
          is_active: boolean | null;
          preference_text: string;
          preference_type: string | null;
          priority: number | null;
          staff_id: string;
          updated_at: string;
          valid_from: string | null;
          valid_until: string | null;
        };
        Insert: {
          clinic_id: string;
          created_at?: string;
          id?: string;
          is_active?: boolean | null;
          preference_text: string;
          preference_type?: string | null;
          priority?: number | null;
          staff_id: string;
          updated_at?: string;
          valid_from?: string | null;
          valid_until?: string | null;
        };
        Update: {
          clinic_id?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean | null;
          preference_text?: string;
          preference_type?: string | null;
          priority?: number | null;
          staff_id?: string;
          updated_at?: string;
          valid_from?: string | null;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_preferences_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_preferences_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_preferences_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_preferences_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id'];
          },
        ];
      };
      staff_profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          is_active: boolean;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          display_name: string;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      staff_shifts: {
        Row: {
          assignment_type: string;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          end_time: string;
          home_clinic_id: string | null;
          id: string;
          notes: string | null;
          source_shift_request_id: string | null;
          staff_id: string;
          staff_profile_id: string | null;
          start_time: string;
          status: string;
          time_preset: string | null;
          updated_at: string;
        };
        Insert: {
          assignment_type?: string;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          end_time: string;
          home_clinic_id?: string | null;
          id?: string;
          notes?: string | null;
          source_shift_request_id?: string | null;
          staff_id: string;
          staff_profile_id?: string | null;
          start_time: string;
          status?: string;
          time_preset?: string | null;
          updated_at?: string;
        };
        Update: {
          assignment_type?: string;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          end_time?: string;
          home_clinic_id?: string | null;
          id?: string;
          notes?: string | null;
          source_shift_request_id?: string | null;
          staff_id?: string;
          staff_profile_id?: string | null;
          start_time?: string;
          status?: string;
          time_preset?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_shifts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_home_clinic_id_fkey';
            columns: ['home_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_home_clinic_id_fkey';
            columns: ['home_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_source_shift_request_id_fkey';
            columns: ['source_shift_request_id'];
            isOneToOne: false;
            referencedRelation: 'shift_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_shifts_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id'];
          },
          {
            foreignKeyName: 'staff_shifts_staff_profile_id_fkey';
            columns: ['staff_profile_id'];
            isOneToOne: false;
            referencedRelation: 'staff_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      stripe_webhook_events: {
        Row: {
          created_at: string;
          event_type: string;
          id: string;
          livemode: boolean;
          payload: Json;
          processed_at: string | null;
          processing_error: string | null;
          processing_status: string;
          related_org_root_clinic_id: string | null;
          related_stripe_subscription_id: string | null;
          retryable: boolean;
          stripe_created_at: string | null;
          stripe_event_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          event_type: string;
          id?: string;
          livemode: boolean;
          payload: Json;
          processed_at?: string | null;
          processing_error?: string | null;
          processing_status?: string;
          related_org_root_clinic_id?: string | null;
          related_stripe_subscription_id?: string | null;
          retryable?: boolean;
          stripe_created_at?: string | null;
          stripe_event_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: string;
          livemode?: boolean;
          payload?: Json;
          processed_at?: string | null;
          processing_error?: string | null;
          processing_status?: string;
          related_org_root_clinic_id?: string | null;
          related_stripe_subscription_id?: string | null;
          retryable?: boolean;
          stripe_created_at?: string | null;
          stripe_event_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stripe_webhook_events_related_org_root_clinic_id_fkey';
            columns: ['related_org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stripe_webhook_events_related_org_root_clinic_id_fkey';
            columns: ['related_org_root_clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      subscriptions: {
        Row: {
          billing_state: string;
          cancel_at_period_end: boolean;
          canceled_at: string | null;
          checkout_expires_at: string | null;
          checkout_plan_code: string | null;
          checkout_started_at: string | null;
          created_at: string;
          current_period_end: string | null;
          current_period_start: string | null;
          ended_at: string | null;
          grace_until: string | null;
          id: string;
          included_store_quantity: number;
          last_stripe_event_created: string | null;
          last_stripe_event_id: string | null;
          last_synced_at: string | null;
          metadata: Json;
          org_root_clinic_id: string;
          paid_extra_store_quantity: number;
          past_due_since: string | null;
          plan_code: string;
          stripe_checkout_session_id: string | null;
          stripe_customer_id: string | null;
          stripe_group_base_subscription_item_id: string | null;
          stripe_single_subscription_item_id: string | null;
          stripe_status: string;
          stripe_store_subscription_item_id: string | null;
          stripe_subscription_id: string | null;
          trial_consumed: boolean;
          trial_end: string | null;
          updated_at: string;
        };
        Insert: {
          billing_state?: string;
          cancel_at_period_end?: boolean;
          canceled_at?: string | null;
          checkout_expires_at?: string | null;
          checkout_plan_code?: string | null;
          checkout_started_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          ended_at?: string | null;
          grace_until?: string | null;
          id?: string;
          included_store_quantity?: number;
          last_stripe_event_created?: string | null;
          last_stripe_event_id?: string | null;
          last_synced_at?: string | null;
          metadata?: Json;
          org_root_clinic_id: string;
          paid_extra_store_quantity?: number;
          past_due_since?: string | null;
          plan_code: string;
          stripe_checkout_session_id?: string | null;
          stripe_customer_id?: string | null;
          stripe_group_base_subscription_item_id?: string | null;
          stripe_single_subscription_item_id?: string | null;
          stripe_status?: string;
          stripe_store_subscription_item_id?: string | null;
          stripe_subscription_id?: string | null;
          trial_consumed?: boolean;
          trial_end?: string | null;
          updated_at?: string;
        };
        Update: {
          billing_state?: string;
          cancel_at_period_end?: boolean;
          canceled_at?: string | null;
          checkout_expires_at?: string | null;
          checkout_plan_code?: string | null;
          checkout_started_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          ended_at?: string | null;
          grace_until?: string | null;
          id?: string;
          included_store_quantity?: number;
          last_stripe_event_created?: string | null;
          last_stripe_event_id?: string | null;
          last_synced_at?: string | null;
          metadata?: Json;
          org_root_clinic_id?: string;
          paid_extra_store_quantity?: number;
          past_due_since?: string | null;
          plan_code?: string;
          stripe_checkout_session_id?: string | null;
          stripe_customer_id?: string | null;
          stripe_group_base_subscription_item_id?: string | null;
          stripe_single_subscription_item_id?: string | null;
          stripe_status?: string;
          stripe_store_subscription_item_id?: string | null;
          stripe_subscription_id?: string | null;
          trial_consumed?: boolean;
          trial_end?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'subscriptions_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subscriptions_org_root_clinic_id_fkey';
            columns: ['org_root_clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      treatment_menu_records: {
        Row: {
          created_at: string;
          duration_minutes: number | null;
          id: string;
          insurance_coverage_amount: number | null;
          insurance_points: number | null;
          menu_id: string;
          notes: string | null;
          patient_payment_amount: number | null;
          performed_by: string | null;
          quantity: number;
          total_price: number;
          treatment_id: string;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          duration_minutes?: number | null;
          id?: string;
          insurance_coverage_amount?: number | null;
          insurance_points?: number | null;
          menu_id: string;
          notes?: string | null;
          patient_payment_amount?: number | null;
          performed_by?: string | null;
          quantity?: number;
          total_price: number;
          treatment_id: string;
          unit_price: number;
        };
        Update: {
          created_at?: string;
          duration_minutes?: number | null;
          id?: string;
          insurance_coverage_amount?: number | null;
          insurance_points?: number | null;
          menu_id?: string;
          notes?: string | null;
          patient_payment_amount?: number | null;
          performed_by?: string | null;
          quantity?: number;
          total_price?: number;
          treatment_id?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'treatment_menu_records_menu_id_fkey';
            columns: ['menu_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatment_menu_records_performed_by_fkey';
            columns: ['performed_by'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatment_menu_records_treatment_id_fkey';
            columns: ['treatment_id'];
            isOneToOne: false;
            referencedRelation: 'treatments';
            referencedColumns: ['id'];
          },
        ];
      };
      treatments: {
        Row: {
          appointment_id: string | null;
          clinic_id: string;
          created_at: string;
          end_time: string | null;
          id: string;
          patient_id: string;
          primary_staff_id: string;
          start_time: string;
          status: string;
          treatment_date: string;
          updated_at: string;
        };
        Insert: {
          appointment_id?: string | null;
          clinic_id: string;
          created_at?: string;
          end_time?: string | null;
          id?: string;
          patient_id: string;
          primary_staff_id: string;
          start_time: string;
          status?: string;
          treatment_date: string;
          updated_at?: string;
        };
        Update: {
          appointment_id?: string | null;
          clinic_id?: string;
          created_at?: string;
          end_time?: string | null;
          id?: string;
          patient_id?: string;
          primary_staff_id?: string;
          start_time?: string;
          status?: string;
          treatment_date?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'treatments_appointment_id_fkey';
            columns: ['appointment_id'];
            isOneToOne: true;
            referencedRelation: 'appointments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatments_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatments_patient_id_fkey';
            columns: ['patient_id'];
            isOneToOne: false;
            referencedRelation: 'patients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'treatments_primary_staff_id_fkey';
            columns: ['primary_staff_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      user_mfa_settings: {
        Row: {
          backup_codes: Json | null;
          backup_codes_regenerated_at: string | null;
          clinic_id: string;
          created_at: string;
          disabled_at: string | null;
          disabled_by: string | null;
          id: string;
          is_enabled: boolean;
          last_used_at: string | null;
          secret_key: string;
          setup_completed_at: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          backup_codes?: Json | null;
          backup_codes_regenerated_at?: string | null;
          clinic_id: string;
          created_at?: string;
          disabled_at?: string | null;
          disabled_by?: string | null;
          id?: string;
          is_enabled?: boolean;
          last_used_at?: string | null;
          secret_key: string;
          setup_completed_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          backup_codes?: Json | null;
          backup_codes_regenerated_at?: string | null;
          clinic_id?: string;
          created_at?: string;
          disabled_at?: string | null;
          disabled_by?: string | null;
          id?: string;
          is_enabled?: boolean;
          last_used_at?: string | null;
          secret_key?: string;
          setup_completed_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_mfa_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_mfa_clinic';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      user_permissions: {
        Row: {
          clinic_id: string | null;
          created_at: string | null;
          hashed_password: string;
          id: string;
          last_login_at: string | null;
          role: string;
          staff_id: string | null;
          updated_at: string | null;
          username: string;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string | null;
          hashed_password: string;
          id?: string;
          last_login_at?: string | null;
          role: string;
          staff_id?: string | null;
          updated_at?: string | null;
          username: string;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string | null;
          hashed_password?: string;
          id?: string;
          last_login_at?: string | null;
          role?: string;
          staff_id?: string | null;
          updated_at?: string | null;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_permissions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_permissions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_permissions_staff_id_fkey';
            columns: ['staff_id'];
            isOneToOne: true;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      user_sessions: {
        Row: {
          absolute_timeout_at: string | null;
          clinic_id: string;
          created_at: string;
          created_by: string | null;
          device_info: Json;
          expires_at: string;
          geolocation: Json | null;
          id: string;
          idle_timeout_at: string | null;
          ip_address: unknown;
          is_active: boolean;
          is_revoked: boolean;
          last_activity: string;
          max_idle_minutes: number;
          max_session_hours: number;
          refresh_token_id: string | null;
          remember_device: boolean;
          revoked_at: string | null;
          revoked_by: string | null;
          revoked_reason: string | null;
          session_token: string;
          updated_at: string;
          user_agent: string | null;
          user_id: string;
        };
        Insert: {
          absolute_timeout_at?: string | null;
          clinic_id: string;
          created_at?: string;
          created_by?: string | null;
          device_info?: Json;
          expires_at: string;
          geolocation?: Json | null;
          id?: string;
          idle_timeout_at?: string | null;
          ip_address?: unknown;
          is_active?: boolean;
          is_revoked?: boolean;
          last_activity?: string;
          max_idle_minutes?: number;
          max_session_hours?: number;
          refresh_token_id?: string | null;
          remember_device?: boolean;
          revoked_at?: string | null;
          revoked_by?: string | null;
          revoked_reason?: string | null;
          session_token: string;
          updated_at?: string;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          absolute_timeout_at?: string | null;
          clinic_id?: string;
          created_at?: string;
          created_by?: string | null;
          device_info?: Json;
          expires_at?: string;
          geolocation?: Json | null;
          id?: string;
          idle_timeout_at?: string | null;
          ip_address?: unknown;
          is_active?: boolean;
          is_revoked?: boolean;
          last_activity?: string;
          max_idle_minutes?: number;
          max_session_hours?: number;
          refresh_token_id?: string | null;
          remember_device?: boolean;
          revoked_at?: string | null;
          revoked_by?: string | null;
          revoked_reason?: string | null;
          session_token?: string;
          updated_at?: string;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_sessions_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      visit_stage_definitions: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          is_active: boolean;
          name: string;
          ordinal: number;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          is_active?: boolean;
          name: string;
          ordinal: number;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          is_active?: boolean;
          name?: string;
          ordinal?: number;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      visits: {
        Row: {
          clinic_id: string | null;
          created_at: string | null;
          id: string;
          notes: string | null;
          patient_id: string | null;
          therapist_id: string | null;
          updated_at: string | null;
          visit_date: string;
        };
        Insert: {
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          patient_id?: string | null;
          therapist_id?: string | null;
          updated_at?: string | null;
          visit_date: string;
        };
        Update: {
          clinic_id?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          patient_id?: string | null;
          therapist_id?: string | null;
          updated_at?: string | null;
          visit_date?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'visits_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'visits_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'visits_patient_id_fkey';
            columns: ['patient_id'];
            isOneToOne: false;
            referencedRelation: 'patients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'visits_therapist_id_fkey';
            columns: ['therapist_id'];
            isOneToOne: false;
            referencedRelation: 'staff';
            referencedColumns: ['id'];
          },
        ];
      };
      yoi_salon_listing_consents: {
        Row: {
          clinic_id: string;
          evidence_id: string;
          granted_at: string;
          id: string;
          menu_id: string | null;
          owner_id: string;
          public_label: string | null;
          purpose: string;
          revoked_at: string | null;
          terms_version: string;
        };
        Insert: {
          clinic_id: string;
          evidence_id: string;
          granted_at: string;
          id?: string;
          menu_id?: string | null;
          owner_id: string;
          public_label?: string | null;
          purpose: string;
          revoked_at?: string | null;
          terms_version: string;
        };
        Update: {
          clinic_id?: string;
          evidence_id?: string;
          granted_at?: string;
          id?: string;
          menu_id?: string | null;
          owner_id?: string;
          public_label?: string | null;
          purpose?: string;
          revoked_at?: string | null;
          terms_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'yoi_salon_listing_consents_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listings';
            referencedColumns: ['clinic_id'];
          },
          {
            foreignKeyName: 'yoi_salon_listing_consents_menu_id_clinic_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      yoi_salon_listing_menus: {
        Row: {
          clinic_id: string;
          consent_id: string;
          menu_id: string;
          published: boolean;
        };
        Insert: {
          clinic_id: string;
          consent_id: string;
          menu_id: string;
          published?: boolean;
        };
        Update: {
          clinic_id?: string;
          consent_id?: string;
          menu_id?: string;
          published?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'yoi_salon_listing_menus_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listings';
            referencedColumns: ['clinic_id'];
          },
          {
            foreignKeyName: 'yoi_salon_listing_menus_consent_id_clinic_id_menu_id_fkey';
            columns: ['consent_id', 'clinic_id', 'menu_id'];
            isOneToOne: false;
            referencedRelation: 'yoi_salon_listing_consents';
            referencedColumns: ['id', 'clinic_id', 'menu_id'];
          },
          {
            foreignKeyName: 'yoi_salon_listing_menus_menu_id_clinic_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
        ];
      };
      yoi_salon_listings: {
        Row: {
          booking_enabled: boolean;
          clinic_id: string;
          display_policy: string;
          owner_evidence_id: string;
          published: boolean;
          verified_at: string;
          verified_owner_id: string;
        };
        Insert: {
          booking_enabled?: boolean;
          clinic_id: string;
          display_policy: string;
          owner_evidence_id: string;
          published?: boolean;
          verified_at: string;
          verified_owner_id: string;
        };
        Update: {
          booking_enabled?: boolean;
          clinic_id?: string;
          display_policy?: string;
          owner_evidence_id?: string;
          published?: boolean;
          verified_at?: string;
          verified_owner_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'yoi_salon_listings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'yoi_salon_listings_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: true;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      clinic_hierarchy: {
        Row: {
          child_count: number | null;
          clinic_type: string | null;
          id: string | null;
          name: string | null;
          parent_id: string | null;
          parent_name: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clinics_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clinics_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_report_revenue_breakdown_summary: {
        Row: {
          amount_role: string | null;
          clinic_id: string | null;
          estimated_amount: number | null;
          line_count: number | null;
          report_date: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_report_revenue_context_summary: {
        Row: {
          blocked_count: number | null;
          clinic_id: string | null;
          item_count: number | null;
          needs_review_count: number | null;
          report_date: string | null;
          revenue_context_code: string | null;
          revenue_context_name: string | null;
          rollup_category: string | null;
          total_revenue: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_revenue_context_code_fkey';
            columns: ['revenue_context_code'];
            isOneToOne: false;
            referencedRelation: 'revenue_contexts';
            referencedColumns: ['code'];
          },
        ];
      };
      daily_report_revenue_estimate_summary: {
        Row: {
          blocked_count: number | null;
          calculated_count: number | null;
          clinic_id: string | null;
          disclaimer: string | null;
          estimate_count: number | null;
          estimated_total: number | null;
          needs_review_count: number | null;
          overridden_count: number | null;
          report_date: string | null;
          warning_count: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'daily_report_items_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_reservation_stats: {
        Row: {
          avg_duration_minutes: number | null;
          cancelled_count: number | null;
          completed_count: number | null;
          no_show_count: number | null;
          reservation_date: string | null;
          staff_id: string | null;
          total_reservations: number | null;
          total_revenue: number | null;
        };
        Relationships: [];
      };
      daily_revenue_summary: {
        Row: {
          average_transaction_amount: number | null;
          clinic_id: string | null;
          clinic_name: string | null;
          insurance_revenue: number | null;
          private_revenue: number | null;
          revenue_date: string | null;
          total_revenue: number | null;
          total_transactions: number | null;
          unique_patients: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      patient_visit_summary: {
        Row: {
          average_revenue_per_visit: number | null;
          clinic_id: string | null;
          first_visit_date: string | null;
          last_visit_date: string | null;
          patient_id: string | null;
          patient_name: string | null;
          total_revenue: number | null;
          treatment_period_days: number | null;
          visit_category: string | null;
          visit_count: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'customers_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customers_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
      reservation_list_view: {
        Row: {
          actual_price: number | null;
          channel: string | null;
          clinic_id: string | null;
          created_at: string | null;
          created_by: string | null;
          customer_email: string | null;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          duration_minutes: number | null;
          end_time: string | null;
          id: string | null;
          intake_responses: Json | null;
          is_staff_requested: boolean | null;
          menu_id: string | null;
          menu_name: string | null;
          menu_price: number | null;
          notes: string | null;
          payment_status: string | null;
          price: number | null;
          reservation_group_id: string | null;
          resource_type: string | null;
          selected_options: Json | null;
          staff_id: string | null;
          staff_name: string | null;
          staff_nomination_fee: number | null;
          start_time: string | null;
          status: string | null;
          updated_at: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reservations_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_customer_id_fkey';
            columns: ['customer_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'patient_visit_summary';
            referencedColumns: ['patient_id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_menu_id_fkey';
            columns: ['menu_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'menus';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_staff_id_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'resources';
            referencedColumns: ['id', 'clinic_id'];
          },
          {
            foreignKeyName: 'reservations_staff_id_fkey';
            columns: ['staff_id', 'clinic_id'];
            isOneToOne: false;
            referencedRelation: 'staff_performance_summary';
            referencedColumns: ['staff_id', 'clinic_id'];
          },
        ];
      };
      staff_performance_summary: {
        Row: {
          average_satisfaction_score: number | null;
          clinic_id: string | null;
          role: string | null;
          staff_id: string | null;
          staff_name: string | null;
          total_revenue_generated: number | null;
          total_visits: number | null;
          unique_patients: number | null;
          working_days: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'resources_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinic_hierarchy';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'resources_clinic_id_fkey';
            columns: ['clinic_id'];
            isOneToOne: false;
            referencedRelation: 'clinics';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      accept_invite: { Args: { invite_token: string }; Returns: Json };
      accept_staff_invite_atomic: {
        Args: { p_account_email: string; p_token: string; p_user_id: string };
        Returns: Json;
      };
      activate_billable_store_if_capacity: {
        Args: { p_clinic_id: string; p_org_root_clinic_id: string };
        Returns: {
          active_billable_store_count: number;
          allowed_billable_store_count: number;
          error_code: string;
          success: boolean;
        }[];
      };
      aggregate_mfa_stats: {
        Args: { p_clinic_id: string; p_end_date: string; p_start_date: string };
        Returns: undefined;
      };
      analyze_patient_segments: {
        Args: { clinic_uuid: string };
        Returns: {
          avg_ltv: number;
          patient_count: number;
          segment_type: string;
          segment_value: string;
          total_revenue: number;
        }[];
      };
      analyze_staff_efficiency: {
        Args: { analysis_period?: number; clinic_uuid: string };
        Returns: {
          efficiency_score: number;
          patients_per_day: number;
          revenue_per_hour: number;
          satisfaction_trend: string;
          staff_id: string;
          staff_name: string;
        }[];
      };
      assign_line_chat_conversation: {
        Args: {
          p_actor_user_id: string;
          p_assigned_membership_id?: string;
          p_clinic_id: string;
          p_conversation_id: string;
        };
        Returns: undefined;
      };
      belongs_to_clinic: {
        Args: { target_clinic_id: string };
        Returns: boolean;
      };
      bind_line_setup_push_request: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_setup_session_id: string;
          p_verification_request_digest: string;
        };
        Returns: undefined;
      };
      calculate_churn_risk_score: {
        Args: { patient_uuid: string };
        Returns: number;
      };
      calculate_patient_ltv: {
        Args: { patient_uuid: string };
        Returns: number;
      };
      can_access_clinic: {
        Args: { target_clinic_id: string };
        Returns: boolean;
      };
      check_reservation_conflict: {
        Args: {
          p_end_time: string;
          p_exclude_reservation_id?: string;
          p_staff_id: string;
          p_start_time: string;
        };
        Returns: {
          conflict_reason: string;
          conflict_type: string;
          conflicting_reservation_id: string;
          has_conflict: boolean;
        }[];
      };
      claim_line_chat_outbox: {
        Args: { p_clinic_id: string; p_limit?: number };
        Returns: {
          claim_token: string;
          line_user_id: string;
          outbox_id: string;
          text_content: string;
        }[];
      };
      claim_line_notification_outbox: {
        Args: {
          p_clinic_id: string;
          p_expected_attempts: number;
          p_outbox_id: string;
        };
        Returns: string;
      };
      claim_line_setup_verification: {
        Args: { p_clinic_id: string; p_setup_session_id: string };
        Returns: {
          claim_token: string;
          encrypted_private_jwk: string;
          push_test_retry_key: string;
        }[];
      };
      claim_priced_staff_availability_v1: {
        Args: {
          p_campaign_id: string;
          p_channel: string;
          p_clinic_id: string;
          p_customer_id: string;
          p_end_time: string;
          p_event_id: string;
          p_expected_price: number;
          p_intake_responses: Json;
          p_is_staff_requested: boolean;
          p_line_user_id: string;
          p_menu_id: string;
          p_notes: string;
          p_staff_id: string;
          p_start_time: string;
        };
        Returns: {
          end_time: string;
          id: string;
          start_time: string;
          status: string;
          updated_at: string;
        }[];
      };
      close_line_setup_session: {
        Args: {
          p_clinic_id: string;
          p_setup_session_id: string;
          p_status: string;
        };
        Returns: undefined;
      };
      complete_line_self_serve_setup: {
        Args: {
          p_clinic_id: string;
          p_credentials: Json;
          p_enable_booking: boolean;
          p_enable_notifications: boolean;
          p_new_generation_id: string;
          p_setup_session_id: string;
          p_updated_by: string;
        };
        Returns: string;
      };
      confirm_daily_report_item_pricing: {
        Args: {
          p_actor_user_id?: string;
          p_clinic_id: string;
          p_confirmation_note?: string;
          p_daily_report_item_id: string;
          p_manual_estimated_amount?: number;
          p_patient_burden_rate_override?: number;
          p_update_customer_coverage?: boolean;
        };
        Returns: {
          daily_report_item_id: string;
          estimate_status: string;
          estimated_total: number;
          patient_burden_rate: number;
          pricing_snapshot_status: string;
          revenue_estimate_id: string;
        }[];
      };
      convert_shift_requests: {
        Args: {
          p_actor_role?: string;
          p_actor_user_id?: string;
          p_clinic_id: string;
          p_mode?: string;
          p_period_id: string;
          p_request_ids?: string[];
        };
        Returns: {
          converted_request_id: string;
          converted_shift_id: string;
        }[];
      };
      create_clinic_with_admin: {
        Args: {
          p_address?: string;
          p_name: string;
          p_opening_date?: string;
          p_parent_id?: string;
          p_phone_number?: string;
        };
        Returns: Json;
      };
      create_public_reservation_v1: {
        Args: {
          p_booking: Json;
          p_clinic: string;
          p_digest: string;
          p_key: string;
        };
        Returns: Json;
      };
      create_staff_availability_event: {
        Args: {
          p_available_datetime: string;
          p_clinic_id: string;
          p_created_by: string;
          p_event_id: string;
          p_recipients: Json;
          p_reward_type: string;
          p_staff_id: string;
        };
        Returns: {
          available_datetime: string;
          clinic_id: string;
          created_at: string;
          created_by: string;
          id: string;
          recipient_count: number;
          reward_type: string;
          staff_id: string;
          status: string;
          updated_at: string;
        }[];
      };
      create_staff_availability_reservation: {
        Args: {
          p_campaign_id: string;
          p_channel: string;
          p_clinic_id: string;
          p_customer_id: string;
          p_end_time: string;
          p_event_id: string;
          p_intake_responses: Json;
          p_is_staff_requested: boolean;
          p_line_user_id: string;
          p_menu_id: string;
          p_notes: string;
          p_staff_id: string;
          p_start_time: string;
        };
        Returns: {
          end_time: string;
          id: string;
          start_time: string;
          status: string;
          updated_at: string;
        }[];
      };
      create_yoi_booking_v1: {
        Args: {
          p_booking: Json;
          p_claims: Json;
          p_clinic: string;
          p_digest: string;
          p_key: string;
        };
        Returns: Json;
      };
      custom_access_token_hook: { Args: { event: Json }; Returns: Json };
      decrypt_mfa_secret: { Args: { encrypted_text: string }; Returns: string };
      decrypt_patient_data: {
        Args: { encrypted_text: string };
        Returns: string;
      };
      encrypt_mfa_secret: { Args: { secret_text: string }; Returns: string };
      encrypt_patient_data: { Args: { plain_text: string }; Returns: string };
      enqueue_line_chat_message: {
        Args: {
          p_clinic_id: string;
          p_conversation_id: string;
          p_sent_by: string;
          p_text: string;
        };
        Returns: string;
      };
      enqueue_outreach_campaign: {
        Args: {
          p_campaign_id: string;
          p_clinic_id: string;
          p_deliveries: Json;
          p_expected_message_body: string;
        };
        Returns: {
          enqueued_count: number;
          sent_at: string;
        }[];
      };
      evaluate_booking_fee_v1: {
        Args: {
          p_clinic: string;
          p_os?: string;
          p_policy: string;
          p_reason?: string;
          p_request: string;
          p_reservation: string;
          p_supersedes?: string;
          p_works?: string;
        };
        Returns: string;
      };
      expire_line_setup_sessions: {
        Args: { p_clinic_id?: string };
        Returns: number;
      };
      finalize_line_chat_outbox: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_error_code?: string;
          p_line_message_id?: string;
          p_outbox_id: string;
          p_succeeded: boolean;
        };
        Returns: undefined;
      };
      finalize_line_notification_outbox: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_last_error: string;
          p_next_attempt_at: string;
          p_outbox_id: string;
          p_sent_at: string;
          p_status: string;
        };
        Returns: undefined;
      };
      finalize_line_setup_verification: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_encrypted_verification_payload: string;
          p_provider_identity_verified: boolean;
          p_public_key_kid: string;
          p_setup_session_id: string;
        };
        Returns: undefined;
      };
      finalize_staff_availability_delivery: {
        Args: {
          p_clinic_id: string;
          p_last_error: string;
          p_notification_id: string;
          p_outbox_id: string;
          p_sent_at: string;
          p_status: string;
        };
        Returns: undefined;
      };
      get_available_time_slots: {
        Args: {
          p_date: string;
          p_duration_minutes: number;
          p_slot_interval_minutes?: number;
          p_staff_id: string;
        };
        Returns: {
          conflict_reason: string;
          is_available: boolean;
          time_slot: string;
        }[];
      };
      get_clinic_settings: {
        Args: { p_category: string; p_clinic_id: string };
        Returns: Json;
      };
      get_current_clinic_id: { Args: never; Returns: string };
      get_current_role: { Args: never; Returns: string };
      get_hourly_revenue_pattern: {
        Args: { clinic_uuid: string };
        Returns: {
          avg_transaction_amount: number;
          hour_of_day: number;
          total_revenue: number;
          transaction_count: number;
        }[];
      };
      get_hourly_visit_pattern: {
        Args: { clinic_uuid: string };
        Returns: {
          avg_revenue: number;
          day_of_week: number;
          hour_of_day: number;
          visit_count: number;
        }[];
      };
      get_invite_by_token: {
        Args: { invite_token: string };
        Returns: {
          accepted_at: string;
          clinic_id: string;
          clinic_name: string;
          email: string;
          expires_at: string;
          id: string;
          role: string;
        }[];
      };
      get_line_public_booking_context: {
        Args: { p_clinic_id: string };
        Returns: {
          credential_generation_id: string;
          is_active: boolean;
          liff_id: string;
          line_booking_enabled: boolean;
          login_channel_id: string;
          oa_basic_id: string;
          provider_identity_verified_at: string;
        }[];
      };
      get_public_booking_replay_v1: {
        Args: {
          p_clinic: string;
          p_digest: string;
          p_generation?: string;
          p_key: string;
        };
        Returns: Json;
      };
      get_sibling_clinic_ids: {
        Args: { clinic_id: string };
        Returns: string[];
      };
      get_yoi_booking_replay_v1: {
        Args: {
          p_claims: Json;
          p_clinic: string;
          p_digest: string;
          p_generation?: string;
          p_key: string;
        };
        Returns: Json;
      };
      is_admin: { Args: never; Returns: boolean };
      jwt_clinic_id: { Args: never; Returns: string };
      jwt_is_admin: { Args: never; Returns: boolean };
      list_authorized_line_chat_messages: {
        Args: {
          p_actor_user_id: string;
          p_clinic_id: string;
          p_conversation_id: string;
        };
        Returns: {
          direction: string;
          id: string;
          message_type: string;
          occurred_at: string;
          status: string;
          text_content: string;
        }[];
      };
      list_line_chat_delivery_clinics: {
        Args: { p_limit?: number };
        Returns: {
          clinic_id: string;
        }[];
      };
      manager_patient_period_series: {
        Args: {
          p_bucket?: string;
          p_clinic_ids: string[];
          p_end?: string;
          p_start?: string;
        };
        Returns: {
          bucket_end: string;
          bucket_start: string;
          converted_new_patients: number;
          new_patients: number;
          patient_count: number;
          repeat_patients: number;
          total_revenue: number;
          visit_count: number;
        }[];
      };
      manager_patient_period_totals: {
        Args: { p_clinic_ids: string[]; p_end?: string; p_start?: string };
        Returns: {
          clinic_id: string;
          converted_new_patients: number;
          new_patients: number;
          patient_count: number;
          repeat_patients: number;
          total_revenue: number;
          visit_count: number;
        }[];
      };
      manager_revenue_context_breakdown: {
        Args: { p_clinic_ids: string[]; p_end?: string; p_start?: string };
        Returns: {
          blocked_count: number;
          item_count: number;
          needs_review_count: number;
          revenue_context_code: string;
          revenue_context_name: string;
          total_revenue: number;
        }[];
      };
      manager_revenue_period_series: {
        Args: {
          p_bucket?: string;
          p_clinic_ids: string[];
          p_end?: string;
          p_start?: string;
        };
        Returns: {
          bucket_end: string;
          bucket_start: string;
          insurance_revenue: number;
          operating_revenue: number;
          private_revenue: number;
          visit_count: number;
        }[];
      };
      manager_revenue_period_totals: {
        Args: { p_clinic_ids: string[]; p_end?: string; p_start?: string };
        Returns: {
          blocked_count: number;
          clinic_id: string;
          first_report_date: string;
          insurance_revenue: number;
          insurer_receivable_estimated: number;
          missing_report_days: number;
          needs_review_count: number;
          operating_revenue: number;
          patient_copay_estimated: number;
          private_revenue: number;
          private_revenue_estimated: number;
          product_revenue: number;
          report_days: number;
          ticket_revenue: number;
          traffic_accident_revenue: number;
          visit_count: number;
          workers_comp_revenue: number;
        }[];
      };
      normalize_customer_phone: { Args: { input: string }; Returns: string };
      predict_revenue: {
        Args: { clinic_uuid: string; forecast_days?: number };
        Returns: {
          confidence_level: string;
          forecast_date: string;
          predicted_revenue: number;
        }[];
      };
      process_line_webhook_delivery: {
        Args: {
          p_clinic_id: string;
          p_credential_generation_id: string;
          p_events: Json;
        };
        Returns: Json;
      };
      public_booking_candidates_v1: {
        Args: {
          p_clinic: string;
          p_menu: string;
          p_options?: string[];
          p_starts: string[];
        };
        Returns: {
          resource_id: string;
          slot_start: string;
        }[];
      };
      purge_expired_line_chat_data: {
        Args: { p_clinic_id?: string };
        Returns: {
          deleted_messages: number;
          deleted_webhook_events: number;
        }[];
      };
      quarantine_unverified_line_notification_history: {
        Args: never;
        Returns: undefined;
      };
      recalculate_daily_report_totals: {
        Args: { p_daily_report_id: string };
        Returns: undefined;
      };
      refresh_daily_stats: { Args: never; Returns: undefined };
      release_line_setup_verification_claim: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_setup_session_id: string;
        };
        Returns: undefined;
      };
      relink_line_contact_generation: {
        Args: {
          p_clinic_id: string;
          p_customer_id?: string;
          p_line_user_id: string;
          p_previous_contact_id: string;
        };
        Returns: string;
      };
      renew_line_chat_outbox_claim: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_outbox_id: string;
        };
        Returns: {
          credential_generation_id: string;
          line_user_id: string;
          text_content: string;
        }[];
      };
      renew_line_notification_claim: {
        Args: {
          p_claim_token: string;
          p_clinic_id: string;
          p_outbox_id: string;
        };
        Returns: boolean;
      };
      replace_manager_clinic_assignments:
        | {
            Args: {
              p_actor_user_id: string;
              p_clinic_ids: string[];
              p_manager_user_id: string;
              p_revoke_reason: string;
            };
            Returns: undefined;
          }
        | {
            Args: {
              p_actor_user_id: string;
              p_clinic_ids: string[];
              p_manager_user_id: string;
              p_primary_clinic_id?: string;
              p_revoke_reason: string;
            };
            Returns: undefined;
          };
      rotate_line_credential_generation: {
        Args: {
          p_clinic_id: string;
          p_credentials: Json;
          p_new_generation_id: string;
          p_setup_session_id: string;
          p_updated_by: string;
        };
        Returns: string;
      };
      run_line_chat_cleanup_if_due: {
        Args: never;
        Returns: {
          deleted_messages: number;
          deleted_webhook_events: number;
          skipped: boolean;
        }[];
      };
      save_daily_report: {
        Args: {
          p_clinic_id: string;
          p_insurance_revenue: number;
          p_new_patients: number;
          p_private_revenue: number;
          p_report_date: string;
          p_report_id?: string;
          p_report_text?: string;
          p_require_manual?: boolean;
          p_staff_id?: string;
          p_total_patients: number;
          p_total_revenue: number;
        };
        Returns: {
          aggregate_source: string;
          clinic_id: string;
          created_at: string | null;
          id: string;
          insurance_revenue: number | null;
          new_patients: number | null;
          private_revenue: number | null;
          report_date: string;
          report_text: string | null;
          staff_id: string | null;
          total_patients: number | null;
          total_revenue: number | null;
          updated_at: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'daily_reports';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_line_chat_settings: {
        Args: {
          p_auto_reply_enabled: boolean;
          p_auto_reply_message: string;
          p_clinic_id: string;
          p_line_chat_enabled: boolean;
          p_retention_days: number;
          p_updated_by: string;
        };
        Returns: undefined;
      };
      update_line_feature_settings: {
        Args: {
          p_clinic_id: string;
          p_enable_booking: boolean;
          p_enable_notifications: boolean;
          p_updated_by: string;
        };
        Returns: undefined;
      };
      upsert_clinic_settings: {
        Args: {
          p_category: string;
          p_clinic_id: string;
          p_settings: Json;
          p_user_id: string;
        };
        Returns: Json;
      };
      user_role: { Args: never; Returns: string };
      yoi_booking_access_v1: {
        Args: { p_claims: Json; p_clinic: string; p_menu: string };
        Returns: boolean;
      };
      yoi_booking_catalog_v1: {
        Args: { p_clinic: string; p_menu?: string };
        Returns: {
          clinic_id: string;
          clinic_name: string;
          display_policy: string;
          duration_minutes: number;
          menu_id: string;
          menu_name: string;
          price: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
