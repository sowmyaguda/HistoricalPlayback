// TITAN API Service - fetches historical data from Missouri TITAN BigQuery API
// New job-based flow: Submit job → Poll status → Get CSV URLs

// Parse timestamp that could be:
// 1. Millisecond timestamp (number or numeric string like "1735488420000")
// 2. Date string like "2025-12-29 12:47:00" or "2025-12-29 12:47:00 UTC"
// Returns milliseconds since epoch, or NaN if invalid
const parseTimestamp = (ts: string): number => {
  if (!ts || ts === "NaN" || ts === "null" || ts === "undefined" || ts === "") {
    return NaN;
  }

  // Check if it's a numeric string (milliseconds timestamp)
  if (/^\d+$/.test(ts)) {
    const millis = parseInt(ts, 10);
    // Sanity check: should be a reasonable timestamp (after year 2000, before 2100)
    if (millis > 946684800000 && millis < 4102444800000) {
      return millis;
    }
  }

  // Try parsing as date string like "2025-12-29 12:47:00" or "2025-12-29 12:47:00 UTC"
  // Remove UTC suffix if present - treat all timestamps as local time for consistent playback
  let cleanTs = ts.trim();
  if (cleanTs.endsWith(" UTC")) {
    cleanTs = cleanTs.replace(" UTC", ""); // Strip UTC, treat as local time
  }
  const isoString = cleanTs.replace(" ", "T");
  const parsed = new Date(isoString).getTime();

  return parsed;
};

// Filter features by current playback time (client-side)
// Events appear when their timestamp is reached and stay visible for durationMinutes
export const filterByCurrentTime = <T extends { properties: { timestamp?: string; event_time?: string; event_time_hist?: string; id?: string } }>(
  features: T[],
  currentTime: Date,
  durationMinutes: number = 60
): T[] => {
  const durationMs = durationMinutes * 60 * 1000;
  const currentMs = currentTime.getTime();

  return features.filter((feature) => {
    const ts = feature.properties.timestamp || feature.properties.event_time || feature.properties.event_time_hist;
    const featureTime = parseTimestamp(ts || "");

    if (!isNaN(featureTime)) {
      const hasOccurred = currentMs >= featureTime;
      const notCleared = currentMs <= featureTime + durationMs;
      return hasOccurred && notCleared;
    }

    return false;
  });
};

// Use Vite proxy to bypass CORS
const TITAN_API_BASE = "/api/titan";
const TITAN_QUERY_URL = `${TITAN_API_BASE}/bq/query`;
const TITAN_USER = "1eRY2sulgwXYQPvnvZabEb2yfBb2";

// Convert GCS URLs to use our proxy (to bypass CORS)
const proxyGcsUrl = (url: string): string => {
  if (url.startsWith("https://storage.googleapis.com/")) {
    return url.replace("https://storage.googleapis.com/", "/api/gcs/");
  }
  return url;
};

interface TitanQueryPayload {
  table: string;
  select: string[];
  filters?: Record<string, string[]>;
  time_range: {
    column: string;
    start: string;
    end: string;
  };
  aggv?: {
    interval: number;
    methods: string[];
    columns: string[];
  };
  jam?: {
    column: string;
    start: number;
    end: number;
  };
  static?: {
    table: string;
  };
  user: string;
  website: string;
}

interface JobSubmitResponse {
  job_id: string;
}

interface JobStatusResponse {
  status: "pending" | "running" | "done" | "failed";
  stage?: string;
  progress_msg?: string;
  final_csv_url?: string;
  static_csv_url?: string;
  error?: string;
}

// Format date for API (YYYY-MM-DD HH:mm:ss)
const formatDateForApi = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// Parse CSV text to array of objects
const parseCSV = (csvText: string): Record<string, string>[] => {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    // Handle CSV with potential commas in quoted fields
    const values: string[] = [];
    let current = "";
    let inQuotes = false;

    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim().replace(/"/g, ""));
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim().replace(/"/g, ""));

    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    rows.push(row);
  }

  return rows;
};

// Submit a job and poll until completion
const submitAndWaitForJob = async (
  payload: TitanQueryPayload,
  label: string,
  maxWaitMs: number = 120000
): Promise<JobStatusResponse> => {
  // Submit job
  const submitResp = await fetch(TITAN_QUERY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!submitResp.ok) {
    throw new Error(`Failed to submit ${label} job: ${submitResp.status}`);
  }

  const { job_id } = (await submitResp.json()) as JobSubmitResponse;

  // Poll for completion
  const statusUrl = `${TITAN_API_BASE}/bq/job/${job_id}`;
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitMs) {
    const statusResp = await fetch(statusUrl);
    const job = (await statusResp.json()) as JobStatusResponse;

    if (job.status === "done") {
      return job;
    }

    if (job.status === "failed") {
      throw new Error(`${label} job failed: ${job.error}`);
    }

    // Wait 3 seconds before polling again
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  throw new Error(`${label} job timed out after ${maxWaitMs / 1000}s`);
};

// Fetch crashes from Transcore
export const fetchCrashesFromApi = async (
  startDate: Date,
  endDate: Date
): Promise<GeoJSON.FeatureCollection> => {
  const payload: TitanQueryPayload = {
    table: "black-velocity-286217.RIDSI_DATABASE.TRANSCORE_INCIDENT_BATCH",
    select: ["uuid", "pub_millis", "event_class", "latitude", "longitude"],
    filters: {
      event_class: ["ACCIDENT"],
    },
    time_range: {
      column: "pub_millis",
      start: formatDateForApi(startDate),
      end: formatDateForApi(endDate),
    },
    user: TITAN_USER,
    website: "titan",
  };

  try {
    const job = await submitAndWaitForJob(payload, "Crashes");

    if (!job.final_csv_url) {
      return { type: "FeatureCollection", features: [] };
    }

    const csvUrl = proxyGcsUrl(job.final_csv_url);
    const csvResp = await fetch(csvUrl);
    const csvText = await csvResp.text();
    const rows = parseCSV(csvText);

    const features: GeoJSON.Feature[] = rows
      .map((row) => {
        const lat = parseFloat(row.latitude);
        const lon = parseFloat(row.longitude);

        if (isNaN(lat) || isNaN(lon)) return null;

        return {
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [lon, lat],
          },
          properties: {
            id: row.uuid || "",
            description: row.event_class || "Crash",
            severity: row.event_class || "Unknown",
            timestamp: row.pub_millis || "",
          },
        };
      })
      .filter(Boolean) as GeoJSON.Feature[];

    return { type: "FeatureCollection", features };
  } catch {
    return { type: "FeatureCollection", features: [] };
  }
};

