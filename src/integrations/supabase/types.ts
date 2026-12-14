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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      inverter_daily: {
        Row: {
          created_at: string
          day: string
          energy_kwh: number | null
          id: string
          inverter_id: string
          revenue_brl: number | null
          source: string
        }
        Insert: {
          created_at?: string
          day: string
          energy_kwh?: number | null
          id?: string
          inverter_id: string
          revenue_brl?: number | null
          source?: string
        }
        Update: {
          created_at?: string
          day?: string
          energy_kwh?: number | null
          id?: string
          inverter_id?: string
          revenue_brl?: number | null
          source?: string
        }
        Relationships: []
      }
      inverter_dc_readings: {
        Row: {
          channel: number
          channel_type: string
          created_at: string
          current_a: number | null
          id: string
          inverter_id: string
          power_kw: number | null
          reading_at: string
          source: string
          voltage_v: number | null
        }
        Insert: {
          channel: number
          channel_type: string
          created_at?: string
          current_a?: number | null
          id?: string
          inverter_id: string
          power_kw?: number | null
          reading_at: string
          source?: string
          voltage_v?: number | null
        }
        Update: {
          channel?: number
          channel_type?: string
          created_at?: string
          current_a?: number | null
          id?: string
          inverter_id?: string
          power_kw?: number | null
          reading_at?: string
          source?: string
          voltage_v?: number | null
        }
        Relationships: []
      }
      inverter_readings: {
        Row: {
          active_power_kw: number | null
          created_at: string
          current_a: number | null
          current_b: number | null
          current_c: number | null
          id: string
          insulation_kohm: number | null
          internal_temp: number | null
          inverter_id: string
          leakage_a: number | null
          reactive_kvar: number | null
          reading_at: string
          serial: string | null
          source: string
        }
        Insert: {
          active_power_kw?: number | null
          created_at?: string
          current_a?: number | null
          current_b?: number | null
          current_c?: number | null
          id?: string
          insulation_kohm?: number | null
          internal_temp?: number | null
          inverter_id: string
          leakage_a?: number | null
          reactive_kvar?: number | null
          reading_at: string
          serial?: string | null
          source?: string
        }
        Update: {
          active_power_kw?: number | null
          created_at?: string
          current_a?: number | null
          current_b?: number | null
          current_c?: number | null
          id?: string
          insulation_kohm?: number | null
          internal_temp?: number | null
          inverter_id?: string
          leakage_a?: number | null
          reactive_kvar?: number | null
          reading_at?: string
          serial?: string | null
          source?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      weather_readings: {
        Row: {
          air_temp_avg: number | null
          air_temp_inst: number | null
          air_temp_max: number | null
          air_temp_min: number | null
          created_at: string
          frequency: string
          ghi_net_avg: number | null
          ghi_net_inst: number | null
          ghi_net_max: number | null
          ghi_net_min: number | null
          ghi_pyra_avg: number | null
          ghi_pyra_inst: number | null
          ghi_pyra_max: number | null
          ghi_pyra_min: number | null
          humidity_avg: number | null
          humidity_inst: number | null
          humidity_max: number | null
          humidity_min: number | null
          id: string
          internal_temp: number | null
          ir_avg: number | null
          ir_inst: number | null
          ir_max: number | null
          ir_min: number | null
          net_rad_avg: number | null
          net_rad_inst: number | null
          net_rad_max: number | null
          net_rad_min: number | null
          ntc_temp_avg: number | null
          ntc_temp_inst: number | null
          ntc_temp_max: number | null
          ntc_temp_min: number | null
          precipitation: number | null
          pressure_avg: number | null
          pressure_inst: number | null
          pressure_max: number | null
          pressure_min: number | null
          reading_at: string
          reading_date: string
          reading_local: string | null
          reading_time: string
          reflected_avg: number | null
          reflected_inst: number | null
          reflected_max: number | null
          reflected_min: number | null
          soil_moisture_avg: number | null
          soil_moisture_inst: number | null
          soil_moisture_max: number | null
          soil_moisture_min: number | null
          soil_temp_avg: number | null
          soil_temp_inst: number | null
          soil_temp_max: number | null
          soil_temp_min: number | null
          source_file: string | null
          spf_avg: number | null
          spf_inst: number | null
          spf_max: number | null
          spf_min: number | null
          station: string
          wind_dir_avg: number | null
          wind_dir_max: number | null
          wind_dir_min: number | null
          wind_speed_avg: number | null
          wind_speed_max: number | null
          wind_speed_min: number | null
        }
        Insert: {
          air_temp_avg?: number | null
          air_temp_inst?: number | null
          air_temp_max?: number | null
          air_temp_min?: number | null
          created_at?: string
          frequency: string
          ghi_net_avg?: number | null
          ghi_net_inst?: number | null
          ghi_net_max?: number | null
          ghi_net_min?: number | null
          ghi_pyra_avg?: number | null
          ghi_pyra_inst?: number | null
          ghi_pyra_max?: number | null
          ghi_pyra_min?: number | null
          humidity_avg?: number | null
          humidity_inst?: number | null
          humidity_max?: number | null
          humidity_min?: number | null
          id?: string
          internal_temp?: number | null
          ir_avg?: number | null
          ir_inst?: number | null
          ir_max?: number | null
          ir_min?: number | null
          net_rad_avg?: number | null
          net_rad_inst?: number | null
          net_rad_max?: number | null
          net_rad_min?: number | null
          ntc_temp_avg?: number | null
          ntc_temp_inst?: number | null
          ntc_temp_max?: number | null
          ntc_temp_min?: number | null
          precipitation?: number | null
          pressure_avg?: number | null
          pressure_inst?: number | null
          pressure_max?: number | null
          pressure_min?: number | null
          reading_at: string
          reading_date: string
          reading_local?: string | null
          reading_time: string
          reflected_avg?: number | null
          reflected_inst?: number | null
          reflected_max?: number | null
          reflected_min?: number | null
          soil_moisture_avg?: number | null
          soil_moisture_inst?: number | null
          soil_moisture_max?: number | null
          soil_moisture_min?: number | null
          soil_temp_avg?: number | null
          soil_temp_inst?: number | null
          soil_temp_max?: number | null
          soil_temp_min?: number | null
          source_file?: string | null
          spf_avg?: number | null
          spf_inst?: number | null
          spf_max?: number | null
          spf_min?: number | null
          station: string
          wind_dir_avg?: number | null
          wind_dir_max?: number | null
          wind_dir_min?: number | null
          wind_speed_avg?: number | null
          wind_speed_max?: number | null
          wind_speed_min?: number | null
        }
        Update: {
          air_temp_avg?: number | null
          air_temp_inst?: number | null
          air_temp_max?: number | null
          air_temp_min?: number | null
          created_at?: string
          frequency?: string
          ghi_net_avg?: number | null
          ghi_net_inst?: number | null
          ghi_net_max?: number | null
          ghi_net_min?: number | null
          ghi_pyra_avg?: number | null
          ghi_pyra_inst?: number | null
          ghi_pyra_max?: number | null
          ghi_pyra_min?: number | null
          humidity_avg?: number | null
          humidity_inst?: number | null
          humidity_max?: number | null
          humidity_min?: number | null
          id?: string
          internal_temp?: number | null
          ir_avg?: number | null
          ir_inst?: number | null
          ir_max?: number | null
          ir_min?: number | null
          net_rad_avg?: number | null
          net_rad_inst?: number | null
          net_rad_max?: number | null
          net_rad_min?: number | null
          ntc_temp_avg?: number | null
          ntc_temp_inst?: number | null
          ntc_temp_max?: number | null
          ntc_temp_min?: number | null
          precipitation?: number | null
          pressure_avg?: number | null
          pressure_inst?: number | null
          pressure_max?: number | null
          pressure_min?: number | null
          reading_at?: string
          reading_date?: string
          reading_local?: string | null
          reading_time?: string
          reflected_avg?: number | null
          reflected_inst?: number | null
          reflected_max?: number | null
          reflected_min?: number | null
          soil_moisture_avg?: number | null
          soil_moisture_inst?: number | null
          soil_moisture_max?: number | null
          soil_moisture_min?: number | null
          soil_temp_avg?: number | null
          soil_temp_inst?: number | null
          soil_temp_max?: number | null
          soil_temp_min?: number | null
          source_file?: string | null
          spf_avg?: number | null
          spf_inst?: number | null
          spf_max?: number | null
          spf_min?: number | null
          station?: string
          wind_dir_avg?: number | null
          wind_dir_max?: number | null
          wind_dir_min?: number | null
          wind_speed_avg?: number | null
          wind_speed_max?: number | null
          wind_speed_min?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: never; Returns: boolean }
      has_any_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      inverter_ac_period: {
        Args: { p_from: string; p_to: string }
        Returns: {
          inverter_id: string
          peak: number
          temp_avg: number
          temp_max: number
        }[]
      }
      inverter_coverage_period: {
        Args: { p_end?: string; p_start?: string }
        Returns: Json
      }
      inverter_dc_elec_daily: {
        Args: { p_from: string; p_to: string }
        Returns: {
          day: string
          energy: number
          h_ghi: number
          i_avg: number
          i_max: number
          in_range: number
          inverter_id: string
          op_blocks: number
          v_avg: number
          v_max: number
          v_min: number
        }[]
      }
      inverter_dc_period: {
        Args: { p_from: string; p_inverter: string; p_to: string }
        Returns: {
          channel: number
          channel_type: string
          days: number
          energy: number
          mean_current: number
          samples: number
        }[]
      }
      inverter_ops_daily: {
        Args: { p_from: string; p_to: string }
        Returns: {
          day: string
          inverter_id: string
          on_blocks: number
          sun_blocks: number
          t_45_55: number
          t_55_60: number
          t_gt60: number
          t_lt45: number
          temp_max: number
        }[]
      }
      quality_gaps_outliers: {
        Args: { p_end?: string; p_start?: string }
        Returns: Json
      }
      quality_source_counts: {
        Args: { p_end?: string; p_start?: string }
        Returns: Json
      }
      weather_daily_quality: {
        Args: { p_end?: string; p_start?: string; p_station?: string }
        Returns: {
          day: string
          daylight: number
          diff_mean: number
          diff_pct: number
          h_net: number
          h_pyra: number
          readings: number
          v_hum: number
          v_net: number
          v_press: number
          v_pyra: number
          v_rain: number
          v_spf: number
          v_temp: number
          v_wind: number
        }[]
      }
      weather_period_series: {
        Args: {
          p_bucket: string
          p_end?: string
          p_start?: string
          p_station?: string
        }
        Returns: Json
      }
      weather_period_summary: {
        Args: { p_end?: string; p_start?: string; p_station?: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "operador" | "analista" | "observador"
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
      app_role: ["admin", "operador", "analista", "observador"],
    },
  },
} as const
