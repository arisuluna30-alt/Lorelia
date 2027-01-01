export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          banner_url: string | null;
          image_crops: Json;
          status: string;
          pronouns: string | null;
          birthday: string | null;
          discord_tag: string | null;
          bio: string;
          custom_html_css: string;
          is_admin: boolean;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string;
          avatar_url?: string | null;
          banner_url?: string | null;
          image_crops?: Json;
          status?: string;
          pronouns?: string | null;
          birthday?: string | null;
          discord_tag?: string | null;
          bio?: string;
          custom_html_css?: string;
          is_admin?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string;
          avatar_url?: string | null;
          banner_url?: string | null;
          image_crops?: Json;
          status?: string;
          pronouns?: string | null;
          birthday?: string | null;
          discord_tag?: string | null;
          bio?: string;
          custom_html_css?: string;
          is_admin?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      rpgs: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          folder_name: string;
          cover_url: string | null;
          banner_url: string | null;
          description: string;
          visibility: "public" | "private";
          age_rating: "SFW" | "NSFW";
          roles_public: boolean;
          allow_frames: boolean;
          info_html: string;
          image_crops: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          folder_name?: string;
          cover_url?: string | null;
          banner_url?: string | null;
          description?: string;
          visibility?: "public" | "private";
          age_rating?: "SFW" | "NSFW";
          roles_public?: boolean;
          allow_frames?: boolean;
          info_html?: string;
          image_crops?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          folder_name?: string;
          cover_url?: string | null;
          banner_url?: string | null;
          description?: string;
          visibility?: "public" | "private";
          age_rating?: "SFW" | "NSFW";
          roles_public?: boolean;
          allow_frames?: boolean;
          info_html?: string;
          image_crops?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      characters: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          title: string;
          main_image_url: string | null;
          avatar_url: string | null;
          image_crops: Json;
          age: string;
          gender: string;
          accent_color: string;
          writing_style: string;
          is_open: boolean;
          html_bio: string;
          bio: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          title?: string;
          main_image_url?: string | null;
          avatar_url?: string | null;
          image_crops?: Json;
          age?: string;
          gender?: string;
          accent_color?: string;
          writing_style?: string;
          is_open?: boolean;
          html_bio?: string;
          bio?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          title?: string;
          main_image_url?: string | null;
          avatar_url?: string | null;
          image_crops?: Json;
          age?: string;
          gender?: string;
          accent_color?: string;
          writing_style?: string;
          is_open?: boolean;
          html_bio?: string;
          bio?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      frames: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          html_template: string;
          preview_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          html_template?: string;
          preview_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          html_template?: string;
          preview_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      rpg_posts: {
        Row: {
          id: string;
          rpg_id: string;
          user_id: string;
          role_id: string | null;
          character_id: string | null;
          frame_id: string | null;
          content: string;
          rendered_html: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          user_id: string;
          role_id?: string | null;
          character_id?: string | null;
          frame_id?: string | null;
          content: string;
          rendered_html?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          user_id?: string;
          role_id?: string | null;
          character_id?: string | null;
          frame_id?: string | null;
          content?: string;
          rendered_html?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      rpg_members: {
        Row: {
          rpg_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          rpg_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          rpg_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      rpg_requests: {
        Row: {
          id: string;
          rpg_id: string;
          created_by: string;
          title: string;
          description: string;
          is_open: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          created_by: string;
          title: string;
          description?: string;
          is_open?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          created_by?: string;
          title?: string;
          description?: string;
          is_open?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rpg_applications: {
        Row: {
          id: string;
          rpg_id: string;
          request_id: string | null;
          role_id: string | null;
          applicant_id: string;
          character_id: string | null;
          character_name: string | null;
          character_avatar_url: string | null;
          proposed_character_name: string | null;
          message: string;
          status: "pending" | "accepted" | "rejected";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          request_id?: string | null;
          role_id?: string | null;
          applicant_id: string;
          character_id?: string | null;
          character_name?: string | null;
          character_avatar_url?: string | null;
          proposed_character_name?: string | null;
          message?: string;
          status?: "pending" | "accepted" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          request_id?: string | null;
          role_id?: string | null;
          applicant_id?: string;
          character_id?: string | null;
          character_name?: string | null;
          character_avatar_url?: string | null;
          proposed_character_name?: string | null;
          message?: string;
          status?: "pending" | "accepted" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rpg_roles: {
        Row: {
          id: string;
          rpg_id: string;
          user_id: string;
          character_id: string | null;
          name: string;
          title: string;
          main_image_url: string | null;
          avatar_url: string | null;
          image_crops: Json;
          age: string;
          gender: string;
          accent_color: string;
          writing_style: string;
          html_bio: string;
          bio: string;
          is_open: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          user_id: string;
          character_id?: string | null;
          name: string;
          title?: string;
          main_image_url?: string | null;
          avatar_url?: string | null;
          image_crops?: Json;
          age?: string;
          gender?: string;
          accent_color?: string;
          writing_style?: string;
          html_bio?: string;
          bio?: string;
          is_open?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          user_id?: string;
          character_id?: string | null;
          name?: string;
          title?: string;
          main_image_url?: string | null;
          avatar_url?: string | null;
          image_crops?: Json;
          age?: string;
          gender?: string;
          accent_color?: string;
          writing_style?: string;
          html_bio?: string;
          bio?: string;
          is_open?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      rpg_chapters: {
        Row: {
          id: string;
          rpg_id: string;
          user_id: string;
          title: string;
          description: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          user_id: string;
          title: string;
          description?: string;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          position?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      rpg_ooc_messages: {
        Row: {
          id: string;
          rpg_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          rpg_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          rpg_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          created_at: string;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          created_at?: string;
          read_at?: string | null;
        };
        Update: {
          id?: string;
          sender_id?: string;
          receiver_id?: string;
          content?: string;
          created_at?: string;
          read_at?: string | null;
        };
        Relationships: [];
      };
      community_groups: {
        Row: {
          id: string;
          owner_id: string | null;
          name: string;
          color: string;
          is_public: boolean;
          is_system: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string | null;
          name: string;
          color?: string;
          is_public?: boolean;
          is_system?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string | null;
          name?: string;
          color?: string;
          is_public?: boolean;
          is_system?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      community_group_members: {
        Row: {
          group_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          group_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          group_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      community_group_messages: {
        Row: {
          id: string;
          group_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          user_id: string;
          friend_id: string;
          is_favorite: boolean;
          created_at: string;
        };
        Insert: {
          user_id: string;
          friend_id: string;
          is_favorite?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          friend_id?: string;
          is_favorite?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      bulletin_posts: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          category: "SFW" | "NSFW" | "PWP";
          rpg_id: string | null;
          preview_url: string | null;
          image_crops: Json;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          category: "SFW" | "NSFW" | "PWP";
          rpg_id?: string | null;
          preview_url?: string | null;
          image_crops?: Json;
          content?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          category?: "SFW" | "NSFW" | "PWP";
          rpg_id?: string | null;
          preview_url?: string | null;
          image_crops?: Json;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      dashboard_news: {
        Row: {
          id: string;
          author_id: string | null;
          title: string;
          date: string;
          text: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          author_id?: string | null;
          title: string;
          date: string;
          text: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string | null;
          title?: string;
          date?: string;
          text?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      stories: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          description: string;
          fandom: string;
          genre: string;
          tags: string[];
          cover_url: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          title: string;
          description?: string;
          fandom?: string;
          genre?: string;
          tags?: string[];
          cover_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          title?: string;
          description?: string;
          fandom?: string;
          genre?: string;
          tags?: string[];
          cover_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      story_chapters: {
        Row: {
          id: string;
          story_id: string;
          position: number;
          title: string;
          content: string;
          content_format: "markdown" | "html";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          story_id: string;
          position?: number;
          title: string;
          content: string;
          content_format?: "markdown" | "html";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          story_id?: string;
          position?: number;
          title?: string;
          content?: string;
          content_format?: "markdown" | "html";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      story_kudos: {
        Row: {
          story_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          story_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          story_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      story_comments: {
        Row: {
          id: string;
          story_id: string;
          chapter_id: string;
          user_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          story_id: string;
          chapter_id: string;
          user_id: string;
          content: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          story_id?: string;
          chapter_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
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
      set_profile_admin: {
        Args: {
          p_username: string;
          p_is_admin: boolean;
        };
        Returns: undefined;
      };
      review_rpg_application: {
        Args: {
          p_application_id: string;
          p_accept: boolean;
        };
        Returns: undefined;
      };
      get_or_create_rpg_invite: {
        Args: {
          p_rpg_id: string;
        };
        Returns: string;
      };
      join_rpg_by_invite: {
        Args: {
          p_token: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
