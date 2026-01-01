import type { FeatureCollection, Point, LineString } from "geojson";

export interface CrashProperties {
  id: string;
  description: string;
  severity: string;
  district: string;
  county: string;
  region: string;
  tmc: string;
  timestamp: string;
  request_millis: string;
}

export interface JamProperties {
  id: string;
  name: string;
  status: number | "Unknown";
  description: string;
  event_time: string;
  county: string;
  district: string;
  region: string;
  tmc: string;
  event_time_hist: string;
  speeds: string;
  qlength: number | "Unknown";
}

export interface IncidentProperties {
  id: string;
  description: string;
  severity: string;
  district: string;
  county: string;
  region: string;
  tmc: string;
  timestamp: string;
  request_millis: string;
}

export type CrashFeatureCollection = FeatureCollection<Point, CrashProperties>;
export type JamFeatureCollection = FeatureCollection<LineString, JamProperties>;
export type IncidentFeatureCollection = FeatureCollection<Point, IncidentProperties>;

export interface HistoricalPlaybackState {
  isHistoricalMode: boolean;
  startDate: Date;
  endDate: Date;
  currentTime: Date;
  isPlaying: boolean;
  playbackSpeed: number;
  zoomLevel: number;
}

export interface SelectedFeature {
  type: "crash" | "jam" | "incident";
  properties: CrashProperties | JamProperties | IncidentProperties;
  coordinates: number[];
}
