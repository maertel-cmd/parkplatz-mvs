import type { ResourceId } from "./resources";

export type Booking = {
  id: string;
  resource: ResourceId;
  name: string;
  start_at: string; // ISO (UTC)
  end_at: string; // ISO (UTC)
  series_id: string | null;
  created_at: string;
};

export type ActionState = { ok: boolean; message: string };

export const initialState: ActionState = { ok: false, message: "" };

export type Settings = {
  appTitle: string;
  appSubtitle: string;
  blocked: Record<ResourceId, boolean>;
};

export const DEFAULT_SETTINGS: Settings = {
  appTitle: "Parkplatz M‑VS",
  appSubtitle: "Parkplatz für Vertriebsservices & Friends",
  blocked: { parkplatz: false, toitoi: false },
};
