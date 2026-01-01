import { Paper, Typography, IconButton, Box, Divider } from "@mui/material";
import { Close } from "@mui/icons-material";
import type { SelectedFeature } from "../types";
import { format } from "date-fns";

interface InfoPanelProps {
  feature: SelectedFeature;
  onClose: () => void;
}

export const InfoPanel = ({ feature, onClose }: InfoPanelProps) => {
  const getTitle = () => {
    switch (feature.type) {
      case "crash":
        return "Crash Details";
      case "jam":
        return "Traffic Jam Details";
      case "incident":
        return "Incident Details";
      default:
        return "Details";
    }
  };

  const getColor = () => {
    switch (feature.type) {
      case "crash":
        return "#f44336";
      case "jam":
        return "#FF5722";
      case "incident":
        return "#FFD700";
      default:
        return "#4CAF50";
    }
  };

  const formatTimestamp = (ts: string | undefined) => {
    if (!ts) return "N/A";
    try {
      return format(new Date(ts), "MMM d, yyyy HH:mm:ss");
    } catch {
      return ts;
    }
  };

  const props = feature.properties;

  return (
    <Paper
      elevation={8}
      sx={{
        position: "fixed",
        bottom: 180,
        right: 16,
        width: 350,
        backgroundColor: "rgba(30, 30, 30, 0.95)",
        backdropFilter: "blur(10px)",
        border: `2px solid ${getColor()}`,
        borderRadius: 2,
        overflow: "hidden",
        zIndex: 1000,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: 1.5,
          backgroundColor: getColor(),
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: "bold", color: "#fff" }}>
          {getTitle()}
        </Typography>
        <IconButton size="small" onClick={onClose} sx={{ color: "#fff" }}>
          <Close />
        </IconButton>
      </Box>

      {/* Content */}
      <Box sx={{ p: 2 }}>
        {/* Timestamp */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" sx={{ color: "#888" }}>
            Time
          </Typography>
          <Typography variant="body2" sx={{ color: "#fff" }}>
            {formatTimestamp(
              "timestamp" in props ? props.timestamp : "event_time" in props ? props.event_time : undefined
            )}
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.1)", my: 1 }} />

        {/* Description */}
        {"description" in props && props.description && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: "#888" }}>
              Description
            </Typography>
            <Typography variant="body2" sx={{ color: "#fff" }}>
              {props.description}
            </Typography>
          </Box>
        )}

        {/* County */}
        {"county" in props && props.county && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: "#888" }}>
              County
            </Typography>
            <Typography variant="body2" sx={{ color: "#fff" }}>
              {props.county}
            </Typography>
          </Box>
        )}

        {/* Severity (for crashes/incidents) */}
        {"severity" in props && props.severity && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: "#888" }}>
              Severity
            </Typography>
            <Typography variant="body2" sx={{ color: "#fff" }}>
              {props.severity}
            </Typography>
          </Box>
        )}

        {/* District */}
        {"district" in props && props.district && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: "#888" }}>
              District
            </Typography>
            <Typography variant="body2" sx={{ color: "#fff" }}>
              {props.district}
            </Typography>
          </Box>
        )}

        {/* Jam-specific fields */}
        {feature.type === "jam" && "speeds" in props && (
          <>
            {"qlength" in props && props.qlength !== "Unknown" && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" sx={{ color: "#888" }}>
                  Queue Length
                </Typography>
                <Typography variant="body2" sx={{ color: "#fff" }}>
                  {props.qlength} miles
                </Typography>
              </Box>
            )}
          </>
        )}

        {/* ID */}
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" sx={{ color: "#666", fontSize: 10 }}>
            ID: {props.id}
          </Typography>
        </Box>
      </Box>
    </Paper>
  );
};
