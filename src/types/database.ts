// Database types for Storewalk
// These should be generated from Supabase schema in production:
// npx supabase gen types typescript --local > src/types/database.ts

export type UserRole = "admin" | "member";
export type CollectionStatus = "draft" | "active" | "archived";
export type RestaurantStatus = "draft" | "published" | "hidden";
export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  /** Stripe プレミアムサブスク（Webhook で更新） */
  is_premium: boolean;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  status: CollectionStatus;
  published_at: string | null;
  display_order: number;
  is_displayed: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Restaurant {
  id: string;
  google_place_id: string | null;
  name: string;
  official_url: string | null;
  instagram_url: string | null;
  x_url: string | null;
  tiktok_url: string | null;
  tabelog_url: string | null;
  selection_reason: string | null;
  curator_notes: string | null;
  theme_category: string[] | null;
  cuisine_type: string | null;
  price_range: number | null;
  status: RestaurantStatus;
  is_featured: boolean;
  manual_address: string | null;
  manual_latitude: number | null;
  manual_longitude: number | null;
  description: string | null;
  phone_number: string | null;
  opening_hours: string | null;
  photo_url: string | null;
  /** 食べログの評価（管理者が手動入力。食べログはスクレイピング不可のためAPI取得なし） */
  tabelog_rating: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CollectionRestaurant {
  id: string;
  collection_id: string;
  restaurant_id: string;
  display_order: number;
  highlight_text: string | null;
  added_at: string;
  added_by: string | null;
}

export interface PhotoReference {
  photo_reference: string;
  height: number;
  width: number;
  html_attributions?: string[];
}

export interface OpeningHoursPeriod {
  open: { day: number; time: string };
  close?: { day: number; time: string };
}

export interface OpeningHours {
  weekday_text?: string[];
  periods?: OpeningHoursPeriod[];
  open_now?: boolean;
}

export interface Review {
  author_name: string;
  rating: number;
  text: string;
  time: number;
  language?: string;
}

export interface PlaceDetailsCache {
  id: string;
  place_id: string;
  name: string | null;
  formatted_address: string | null;
  formatted_phone_number: string | null;
  website: string | null;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  user_ratings_total: number | null;
  price_level: number | null;
  business_status: string | null;
  opening_hours: OpeningHours | null;
  photo_references: PhotoReference[] | null;
  reviews: Review[] | null;
  url: string | null;
  last_fetched_at: string;
  fetch_count: number;
  created_at: string;
  updated_at: string;
}

export interface UserArchive {
  id: string;
  user_id: string;
  restaurant_id: string;
  personal_note: string | null;
  archived_at: string;
  updated_at: string;
}

export interface AIScores {
  atmosphere?: number;
  value?: number;
  uniqueness?: number;
  overall?: number;
}

export interface AIAnalysis {
  id: string;
  restaurant_id: string;
  summary_ja: string | null;
  scores: AIScores | null;
  highlights: string[] | null;
  recommended_for: string[] | null;
  model_version: string | null;
  prompt_version: string | null;
  generated_at: string;
  created_at: string;
  updated_at: string;
}

// View type (restaurants_with_details)
// r.* + coordinates from cache + AI analysis
export interface RestaurantWithDetails extends Restaurant {
  latitude: number | null;
  longitude: number | null;
  /** Google平均評価（place_details_cacheをcronで定期更新） */
  google_rating: number | null;
  google_rating_count: number | null;
  google_rating_fetched_at: string | null;
  /** google_rating と tabelog_rating のうちNULLでない方の平均（DBで自動計算） */
  average_rating: number | null;
  ai_summary: string | null;
  ai_scores: AIScores | null;
  ai_highlights: string[] | null;
  ai_recommended_for: string[] | null;
}

// Database type for Supabase client
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at" | "is_premium"> & {
          is_premium?: boolean;
        };
        Update: Partial<Omit<Profile, "id" | "created_at">>;
      };
      collections: {
        Row: Collection;
        Insert: Omit<Collection, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Collection, "id" | "created_at">>;
      };
      restaurants: {
        Row: Restaurant;
        Insert: Omit<Restaurant, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Restaurant, "id" | "created_at">>;
      };
      collection_restaurants: {
        Row: CollectionRestaurant;
        Insert: Omit<CollectionRestaurant, "id" | "added_at">;
        Update: Partial<Omit<CollectionRestaurant, "id">>;
      };
      place_details_cache: {
        Row: PlaceDetailsCache;
        Insert: Omit<
          PlaceDetailsCache,
          "id" | "created_at" | "updated_at" | "fetch_count"
        >;
        Update: Partial<Omit<PlaceDetailsCache, "id" | "created_at">>;
      };
      user_archives: {
        Row: UserArchive;
        Insert: Omit<UserArchive, "id" | "archived_at" | "updated_at">;
        Update: Partial<Omit<UserArchive, "id" | "archived_at">>;
      };
      ai_analysis: {
        Row: AIAnalysis;
        Insert: Omit<AIAnalysis, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<AIAnalysis, "id" | "created_at">>;
      };
    };
    Views: {
      restaurants_with_details: {
        Row: RestaurantWithDetails;
      };
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      toggle_archive: {
        Args: { p_restaurant_id: string };
        Returns: boolean;
      };
      get_stale_cache_entries: {
        Args: { limit_count?: number };
        Returns: Array<{
          place_id: string;
          restaurant_id: string;
          last_fetched_at: string;
          days_stale: number;
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      collection_status: CollectionStatus;
      restaurant_status: RestaurantStatus;
    };
  };
}