// Fetch incidents (same as crashes but different event types if needed)
export const fetchIncidentsFromApi = async (
  startDate: Date,
  endDate: Date
): Promise<GeoJSON.FeatureCollection> => {
  // For now, return empty - can add different incident types later
  return { type: "FeatureCollection", features: [] };
};

// Parse WKT LineString to coordinate array
const parseWktLineString = (wkt: string): number[][] | null => {
  // Format: LINESTRING(-90.123 38.456, -90.124 38.457, ...)
  const match = wkt.match(/LINESTRING\s*\(([^)]+)\)/i);
  if (!match) return null;

  const coordPairs = match[1].split(",").map((pair) => pair.trim());
  const coordinates: number[][] = [];

  for (const pair of coordPairs) {
    const [lng, lat] = pair.split(/\s+/).map(parseFloat);
    if (!isNaN(lng) && !isNaN(lat)) {
      coordinates.push([lng, lat]);
    }
  }

  return coordinates.length >= 2 ? coordinates : null;
};

// Fetch jams/probe from HERE with static geometry
export const fetchJamsFromApi = async (
  startDate: Date,
  endDate: Date
): Promise<GeoJSON.FeatureCollection> => {
  const payload: TitanQueryPayload = {
    table: "black-velocity-286217.RIDSI_DATABASE.HERE",
    select: [
      "pub_millis",
      "tmc",
      "ss_speed",
      "segment_id",
      "ss_id",
      "ss_free_flow",
      "ss_length",
      "roadway_name",
    ],
    time_range: {
      column: "pub_millis",
      start: formatDateForApi(startDate),
      end: formatDateForApi(endDate),
    },
    aggv: {
      interval: 15,
      methods: ["avg", "avg"],
      columns: ["ss_speed", "ss_free_flow"],
    },
    jam: {
      column: "ss_jam_factor",
      start: 9,  // Only most severe congestion (9-10) to reduce data volume
      end: 10,
    },
    static: {
      table: "black-velocity-286217.RIDSI_DATABASE.HERE_STATIC",
    },
    user: TITAN_USER,
    website: "titan",
  };

  try {
    const job = await submitAndWaitForJob(payload, "Jams/Probe", 180000); // 3 min timeout

    if (!job.final_csv_url) {
      return { type: "FeatureCollection", features: [] };
    }

    // Fetch probe data CSV
    const probeUrl = proxyGcsUrl(job.final_csv_url);
    const probeResp = await fetch(probeUrl);
    const probeCsv = await probeResp.text();
    const probeRows = parseCSV(probeCsv);

    // Fetch static geometry CSV if available
    let staticMap: Map<string, string> = new Map();
    if (job.static_csv_url) {
      const staticUrl = proxyGcsUrl(job.static_csv_url);
      const staticResp = await fetch(staticUrl);
      const staticCsv = await staticResp.text();
      const staticRows = parseCSV(staticCsv);

      // Build map of ss_id -> geometry
      for (const row of staticRows) {
        const ssId = row.ss_id || row.subsegment_id;
        const geom = row.geometry;
        if (ssId && geom) {
          staticMap.set(ssId, geom);
        }
      }
    }

    // Join probe data with static geometry
    const features: GeoJSON.Feature[] = [];
    let matched = 0;
    let unmatched = 0;

    for (const row of probeRows) {
      const ssId = row.ss_id;
      const wkt = staticMap.get(ssId);

      if (!wkt) {
        unmatched++;
        continue;
      }

      const coordinates = parseWktLineString(wkt);
      if (!coordinates) {
        unmatched++;
        continue;
      }

      matched++;
      features.push({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates,
        },
        properties: {
          id: ssId,
          name: row.roadway_name || "Unknown Road",
          status: row.avg_ss_speed || row.ss_speed || "Unknown",
          description: row.roadway_name || "",
          event_time: row.interval_bucket || row.pub_millis || "",
          tmc: row.tmc || "",
          ss_speed: row.avg_ss_speed || row.ss_speed || "",
          ss_free_flow: row.avg_ss_free_flow || row.ss_free_flow || "",
        },
      });
    }

    return { type: "FeatureCollection", features };
  } catch {
    return { type: "FeatureCollection", features: [] };
  }
};
