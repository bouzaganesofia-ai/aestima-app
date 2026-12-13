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

// Words that change with the business type (one core, several verticals)
export const VOCAB: Record<BusinessType, { client: string; service: string; label: string }> = {
  beauty: { client: "cliente", service: "prestation", label: "Institut de beauté" },
  barber: { client: "client", service: "coupe", label: "Barbier" },
  studio: { client: "membre", service: "cours", label: "Studio pilates / yoga" },
};

export const STATUS_LABEL: Record<ContentStatus, string> = {
  draft: "Brouillon",
  pending: "À valider",
  approved: "Validé",
  changes: "Modification demandée",
  scheduled: "Programmé",
  published: "Publié",
};
