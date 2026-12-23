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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          reason: string | null
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          reason?: string | null
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          archived_by_buyer: boolean
          archived_by_seller: boolean
          buyer_id: string
          buyer_last_read_at: string | null
          buyer_unread: number
          created_at: string
          id: string
          last_message: string | null
          last_message_at: string | null
          listing_id: string | null
          seller_id: string
          seller_last_read_at: string | null
          seller_unread: number
        }
        ComputedFields: never
        Insert: {
          archived_by_buyer?: boolean
          archived_by_seller?: boolean
          buyer_id: string
          buyer_last_read_at?: string | null
          buyer_unread?: number
          created_at?: string
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          listing_id?: string | null
          seller_id: string
          seller_last_read_at?: string | null
          seller_unread?: number
        }
        Update: {
          archived_by_buyer?: boolean
          archived_by_seller?: boolean
          buyer_id?: string
          buyer_last_read_at?: string | null
          buyer_unread?: number
          created_at?: string
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          listing_id?: string | null
          seller_id?: string
          seller_last_read_at?: string | null
          seller_unread?: number
        }
        Relationships: [
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_comments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_images: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          position: number
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          position?: number
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          position?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_likes: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_likes_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_photo_hashes: {
        Row: {
          listing_id: string
          path: string
          seller_id: string
          sha256: string
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          path: string
          seller_id: string
          sha256: string
        }
        Update: {
          listing_id?: string
          path?: string
          seller_id?: string
          sha256?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_photo_hashes_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_photo_hashes_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_push_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivered_tokens: string[]
          id: string
          last_error: string | null
          listing_id: string
          locked_by: string | null
          locked_until: string | null
          notification_id: string
          recipient_id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivered_tokens?: string[]
          id?: string
          last_error?: string | null
          listing_id: string
          locked_by?: string | null
          locked_until?: string | null
          notification_id: string
          recipient_id: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_tokens?: string[]
          id?: string
          last_error?: string | null
          listing_id?: string
          locked_by?: string | null
          locked_until?: string | null
          notification_id?: string
          recipient_id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_push_outbox_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_push_outbox_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_push_outbox_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_review_states: {
        Row: {
          checked_at: string | null
          checked_signature: string | null
          cleared_at: string | null
          cleared_by: string | null
          cleared_signature: string | null
          listing_id: string
          reasons: string[]
          removed_at: string | null
          review_note: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          checked_signature?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          cleared_signature?: string | null
          listing_id: string
          reasons?: string[]
          removed_at?: string | null
          review_note?: string | null
        }
        Update: {
          checked_at?: string | null
          checked_signature?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          cleared_signature?: string | null
          listing_id?: string
          reasons?: string[]
          removed_at?: string | null
          review_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_review_states_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_shares: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_shares_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_view_log: {
        Row: {
          listing_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          listing_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_view_log_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          category: string
          city: string | null
          condition: string | null
          contact_method: string
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          currency: string
          custom_subcategory: string | null
          description: string
          expires_at: string | null
          favorites_count: number
          id: string
          is_featured: boolean
          moderated_at: string | null
          moderated_by: string | null
          negotiable: boolean
          original_price: number | null
          price: number
          province: string
          published_at: string | null
          rejection_reason: string | null
          seller_id: string
          status: Database["public"]["Enums"]["listing_status"]
          subcategory: string | null
          tags: string[]
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          category: string
          city?: string | null
          condition?: string | null
          contact_method?: string
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          currency?: string
          custom_subcategory?: string | null
          description?: string
          expires_at?: string | null
          favorites_count?: number
          id?: string
          is_featured?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          negotiable?: boolean
          original_price?: number | null
          price?: number
          province: string
          published_at?: string | null
          rejection_reason?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["listing_status"]
          subcategory?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          category?: string
          city?: string | null
          condition?: string | null
          contact_method?: string
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          currency?: string
          custom_subcategory?: string | null
          description?: string
          expires_at?: string | null
          favorites_count?: number
          id?: string
          is_featured?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          negotiable?: boolean
          original_price?: number | null
          price?: number
          province?: string
          published_at?: string | null
          rejection_reason?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["listing_status"]
          subcategory?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "listings_subcategory_fkey"
            columns: ["category", "subcategory"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["category", "id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_listing_id: string | null
          audio_duration: number | null
          audio_path: string | null
          body: string | null
          conversation_id: string
          created_at: string
          deleted_at: string | null
          deleted_for: string[]
          delivered_at: string | null
          edited_at: string | null
          id: string
          image_paths: string[]
          read_at: string | null
          reply_to_id: string | null
          sender_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          attachment_listing_id?: string | null
          audio_duration?: number | null
          audio_path?: string | null
          body?: string | null
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          delivered_at?: string | null
          edited_at?: string | null
          id?: string
          image_paths?: string[]
          read_at?: string | null
          reply_to_id?: string | null
          sender_id: string
          type?: string
        }
        Update: {
          attachment_listing_id?: string | null
          audio_duration?: number | null
          audio_path?: string | null
          body?: string | null
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          delivered_at?: string | null
          edited_at?: string | null
          id?: string
          image_paths?: string[]
          read_at?: string | null
          reply_to_id?: string | null
          sender_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_attachment_listing_id_fkey"
            columns: ["attachment_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_jobs: {
        Row: {
          attempts: number
          listing_id: string
          locked_until: string | null
          processed_revision: number
          revision: number
          updated_at: string
          worker: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          listing_id: string
          locked_until?: string | null
          processed_revision?: number
          revision?: number
          updated_at?: string
          worker?: string | null
        }
        Update: {
          attempts?: number
          listing_id?: string
          locked_until?: string | null
          processed_revision?: number
          revision?: number
          updated_at?: string
          worker?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_jobs_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_owners: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_owners_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string | null
          conversation_id: string | null
          created_at: string
          id: string
          link: string | null
          listing_id: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          listing_id?: string | null
          read_at?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          listing_id?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned_at: string | null
          banned_reason: string | null
          bio: string | null
          created_at: string
          display_name: string
          district: string | null
          hide_last_active: boolean
          id: string
          is_banned: boolean
          last_active: string | null
          last_seen: string | null
          phone: string | null
          province: string | null
          rating_avg: number
          rating_count: number
          updated_at: string
          village: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          district?: string | null
          hide_last_active?: boolean
          id: string
          is_banned?: boolean
          last_active?: string | null
          last_seen?: string | null
          phone?: string | null
          province?: string | null
          rating_avg?: number
          rating_count?: number
          updated_at?: string
          village?: string | null
          whatsapp?: string | null
        }
        Update: {
          avatar_url?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          district?: string | null
          hide_last_active?: boolean
          id?: string
          is_banned?: boolean
          last_active?: string | null
          last_seen?: string | null
          phone?: string | null
          province?: string | null
          rating_avg?: number
          rating_count?: number
          updated_at?: string
          village?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      push_outbox: {
        Row: {
          attempts: number
          conversation_id: string
          created_at: string
          delivered_tokens: string[]
          fcm_message_id: string | null
          id: string
          last_error: string | null
          locked_by: string | null
          locked_until: string | null
          message_id: string
          preview: string
          recipient_id: string
          sender_id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          conversation_id: string
          created_at?: string
          delivered_tokens?: string[]
          fcm_message_id?: string | null
          id?: string
          last_error?: string | null
          locked_by?: string | null
          locked_until?: string | null
          message_id: string
          preview: string
          recipient_id: string
          sender_id: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          conversation_id?: string
          created_at?: string
          delivered_tokens?: string[]
          fcm_message_id?: string | null
          id?: string
          last_error?: string | null
          locked_by?: string | null
          locked_until?: string | null
          message_id?: string
          preview?: string
          recipient_id?: string
          sender_id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: []
      }
      recently_viewed: {
        Row: {
          id: string
          listing_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          listing_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          id?: string
          listing_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recently_viewed_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          admin_notes: string | null
          created_at: string
          details: string | null
          id: string
          listing_id: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          reviewer_id: string
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          reviewer_id: string
          seller_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          reviewer_id?: string
          seller_id?: string
        }
        Relationships: []
      }
      seller_verifications: {
        Row: {
          review_reason: string
          reviewed_by: string | null
          revoked_at: string | null
          seller_id: string
          verified: boolean
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          review_reason: string
          reviewed_by?: string | null
          revoked_at?: string | null
          seller_id: string
          verified?: boolean
          verified_at?: string | null
        }
        Update: {
          review_reason?: string
          reviewed_by?: string | null
          revoked_at?: string | null
          seller_id?: string
          verified?: boolean
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_verifications_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          category: string
          created_at: string
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id: string
          position?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          position?: number
        }
        Relationships: []
      }
      user_push_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
          role?: Database["public"]["Enums"]["app_role"]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_audit: {
        Args: { _limit?: number; _offset?: number }
        Returns: {
          action: string
          admin_name: string
          created_at: string
          id: string
          reason: string
          target_id: string
          target_type: string
          total_count: number
        }[]
      }
      admin_list_listings: {
        Args: {
          _category?: string
          _limit?: number
          _offset?: number
          _province?: string
          _search?: string
          _since?: string
          _sort?: string
          _status?: string
        }
        Returns: {
          category: string
          city: string
          created_at: string
          currency: string
          favorites_count: number
          id: string
          image_url: string
          price: number
          province: string
          rejection_reason: string
          report_count: number
          seller_banned: boolean
          seller_id: string
          seller_name: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          total_count: number
          view_count: number
        }[]
      }
      admin_list_reports: {
        Args: {
          _limit?: number
          _offset?: number
          _search?: string
          _status?: string
          _type?: string
        }
        Returns: {
          admin_notes: string
          created_at: string
          details: string
          id: string
          listing_id: string
          listing_status: Database["public"]["Enums"]["listing_status"]
          listing_title: string
          reason: string
          reported_user_id: string
          reported_user_name: string
          reporter_id: string
          reporter_name: string
          status: string
          total_count: number
        }[]
      }
      admin_list_users: {
        Args: {
          _limit?: number
          _offset?: number
          _search?: string
          _status?: string
        }
        Returns: {
          active_count: number
          avatar_url: string
          banned_reason: string
          created_at: string
          display_name: string
          id: string
          is_admin: boolean
          is_banned: boolean
          last_seen: string
          listing_count: number
          province: string
          rating_avg: number
          rating_count: number
          report_count: number
          sold_count: number
          total_count: number
        }[]
      }
      admin_listing_history: {
        Args: { _limit?: number; _listing_id: string; _offset?: number }
        Returns: Json
      }
      admin_permissions: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_review_action: {
        Args: { _action: string; _listing_id: string; _reason: string }
        Returns: undefined
      }
      admin_review_listings: {
        Args: {
          _category?: string
          _limit?: number
          _offset?: number
          _province?: string
          _reason?: string
          _scope?: string
          _search?: string
          _since?: string
          _sort?: string
          _status?: string
        }
        Returns: Json
      }
      admin_set_listing_status: {
        Args: { _listing_id: string; _reason?: string; _status: string }
        Returns: undefined
      }
      admin_set_moderator: {
        Args: { _enabled: boolean; _reason: string; _user_id: string }
        Returns: undefined
      }
      admin_set_seller_verification: {
        Args: {
          _real_review?: boolean
          _reason: string
          _seller_id: string
          _verified: boolean
        }
        Returns: undefined
      }
      admin_set_user_banned: {
        Args: { _banned: boolean; _reason?: string; _user_id: string }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_update_report: {
        Args: { _note?: string; _report_id: string; _status: string }
        Returns: undefined
      }
      admin_verification_details: {
        Args: { _seller_ids: string[] }
        Returns: {
          review_reason: string
          reviewed_by: string | null
          revoked_at: string | null
          seller_id: string
          verified: boolean
          verified_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "seller_verifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      am_i_blocked_by: { Args: { _other_id: string }; Returns: boolean }
      claim_listing_push: {
        Args: { _limit?: number; _worker: string }
        Returns: {
          attempts: number
          created_at: string
          delivered_tokens: string[]
          id: string
          last_error: string | null
          listing_id: string
          locked_by: string | null
          locked_until: string | null
          notification_id: string
          recipient_id: string
          sent_at: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "listing_push_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_moderation_jobs: {
        Args: { _limit?: number; _worker: string }
        Returns: {
          attempts: number
          listing_id: string
          locked_until: string | null
          processed_revision: number
          revision: number
          updated_at: string
          worker: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "moderation_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_push_outbox: {
        Args: { _limit?: number; _worker: string }
        Returns: {
          attempts: number
          conversation_id: string
          created_at: string
          delivered_tokens: string[]
          fcm_message_id: string | null
          id: string
          last_error: string | null
          locked_by: string | null
          locked_until: string | null
          message_id: string
          preview: string
          recipient_id: string
          sender_id: string
          sent_at: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_message_for_everyone: {
        Args: { _message_id: string }
        Returns: undefined
      }
      delete_message_for_me: {
        Args: { _message_id: string }
        Returns: undefined
      }
      edit_message: {
        Args: { _body: string; _message_id: string }
        Returns: undefined
      }
      ensure_profile: { Args: Record<PropertyKey, never>; Returns: undefined }
      get_my_phone: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_profile_extras: {
        Args: Record<PropertyKey, never>
        Returns: {
          district: string
          village: string
          whatsapp: string
        }[]
      }
      get_or_create_conversation: {
        Args: { _listing_id: string; _seller_id: string }
        Returns: string
      }
      get_seller_phone: { Args: { _seller_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heartbeat: { Args: Record<PropertyKey, never>; Returns: undefined }
      increment_listing_views: {
        Args: { _listing_id: string }
        Returns: undefined
      }
      is_moderator: { Args: { _uid: string }; Returns: boolean }
      log_admin_action: {
        Args: {
          _action: string
          _admin: string
          _reason: string
          _target_id: string
          _target_type: string
        }
        Returns: undefined
      }
      mark_conversation_read: { Args: { _conv_id: string }; Returns: undefined }
      moderation_context: { Args: { _listing_id: string }; Returns: Json }
      moderation_duplicate_photo: {
        Args: { _listing_id: string }
        Returns: boolean
      }
      moderation_normalized_title: { Args: { _text: string }; Returns: string }
      notify_expiring_listings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      public_seller_verification: {
        Args: { _seller_id: string }
        Returns: Json
      }
      record_listing_push_delivery: {
        Args: { _id: string; _token: string; _worker: string }
        Returns: undefined
      }
      record_push_delivery: {
        Args: {
          _fcm_message_id: string
          _id: string
          _token: string
          _worker: string
        }
        Returns: undefined
      }
      register_push_token: {
        Args: { _platform?: string; _token: string }
        Returns: Json
      }
      remove_push_token: { Args: { _token: string }; Returns: undefined }
      require_moderator: { Args: Record<PropertyKey, never>; Returns: string }
      set_conversation_archived: {
        Args: { _archived: boolean; _conv_id: string }
        Returns: undefined
      }
      settle_listing_push: {
        Args: {
          _error?: string
          _id: string
          _outcome: string
          _retry_after?: number
          _worker: string
        }
        Returns: undefined
      }
      settle_moderation_job: {
        Args: {
          _listing_id: string
          _reasons: string[]
          _revision: number
          _signature: string
          _success: boolean
          _worker: string
        }
        Returns: undefined
      }
      settle_push_outbox: {
        Args: {
          _error?: string
          _id: string
          _outcome: string
          _retry_after?: number
          _worker: string
        }
        Returns: undefined
      }
      unregister_push_token: { Args: { _token: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      listing_status:
        | "active"
        | "pending"
        | "sold"
        | "rejected"
        | "expired"
        | "draft"
        | "suspended"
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
      app_role: ["admin", "moderator", "user"],
      listing_status: [
        "active",
        "pending",
        "sold",
        "rejected",
        "expired",
        "draft",
        "suspended",
      ],
    },
  },
} as const
