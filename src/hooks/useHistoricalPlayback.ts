import { useState, useCallback, useEffect, useRef } from "react";
import type { HistoricalPlaybackState } from "../types";

// Default to December 1-2, 2025 (matches TITAN API BigQuery data and radar)
// All times in local time (CST) - jam UTC timestamps are converted to local
const INITIAL_STATE: HistoricalPlaybackState = {
  isHistoricalMode: true,
  startDate: new Date("2025-12-01T06:00:00"),
  endDate: new Date("2025-12-02T05:59:00"),
  currentTime: new Date("2025-12-01T09:00:00"), // Start at 09:00 CST when jams appear
  isPlaying: false,
  playbackSpeed: 15, // 15 = 15 minutes per second
  zoomLevel: 1, // 1 = full range, 5 = 1 hour view
};

export const useHistoricalPlayback = () => {
  const [state, setState] = useState<HistoricalPlaybackState>(INITIAL_STATE);
  const intervalRef = useRef<number | null>(null);

  // Set date range
  const setDateRange = useCallback((startDate: Date, endDate: Date) => {
    setState((prev) => ({
      ...prev,
      startDate,
      endDate,
      currentTime: startDate,
    }));
  }, []);

  // Set current time (manual scrub)
  const setCurrentTime = useCallback((time: Date) => {
    setState((prev) => ({
      ...prev,
      currentTime: time,
    }));
  }, []);

  // Toggle play/pause
  const togglePlay = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isPlaying: !prev.isPlaying,
    }));
  }, []);

  // Set playback speed
  const setPlaybackSpeed = useCallback((speed: number) => {
    setState((prev) => ({
      ...prev,
      playbackSpeed: speed,
    }));
  }, []);

  // Set zoom level
  const setZoomLevel = useCallback((level: number) => {
    setState((prev) => ({
      ...prev,
      zoomLevel: Math.max(1, Math.min(5, level)),
    }));
  }, []);

  // Step forward 1 minute
  const stepForward = useCallback(() => {
    setState((prev) => {
      const newTime = new Date(prev.currentTime.getTime() + 60 * 1000);
      if (newTime > prev.endDate) return prev;
      return { ...prev, currentTime: newTime };
    });
  }, []);

  // Step backward 1 minute
  const stepBackward = useCallback(() => {
    setState((prev) => {
      const newTime = new Date(prev.currentTime.getTime() - 60 * 1000);
      if (newTime < prev.startDate) return prev;
      return { ...prev, currentTime: newTime };
    });
  }, []);

  // Jump to start
  const jumpToStart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentTime: prev.startDate,
      isPlaying: false,
    }));
  }, []);

  // Jump to end
  const jumpToEnd = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentTime: prev.endDate,
      isPlaying: false,
    }));
  }, []);

  // Playback effect
  useEffect(() => {
    if (state.isPlaying) {
      const intervalMs = 1000 / state.playbackSpeed;
      intervalRef.current = window.setInterval(() => {
        setState((prev) => {
          const newTime = new Date(prev.currentTime.getTime() + 60 * 1000);
          if (newTime > prev.endDate) {
            return { ...prev, isPlaying: false };
          }
          return { ...prev, currentTime: newTime };
        });
      }, intervalMs);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.isPlaying, state.playbackSpeed]);

  // Calculate progress percentage
  const progress =
    ((state.currentTime.getTime() - state.startDate.getTime()) /
      (state.endDate.getTime() - state.startDate.getTime())) *
    100;

  return {
    ...state,
    progress,
    setDateRange,
    setCurrentTime,
    togglePlay,
    setPlaybackSpeed,
    setZoomLevel,
    stepForward,
    stepBackward,
    jumpToStart,
    jumpToEnd,
  };
};
