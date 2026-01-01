import { useState } from "react";
import { Box, Paper, IconButton, Slider, Typography, Select, MenuItem, FormControl, InputLabel, Button } from "@mui/material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  PlayArrow,
  Pause,
  SkipPrevious,
  SkipNext,
  FastRewind,
  FastForward,
  ZoomIn,
  ZoomOut,
  KeyboardArrowUp,
  KeyboardArrowDown,
} from "@mui/icons-material";
import { format, differenceInMinutes } from "date-fns";

interface TimelinePlayerProps {
  startDate: Date;
  endDate: Date;
  currentTime: Date;
  isPlaying: boolean;
  playbackSpeed: number;
  zoomLevel: number;
  progress: number;
  onDateRangeChange: (start: Date, end: Date) => void;
  onCurrentTimeChange: (time: Date) => void;
  onTogglePlay: () => void;
  onPlaybackSpeedChange: (speed: number) => void;
  onZoomLevelChange: (level: number) => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
}

export const TimelinePlayer = ({
  startDate,
  endDate,
  currentTime,
  isPlaying,
  playbackSpeed,
  zoomLevel,
  progress,
  onDateRangeChange,
  onCurrentTimeChange,
  onTogglePlay,
  onPlaybackSpeedChange,
  onZoomLevelChange,
  onStepForward,
  onStepBackward,
  onJumpToStart,
  onJumpToEnd,
}: TimelinePlayerProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleSliderChange = (_: Event, value: number | number[]) => {
    const val = Array.isArray(value) ? value[0] : value;
    const totalMs = endDate.getTime() - startDate.getTime();
    const newTime = new Date(startDate.getTime() + (val / 100) * totalMs);
    onCurrentTimeChange(newTime);
  };

  const getZoomLabel = () => {
    switch (zoomLevel) {
      case 1: return "Full Range";
      case 2: return "1 Week";
      case 3: return "1 Day";
      case 4: return "6 Hours";
      case 5: return "1 Hour";
      default: return "Full Range";
    }
  };

  // Calculate visible range based on zoom level
  const getVisibleRange = () => {
    const totalMinutes = differenceInMinutes(endDate, startDate);
    let visibleMinutes: number;

    switch (zoomLevel) {
      case 1: visibleMinutes = totalMinutes; break;
      case 2: visibleMinutes = 7 * 24 * 60; break; // 1 week
      case 3: visibleMinutes = 24 * 60; break; // 1 day
      case 4: visibleMinutes = 6 * 60; break; // 6 hours
      case 5: visibleMinutes = 60; break; // 1 hour
      default: visibleMinutes = totalMinutes;
    }

    const halfVisible = visibleMinutes / 2;
    const currentMs = currentTime.getTime();

    let rangeStart = new Date(currentMs - halfVisible * 60 * 1000);
    let rangeEnd = new Date(currentMs + halfVisible * 60 * 1000);

    // Clamp to bounds
    if (rangeStart < startDate) {
      rangeStart = startDate;
      rangeEnd = new Date(startDate.getTime() + visibleMinutes * 60 * 1000);
    }
    if (rangeEnd > endDate) {
      rangeEnd = endDate;
      rangeStart = new Date(endDate.getTime() - visibleMinutes * 60 * 1000);
    }

    return { rangeStart, rangeEnd };
  };

  const { rangeStart, rangeEnd } = getVisibleRange();

  // Collapsed view - minimal floating button
  if (isCollapsed) {
    return (
      <Button
        variant="contained"
        onClick={() => setIsCollapsed(false)}
        startIcon={<KeyboardArrowUp />}
        sx={{
          position: "fixed",
          bottom: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 1000,
          backgroundColor: "rgba(30, 30, 30, 0.95)",
          color: "#fff",
          "&:hover": {
            backgroundColor: "rgba(50, 50, 50, 0.95)",
          },
        }}
      >
        Show Timeline
      </Button>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Paper
        elevation={8}
        sx={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          p: 2,
          backgroundColor: "rgba(30, 30, 30, 0.95)",
          backdropFilter: "blur(10px)",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          zIndex: 1000,
        }}
      >
        {/* Collapse button - top center */}
        <IconButton
          onClick={() => setIsCollapsed(true)}
          sx={{
            position: "absolute",
            top: -18,
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "rgba(30, 30, 30, 0.95)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderBottom: "none",
            borderRadius: "8px 8px 0 0",
            color: "#888",
            padding: "2px 16px",
            "&:hover": {
              color: "#fff",
              backgroundColor: "rgba(50, 50, 50, 0.95)",
            },
          }}
        >
          <KeyboardArrowDown />
        </IconButton>

        {/* Top row: Date pickers and current time */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: "#888", minWidth: 120 }}>
            Historical Playback
          </Typography>

          <DatePicker
            label="Start Date"
            value={startDate}
            onChange={(date) => date && onDateRangeChange(date, endDate)}
            slotProps={{
              textField: { size: "small", sx: { width: 160 } },
            }}
          />

          <DatePicker
            label="End Date"
            value={endDate}
            onChange={(date) => date && onDateRangeChange(startDate, date)}
            slotProps={{
              textField: { size: "small", sx: { width: 160 } },
            }}
          />

          <Box sx={{ flexGrow: 1 }} />

          <Typography
            variant="h6"
            sx={{
              color: "#4CAF50",
              fontFamily: "monospace",
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              px: 2,
              py: 0.5,
              borderRadius: 1,
            }}
          >
            {format(currentTime, "MMM d, yyyy HH:mm")}
          </Typography>
        </Box>

        {/* Middle row: Timeline slider with zoom */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <IconButton
            size="small"
            onClick={() => onZoomLevelChange(zoomLevel - 1)}
            disabled={zoomLevel <= 1}
            sx={{ color: "#888" }}
          >
            <ZoomOut />
          </IconButton>

          <Box sx={{ flexGrow: 1, px: 2 }}>
            <Slider
              value={progress}
              onChange={handleSliderChange}
              sx={{
                color: "#4CAF50",
                "& .MuiSlider-thumb": {
                  width: 16,
                  height: 16,
                  "&:hover, &.Mui-focusVisible": {
                    boxShadow: "0 0 0 8px rgba(76, 175, 80, 0.16)",
                  },
                },
                "& .MuiSlider-rail": {
                  backgroundColor: "#444",
                },
              }}
            />
            <Box sx={{ display: "flex", justifyContent: "space-between", mt: -0.5 }}>
              <Typography variant="caption" sx={{ color: "#666" }}>
                {format(rangeStart, "MMM d HH:mm")}
              </Typography>
              <Typography variant="caption" sx={{ color: "#666" }}>
                {format(rangeEnd, "MMM d HH:mm")}
              </Typography>
            </Box>
          </Box>

          <IconButton
            size="small"
            onClick={() => onZoomLevelChange(zoomLevel + 1)}
            disabled={zoomLevel >= 5}
            sx={{ color: "#888" }}
          >
            <ZoomIn />
          </IconButton>

          <Typography
            variant="caption"
            sx={{
              color: "#888",
              minWidth: 80,
              textAlign: "center",
              backgroundColor: "rgba(255, 255, 255, 0.05)",
              px: 1,
              py: 0.5,
              borderRadius: 1,
            }}
          >
            {getZoomLabel()}
          </Typography>
        </Box>

        {/* Bottom row: Playback controls */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
          <IconButton onClick={onJumpToStart} sx={{ color: "#888" }}>
            <SkipPrevious />
          </IconButton>

          <IconButton onClick={onStepBackward} sx={{ color: "#888" }}>
            <FastRewind />
          </IconButton>

          <Button
            variant="contained"
            onClick={onTogglePlay}
            startIcon={isPlaying ? <Pause /> : <PlayArrow />}
            sx={{
              minWidth: 120,
              backgroundColor: isPlaying ? "#f44336" : "#4CAF50",
              "&:hover": {
                backgroundColor: isPlaying ? "#d32f2f" : "#388E3C",
              },
            }}
          >
            {isPlaying ? "Pause" : "Play"}
          </Button>

          <IconButton onClick={onStepForward} sx={{ color: "#888" }}>
            <FastForward />
          </IconButton>

          <IconButton onClick={onJumpToEnd} sx={{ color: "#888" }}>
            <SkipNext />
          </IconButton>

          <Box sx={{ mx: 2 }} />

          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel sx={{ color: "#888" }}>Speed</InputLabel>
            <Select
              value={playbackSpeed}
              onChange={(e) => onPlaybackSpeedChange(e.target.value as number)}
              label="Speed"
              sx={{ color: "#fff" }}
            >
              <MenuItem value={0.5}>0.5x</MenuItem>
              <MenuItem value={1}>1x</MenuItem>
              <MenuItem value={2}>2x</MenuItem>
              <MenuItem value={5}>5x</MenuItem>
              <MenuItem value={10}>10x</MenuItem>
              <MenuItem value={15}>15x</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>
    </LocalizationProvider>
  );
};
