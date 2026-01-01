import { useState, useEffect, useCallback } from "react";
import { ThemeProvider, createTheme, CssBaseline, Box, CircularProgress, Typography, Switch, FormControlLabel, Paper, ToggleButton, ToggleButtonGroup, Collapse, IconButton } from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import { MapView, TimelinePlayer, InfoPanel } from "./components";
import { useHistoricalPlayback } from "./hooks/useHistoricalPlayback";
import {
  fetchCrashesFromApi,
  fetchIncidentsFromApi,
  fetchJamsFromApi,
  filterByCurrentTime,
} from "./services/titanApiService";
import type {
  CrashFeatureCollection,
  JamFeatureCollection,
  IncidentFeatureCollection,
  SelectedFeature,
} from "./types";

const darkTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#4CAF50",
    },
  },
});

function App() {
  const playback = useHistoricalPlayback();

  // Raw data from TITAN API (full date range)
  const [allCrashes, setAllCrashes] = useState<CrashFeatureCollection>({
    type: "FeatureCollection",
    features: [],
  });
  const [allJams, setAllJams] = useState<JamFeatureCollection>({
    type: "FeatureCollection",
    features: [],
  });
  const [allIncidents, setAllIncidents] = useState<IncidentFeatureCollection>({
    type: "FeatureCollection",
    features: [],
  });

  // Loading state
  const [loading, setLoading] = useState(false);

  // Selected feature for info panel
  const [selectedFeature, setSelectedFeature] = useState<SelectedFeature | null>(null);

  // Layer visibility toggles
  const [showRadar, setShowRadar] = useState(true);
  const [showCrashes, setShowCrashes] = useState(true);
  const [showJams, setShowJams] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);

  // Map style: dark, light, or satellite
  const [mapStyle, setMapStyle] = useState<"dark" | "light" | "satellite">("dark");

  // Collapsible sections
  const [mapStyleOpen, setMapStyleOpen] = useState(true);
  const [layersOpen, setLayersOpen] = useState(true);

  // Fetch data when date range changes
  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const [crashes, jams, incidents] = await Promise.all([
        fetchCrashesFromApi(playback.startDate, playback.endDate),
        fetchJamsFromApi(playback.startDate, playback.endDate),
        fetchIncidentsFromApi(playback.startDate, playback.endDate),
      ]);

      setAllCrashes(crashes as CrashFeatureCollection);
      setAllJams(jams as JamFeatureCollection);
      setAllIncidents(incidents as IncidentFeatureCollection);
    } catch {
      // Error fetching data
    } finally {
      setLoading(false);
    }
  }, [playback.startDate, playback.endDate]);

  // Fetch on mount and date range change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filter all data by playback time (appear when they occur, disappear after X min)
  const filteredCrashFeatures = filterByCurrentTime(allCrashes.features, playback.currentTime, 60);
  const filteredJamFeatures = filterByCurrentTime(allJams.features, playback.currentTime, 15); // Shorter for performance
  const filteredIncidentFeatures = filterByCurrentTime(allIncidents.features, playback.currentTime, 60);


  const filteredCrashes = { ...allCrashes, features: filteredCrashFeatures };
  const filteredJams = { ...allJams, features: filteredJamFeatures };
  const filteredIncidents = { ...allIncidents, features: filteredIncidentFeatures };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ width: "100vw", height: "100vh", position: "relative" }}>
        {/* Map */}
        <MapView
          currentTime={playback.currentTime}
          crashes={filteredCrashes}
          jams={filteredJams}
          incidents={filteredIncidents}
          showRadar={showRadar}
          showCrashes={showCrashes}
          showJams={showJams}
          showIncidents={showIncidents}
          mapStyle={mapStyle}
          onFeatureSelect={setSelectedFeature}
        />

        {/* Layer Controls */}
        <Paper
          sx={{
            position: "absolute",
            top: 16,
            left: 16,
            p: 2,
            backgroundColor: "rgba(30, 30, 30, 0.9)",
            backdropFilter: "blur(10px)",
            borderRadius: 2,
          }}
        >
          {/* Map Style Selector */}
          <Box sx={{ mb: 1.5, pb: 1.5, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
              onClick={() => setMapStyleOpen(!mapStyleOpen)}
            >
              <Typography variant="subtitle2" sx={{ color: "#888" }}>
                Map Style
              </Typography>
              <IconButton size="small" sx={{ color: "#888", p: 0 }}>
                {mapStyleOpen ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
              </IconButton>
            </Box>
            <Collapse in={mapStyleOpen}>
              <Box sx={{ mt: 1 }}>
                <ToggleButtonGroup
                  value={mapStyle}
                  exclusive
                  onChange={(_, value) => value && setMapStyle(value)}
                  size="small"
                  sx={{
                    "& .MuiToggleButton-root": {
                      color: "#888",
                      borderColor: "rgba(255,255,255,0.2)",
                      px: 1.5,
                      py: 0.5,
                      fontSize: "0.75rem",
                      "&.Mui-selected": {
                        color: "#fff",
                        backgroundColor: "rgba(76, 175, 80, 0.3)",
                      },
                    },
                  }}
                >
                  <ToggleButton value="dark">Dark</ToggleButton>
                  <ToggleButton value="light">Light</ToggleButton>
                  <ToggleButton value="satellite">Satellite</ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Collapse>
          </Box>

          {/* Layers */}
          <Box sx={{ mb: 1.5 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
              onClick={() => setLayersOpen(!layersOpen)}
            >
              <Typography variant="subtitle2" sx={{ color: "#888" }}>
                Layers
              </Typography>
              <IconButton size="small" sx={{ color: "#888", p: 0 }}>
                {layersOpen ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
              </IconButton>
            </Box>
            <Collapse in={layersOpen}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, mt: 1 }}>
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={showRadar}
                      onChange={(e) => setShowRadar(e.target.checked)}
                    />
                  }
                  label={<Typography variant="body2">Radar</Typography>}
                />
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={showCrashes}
                      onChange={(e) => setShowCrashes(e.target.checked)}
                      sx={{ "& .MuiSwitch-switchBase.Mui-checked": { color: "#f44336" } }}
                    />
                  }
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#f44336" }} />
                      <Typography variant="body2">
                        Crashes ({filteredCrashes.features.length})
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={showJams}
                      onChange={(e) => setShowJams(e.target.checked)}
                      sx={{ "& .MuiSwitch-switchBase.Mui-checked": { color: "#FF5722" } }}
                    />
                  }
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 20, height: 4, backgroundColor: "#FF0000" }} />
                      <Typography variant="body2">
                        Jams ({filteredJams.features.length})
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={showIncidents}
                      onChange={(e) => setShowIncidents(e.target.checked)}
                      sx={{ "& .MuiSwitch-switchBase.Mui-checked": { color: "#FFD700" } }}
                    />
                  }
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FFD700" }} />
                      <Typography variant="body2">
                        Incidents ({filteredIncidents.features.length})
                      </Typography>
                    </Box>
                  }
                />
              </Box>
            </Collapse>
          </Box>

          {/* Data status */}
          <Box sx={{ mt: 2, pt: 1, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <Typography variant="caption" sx={{ color: "#666" }}>
              Total in range: {allCrashes.features.length + allJams.features.length + allIncidents.features.length}
            </Typography>
          </Box>
        </Paper>

        {/* Loading indicator */}
        {loading && (
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <CircularProgress size={60} />
            <Typography variant="h6">Loading historical data...</Typography>
          </Box>
        )}

        {/* Info Panel */}
        {selectedFeature && !playback.isPlaying && (
          <InfoPanel feature={selectedFeature} onClose={() => setSelectedFeature(null)} />
        )}

        {/* Timeline Player */}
        <TimelinePlayer
          startDate={playback.startDate}
          endDate={playback.endDate}
          currentTime={playback.currentTime}
          isPlaying={playback.isPlaying}
          playbackSpeed={playback.playbackSpeed}
          zoomLevel={playback.zoomLevel}
          progress={playback.progress}
          onDateRangeChange={playback.setDateRange}
          onCurrentTimeChange={playback.setCurrentTime}
          onTogglePlay={playback.togglePlay}
          onPlaybackSpeedChange={playback.setPlaybackSpeed}
          onZoomLevelChange={playback.setZoomLevel}
          onStepForward={playback.stepForward}
          onStepBackward={playback.stepBackward}
          onJumpToStart={playback.jumpToStart}
          onJumpToEnd={playback.jumpToEnd}
        />
      </Box>
    </ThemeProvider>
  );
}

export default App;
