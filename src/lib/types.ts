export type ContentStatus = "draft" | "pending" | "approved" | "changes" | "scheduled" | "published";
export type ContentKind = "reel" | "post" | "story";
export type BusinessType = "beauty" | "barber" | "studio";

export type Business = {
  id: string;
  name: string;
  type: BusinessType;
  plan: "starter" | "essentiel" | "full" | "founding";
  city: string | null;
  instagram: string | null;
  booking_url: string | null;
};

export type ContentItem = {
  id: string;
  business_id: string;
  publish_on: string;
  publish_at: string;
  kind: ContentKind;
  title: string;
  caption: string | null;
  media_url: string | null;
  status: ContentStatus;
  owner_feedback: string | null;
};
