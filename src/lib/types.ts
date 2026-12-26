export type Lang = "fr" | "en";
export type Plan = "starter" | "essentiel" | "full" | "founding";
export type ContentStatus = "draft" | "pending" | "approved" | "changes" | "scheduled" | "published";
export type ContentKind = "reel" | "post" | "story";
export type BusinessType = "beauty" | "barber" | "studio";

export type Business = {
  id: string;
  name: string;
  type: BusinessType;
  plan: Plan;
  city: string | null;
  instagram: string | null;
  booking_url: string | null;
  created_at: string;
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

export type TaskStatus = "todo" | "doing" | "waiting" | "review" | "done";
export type TaskOwner = "aestima" | "client";
export type DelayReason = "photos" | "access" | "time";

export type Task = {
  id: string;
  business_id: string | null;
  code: string | null;
  title: string | null;
  client_note: string | null;
  owner: TaskOwner;
  status: TaskStatus;
  due_on: string | null;
  original_due_on: string | null;
  delay_reason: DelayReason | null;
  hours: number;
  needs_approval: boolean;
  visible: boolean;
  requested_by_client: boolean;
  approved_by_client: boolean;
  done_at: string | null;
  updated_at: string;
  // Missing until migration 0008 is applied
  spent_min?: number;
  timer_started_at?: string | null;
};
export type NewTask = Pick<Task, "business_id" | "code" | "due_on" | "hours" | "needs_approval" | "owner"> & { plan_key: string };
export type TaskPatch = Partial<Pick<Task, "status" | "due_on" | "delay_reason" | "title" | "client_note" | "visible" | "hours" | "spent_min">>;

// What a private client link receives (see space_get in the migrations)
export type SpaceTask = Pick<Task, "id" | "code" | "title" | "client_note" | "owner" | "status" | "due_on" | "original_due_on" | "delay_reason" | "requested_by_client" | "approved_by_client"> & { done_on: string | null };
export type SpaceData = {
  channel: string; // name of the live channel
  business: Pick<Business, "name" | "type">;
  tasks: SpaceTask[];
  content: Omit<ContentItem, "business_id">[];
};
