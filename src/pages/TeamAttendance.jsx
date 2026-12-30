// pages/TeamAttendance.jsx
// NOTE: This page is for the MANAGER view — it shows team member cards.
// It does NOT do any GPS tracking itself. Tracking only happens in
// locationTracker.js (used by MemberVisitHistory when a user punches in).
// The LiveTrackMap dialog is a read-only view of a member's stored track points.

import React, { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Avatar, Chip, TextField, InputAdornment, Button,
  IconButton, Tooltip, LinearProgress, Divider, CircularProgress,
  Dialog, DialogContent, DialogTitle, DialogActions,
  Switch, FormControlLabel, Skeleton, Menu, MenuItem, ListItemIcon, ListItemText,
} from "@mui/material";
import PageSkeleton from "../components/PageSkeleton";
import {
  Search, Refresh, AccessTime, CheckCircle, Cancel, LocationOn, Person,
  BatteryChargingFull, BatteryAlert, Battery20, Battery50, Battery80,
  CalendarToday, Celebration, Settings, Download, TableView, PictureAsPdf,
  KeyboardArrowDown,
} from "@mui/icons-material";
import axios from "axios";
import * as XLSX from "xlsx";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import LiveTrackMap from "../utils/Livetrackmap";
import BrandLogo from "../assets/youme-solar-logo.png";

const API = "https://solar-backend-2-r6k9.onrender.com";

const avatarColors = [
  "#4F7CC3", "#7c3aed", "#0ea5e9", "#f59e0b",
  "#10b981", "#f43f5e", "#8b5cf6", "#06b6d4",
];
const getColor = (name = "") => avatarColors[name.charCodeAt(0) % avatarColors.length];

const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", {
        hour: "2-digit", minute: "2-digit", hour12: true,
      })
    : null;

const formatHours = (hours) => {
  if (!hours) return null;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
};

const getTodayDateInput = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const formatSelectedDateLabel = (value) => {
  if (!value) return "";
  const [yyyy, mm, dd] = value.split("-").map(Number);
  return new Date(yyyy, mm - 1, dd).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const isTodayValue = (value) => value === getTodayDateInput();

// ── Battery helpers ───────────────────────────────────────────────────────────
const getBatteryStyle = (pct) => {
  if (pct === null || pct === undefined) return null;
  if (pct > 60)
    return { color: "#16a34a", bg: "#dcfce7", border: "#bbf7d0", track: "#bbf7d0", fill: "#22c55e" };
  if (pct > 20)
    return { color: "#d97706", bg: "#fef3c7", border: "#fde68a", track: "#fde68a", fill: "#f59e0b" };
  return { color: "#dc2626", bg: "#fee2e2", border: "#fecaca", track: "#fecaca", fill: "#ef4444" };
};

const getBatteryIcon = (pct, isCharging) => {
  if (isCharging) return <BatteryChargingFull sx={{ fontSize: "0.85rem" }} />;
  if (pct === null || pct === undefined) return <BatteryAlert sx={{ fontSize: "0.85rem" }} />;
  if (pct <= 20) return <Battery20 sx={{ fontSize: "0.85rem" }} />;
  if (pct <= 50) return <Battery50 sx={{ fontSize: "0.85rem" }} />;
  return <Battery80 sx={{ fontSize: "0.85rem" }} />;
};

// ── Battery Bar ───────────────────────────────────────────────────────────────
const BatteryBar = ({ percentage, isCharging }) => {
  const style = getBatteryStyle(percentage);

  if (percentage === null || percentage === undefined) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
        <BatteryAlert sx={{ fontSize: "0.9rem", color: "#cbd5e1" }} />
        <Typography sx={{ fontSize: "0.78rem", color: "#94a3b8" }}>
          Battery data unavailable
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
      <Box sx={{ color: style.color, display: "flex", alignItems: "center", flexShrink: 0 }}>
        {getBatteryIcon(percentage, isCharging)}
      </Box>
      <Box sx={{ flex: 1, position: "relative" }}>
        <Box sx={{ height: 6, borderRadius: "999px", bgcolor: style.track, overflow: "hidden" }}>
          <Box
            sx={{
              height: "100%",
              width: `${percentage}%`,
              bgcolor: style.fill,
              borderRadius: "999px",
              transition: "width 0.6s ease",
              ...(isCharging && {
                animation: "chargePulse 1.5s ease-in-out infinite",
                "@keyframes chargePulse": {
                  "0%, 100%": { opacity: 1 },
                  "50%": { opacity: 0.6 },
                },
              }),
            }}
          />
        </Box>
      </Box>
      <Typography
        sx={{ fontSize: "0.78rem", fontWeight: 700, color: style.color, flexShrink: 0, minWidth: 32 }}
      >
        {percentage}%
      </Typography>
      {isCharging && (
        <Typography sx={{ fontSize: "0.68rem", color: "#d97706", fontWeight: 600, flexShrink: 0 }}>
          ⚡
        </Typography>
      )}
    </Box>
  );
};

// ── Status Badge ──────────────────────────────────────────────────────────────
const StatusBadge = ({ member }) => {
  if (member.status === "holiday") {
    return (
      <Chip
        icon={<Celebration sx={{ fontSize: "0.8rem !important" }} />}
        label="Holiday"
        size="small"
        sx={{
          bgcolor: "#f3e8ff", color: "#9333ea", fontWeight: 700, fontSize: "0.7rem", height: 24,
          "& .MuiChip-icon": { color: "#9333ea" },
        }}
      />
    );
  }
  if (member.punchedIn && !member.punchOutTime) {
    return (
      <Chip
        icon={<CheckCircle sx={{ fontSize: "0.8rem !important" }} />}
        label="Punched In"
        size="small"
        sx={{
          bgcolor: "#dcfce7", color: "#16a34a", fontWeight: 700, fontSize: "0.7rem", height: 24,
          "& .MuiChip-icon": { color: "#16a34a" },
        }}
      />
    );
  }
  if (member.punchOutTime) {
    return (
      <Chip
        icon={<CheckCircle sx={{ fontSize: "0.8rem !important" }} />}
        label="Punched Out"
        size="small"
        sx={{
          bgcolor: "#fef3c7", color: "#d97706", fontWeight: 700, fontSize: "0.7rem", height: 24,
          "& .MuiChip-icon": { color: "#d97706" },
        }}
      />
    );
  }
  return (
    <Chip
      icon={<Cancel sx={{ fontSize: "0.8rem !important" }} />}
      label="Not Punched In"
      size="small"
      sx={{
        bgcolor: "#fee2e2", color: "#dc2626", fontWeight: 700, fontSize: "0.7rem", height: 24,
        "& .MuiChip-icon": { color: "#dc2626" },
      }}
    />
  );
};

const MemberTrailDialog = ({ member, open, onClose }) => {
  const [selectedDate, setSelectedDate] = useState(getTodayDateInput());
  const [mapState, setMapState] = useState({
    loading: false,
    isPunchedIn: false,
    hasPunchedOut: false,
    punchInLocation: null,
    visits: [],
  });

  useEffect(() => {
    if (!open) return;
    setSelectedDate(getTodayDateInput());
  }, [open, member.id]);

  useEffect(() => {
    if (!open || !member?.id || !selectedDate) return;

    let cancelled = false;

      const loadAttendanceForDate = async () => {
      setMapState((prev) => ({ ...prev, loading: true }));
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };
        const [attendanceRes, visitsRes] = await Promise.all([
          axios.get(`${API}/api/v1/attendance`, {
            headers,
            params: {
              userId: member.id,
              startDate: selectedDate,
              endDate: selectedDate,
              limit: 1,
            },
          }),
          axios.get(`${API}/api/v1/visit`, {
            headers,
            params: {
              userId: member.id,
              startDate: selectedDate,
              endDate: selectedDate,
              page: 1,
              limit: 200,
            },
          }),
        ]);

        if (cancelled) return;

        const attendance = attendanceRes.data?.result?.attendances?.[0] || null;
        const visits = visitsRes.data?.result?.visits || [];
        setMapState({
          loading: false,
          isPunchedIn: !!attendance?.punchIn?.time,
          hasPunchedOut: !!attendance?.punchOut?.time,
          punchInLocation: attendance?.punchIn
            ? {
                ...attendance.punchIn.location,
                address: attendance.punchIn.address,
                time: attendance.punchIn.time,
              }
            : null,
          visits,
        });
      } catch (error) {
        if (cancelled) return;
        console.error("Trail attendance fetch error:", error.message);
        setMapState({
          loading: false,
          isPunchedIn: false,
          hasPunchedOut: false,
          punchInLocation: null,
          visits: [],
        });
      }
    };

    loadAttendanceForDate();
    return () => {
      cancelled = true;
    };
  }, [open, member.id, selectedDate]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{ sx: { borderRadius: "20px", overflow: "hidden", m: 2 } }}
    >
      <DialogContent sx={{ p: 0, bgcolor: "#f8fafc" }}>
        <Box
          sx={{
            px: 3,
            py: 2,
            bgcolor: "#fff",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Box>
            <Typography sx={{ fontWeight: 800, color: "#0f172a", fontSize: "1rem" }}>
              {member.firstName} {member.lastName} Map Trail
            </Typography>
            <Typography sx={{ fontSize: "0.78rem", color: "#64748b", mt: 0.25 }}>
              Stored GPS route for {formatSelectedDateLabel(selectedDate)}
            </Typography>
          </Box>

          <TextField
            type="date"
            size="small"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            inputProps={{ max: getTodayDateInput() }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CalendarToday sx={{ fontSize: "1rem", color: "#64748b" }} />
                </InputAdornment>
              ),
            }}
            sx={{
              minWidth: { xs: "100%", sm: 210 },
              "& .MuiOutlinedInput-root": {
                borderRadius: "10px",
                bgcolor: "#fff",
              },
            }}
          />
        </Box>

        <Box sx={{ p: 2 }}>
          {mapState.loading && (
            <Box sx={{ height: 420, display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Skeleton variant="rounded" height={40} sx={{ borderRadius: "12px" }} />
              <Skeleton variant="rounded" height={368} sx={{ borderRadius: "14px", flex: 1 }} />
            </Box>
          )}

          {!mapState.loading && (
            <>
              {!mapState.isPunchedIn && (
                <Box
                  sx={{
                    mb: 1.5,
                    px: 1.5,
                    py: 1,
                    borderRadius: "10px",
                    bgcolor: "#fff7ed",
                    border: "1px solid #fdba74",
                  }}
                >
                  <Typography sx={{ fontSize: "0.8rem", fontWeight: 700, color: "#c2410c" }}>
                    No punch-in found for {formatSelectedDateLabel(selectedDate)}.
                  </Typography>
                  <Typography sx={{ fontSize: "0.74rem", color: "#9a3412", mt: 0.25 }}>
                    If GPS points exist in the database for that date, the route line will still load on the map.
                  </Typography>
                </Box>
              )}

              <LiveTrackMap
                isPunchedIn={mapState.isPunchedIn}
                hasPunchedOut={mapState.hasPunchedOut}
                userId={member.id}
                isOwner={false}
                height="520px"
                punchInLocation={mapState.punchInLocation}
                selectedDate={selectedDate}
                visits={mapState.visits}
              />
            </>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

// ── Member Card ───────────────────────────────────────────────────────────────
const MemberCard = ({ member }) => {
  const navigate = useNavigate();
  const [showMap, setShowMap] = useState(false);

  const isActive = member.punchedIn && !member.punchOutTime;
  const isPunchedOut = !!member.punchOutTime;
  const isHoliday = member.status === "holiday";
  const battStyle = getBatteryStyle(member.batteryPercentage);

  return (
    <>
      <Box
        sx={{
          bgcolor: "#FFFFFF",
          borderRadius: "18px",
          p: 2.25,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 4px 18px rgba(30, 58, 95, 0.045)",
          border: "1px solid #E6ECF4",
          transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
          position: "relative",
          overflow: "hidden",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: "0 10px 28px rgba(79, 124, 195, 0.12)",
            borderColor: "#D2E1F4",
          },
        }}
      >
        {/* Live pulse dot */}
        {isActive && (
          <Box
            sx={{
              position: "absolute", top: 14, right: 14,
              width: 10, height: 10, borderRadius: "50%",
              bgcolor: "#22c55e", boxShadow: "0 0 0 3px rgba(34,197,94,0.25)",
              animation: "pulse 2s infinite",
              "@keyframes pulse": {
                "0%": { boxShadow: "0 0 0 0 rgba(34,197,94,0.4)" },
                "70%": { boxShadow: "0 0 0 8px rgba(34,197,94,0)" },
                "100%": { boxShadow: "0 0 0 0 rgba(34,197,94,0)" },
              },
            }}
          />
        )}

        {/* Avatar + Name + Phone + Email */}
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, mb: 1.5 }}>
          <Avatar
            sx={{
              width: 44, height: 44, bgcolor: member.color,
              fontWeight: 700, fontSize: "1rem", flexShrink: 0,
            }}
          >
            {member.avatar}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0, pr: isActive ? 2.5 : 0 }}>
            <Typography noWrap sx={{ fontWeight: 700, fontSize: "0.92rem", color: "#141C2B", lineHeight: 1.3 }}>
              {member.firstName} {member.lastName}
            </Typography>
            <Typography sx={{ fontSize: "0.75rem", color: "#4A596D", mt: 0.2 }}>
              {member.phoneNumber}
            </Typography>
            <Typography
              sx={{
                fontSize: "0.72rem", color: "#6C7A8E", mt: 0.1,
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}
            >
              {member.email}
            </Typography>
          </Box>
        </Box>

        {/* Role + Status */}
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
          <Chip
            label={member.role}
            size="small"
            sx={{
              bgcolor: "#eff6ff", color: "#4F7CC3", fontWeight: 700,
              fontSize: "0.68rem", height: 22, border: "1px solid #bfdbfe",
            }}
          />
          <StatusBadge member={member} />
        </Box>

        <Divider sx={{ mb: 1.5, borderColor: "#f1f5f9" }} />

        {/* Body section (flexGrow so battery & buttons align identically across every card) */}
        <Box sx={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 1.5 }}>
        {/* Punch info */}
        {isHoliday ? (
          <Box
            sx={{
              display: "flex", flexDirection: "column", gap: 0.5,
              bgcolor: "#F5F0FC", borderRadius: "12px", px: 1.5, py: 1.25,
              border: "1px solid #E5D9F5",
            }}
          >
            <Typography sx={{ fontSize: "0.8rem", color: "#7E56B2", fontWeight: 700 }}>
              Holiday on this date
            </Typography>
            <Typography sx={{ fontSize: "0.76rem", color: "#6B4C9A" }}>
              {member.holidayReason || "Office holiday"}
            </Typography>
          </Box>
        ) : member.punchedIn ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.85 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
              <AccessTime sx={{ fontSize: "0.9rem", color: "#43976B" }} />
              <Typography sx={{ fontSize: "0.78rem", color: "#4A596D" }}>
                <b>In:</b>{" "}
                <span style={{ color: "#43976B", fontWeight: 600 }}>{member.punchInTime}</span>
              </Typography>
              {member.punchOutTime && (
                <>
                  <Box sx={{ mx: 0.25, color: "#CBD6E4" }}>•</Box>
                  <AccessTime sx={{ fontSize: "0.9rem", color: "#C98A45" }} />
                  <Typography sx={{ fontSize: "0.78rem", color: "#4A596D" }}>
                    <b>Out:</b>{" "}
                    <span style={{ color: "#C98A45", fontWeight: 600 }}>{member.punchOutTime}</span>
                  </Typography>
                </>
              )}
            </Box>

            {member.totalHours && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <AccessTime sx={{ fontSize: "0.9rem", color: "#4F7CC3" }} />
                <Typography sx={{ fontSize: "0.78rem", color: "#4A596D" }}>
                  <b>Duration:</b>{" "}
                  <span style={{ color: "#4F7CC3", fontWeight: 600 }}>{member.totalHours}</span>
                </Typography>
              </Box>
            )}

            <Box
              sx={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1,
                bgcolor: "#F8FAFD", border: "1px solid #E6ECF4", borderRadius: "10px", px: 1.25, py: 0.8,
              }}
            >
              <Typography sx={{ fontSize: "0.74rem", color: "#4A596D", fontWeight: 700 }}>
                {member.distanceSource === "mapbox" ? "Mapbox KM" : "Petrol KM"}
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                <Typography sx={{ fontSize: "0.82rem", color: "#141C2B", fontWeight: 700 }}>
                  {typeof member.petrolKm === "number" && member.petrolKm > 0
                    ? member.petrolKm.toFixed(2)
                    : "--"} km
                </Typography>
                {member.reviewFlags > 0 && (
                  <Chip
                    label={`${member.reviewFlags} review`}
                    size="small"
                    sx={{
                      height: 20,
                      bgcolor: "#FDEED9",
                      color: "#C98A45",
                      border: "1px solid #F5DCBC",
                      fontSize: "0.64rem",
                      fontWeight: 700,
                    }}
                  />
                )}
              </Box>
            </Box>
            {member.distanceSource === "mapbox" && typeof member.petrolKm === "number" && member.petrolKm > 0 && (
              <Typography sx={{ fontSize: "0.68rem", color: "#43976B", fontWeight: 600 }}>
                Road matched{member.distanceQuality ? `: ${member.distanceQuality}` : ""}
              </Typography>
            )}
            {typeof member.payableKm === "number" && member.payableKm > 0 && (
              <Typography sx={{ fontSize: "0.68rem", color: "#6C7A8E" }}>
                GPS payable reference: {member.payableKm.toFixed(2)} km
              </Typography>
            )}

            {member.location && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                <LocationOn sx={{ fontSize: "0.92rem", color: "#C9686D", flexShrink: 0 }} />
                <Typography
                  sx={{
                    fontSize: "0.76rem", color: "#4A596D",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}
                >
                  {member.location}
                </Typography>
              </Box>
            )}
          </Box>
        ) : (
          <Box
            sx={{
              display: "flex", alignItems: "center", gap: 0.9,
              bgcolor: "#FDF2F3", border: "1px solid #F5D5D8", borderRadius: "10px", px: 1.4, py: 1,
            }}
          >
            <Cancel sx={{ fontSize: "1rem", color: "#C9686D" }} />
            <Typography sx={{ fontSize: "0.78rem", color: "#B05056", fontWeight: 600 }}>
              Not yet punched in today
            </Typography>
          </Box>
        )}

        {/* Bottom pinned block: Action buttons */}
        <Box sx={{ mt: "auto" }}>
        {/* Buttons */}
        <Box sx={{ display: "flex", gap: 1 }}>
          {/* View Attendance */}
          <Button
            fullWidth
            variant="outlined"
            size="small"
            onClick={() =>
              navigate(`/attendance/${member.id}`, {
                state: {
                  memberName: `${member.firstName} ${member.lastName}`,
                  memberRole: member.role,
                  memberPhone: member.phoneNumber,
                  memberEmail: member.email,
                  fromTeam: true,
                },
              })
            }
            startIcon={<AccessTime sx={{ fontSize: "0.95rem" }} />}
            sx={{
              borderRadius: "10px", py: 0.9, fontSize: "0.76rem", fontWeight: 600,
              textTransform: "none", whiteSpace: "nowrap",
              bgcolor: "#EDF3FA",
              color: "#3E68AD",
              borderColor: "#D2E1F4",
              boxShadow: "none",
              "&:hover": { bgcolor: "#DCE8FA", borderColor: "#B7CEF0" },
            }}
          >
            Attendance
          </Button>

          {/* Live Track / Map Trail button */}
          <Tooltip title={isActive ? "View live location and older dates" : "View stored map trail by date"}>
            <Button
              fullWidth
              variant="contained"
              size="small"
              onClick={() => setShowMap(true)}
              startIcon={<LocationOn sx={{ fontSize: "0.95rem" }} />}
              sx={{
                borderRadius: "10px", py: 0.9, fontSize: "0.76rem", fontWeight: 600,
                textTransform: "none", whiteSpace: "nowrap",
                bgcolor: isActive ? "#43976B" : "#4F7CC3",
                color: "#FFFFFF",
                boxShadow: "none",
                "&:hover": {
                  bgcolor: isActive ? "#357B56" : "#3E68AD",
                  boxShadow: "none",
                },
              }}
            >
              {isActive ? "Live Map" : "Map Trail"}
            </Button>
          </Tooltip>
        </Box>
        </Box>
        </Box>
      </Box>

      <MemberTrailDialog member={member} open={showMap} onClose={() => setShowMap(false)} />
    </>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const TeamAttendance = () => {
  const { user } = useAuth();
  const canCreateHoliday = user?.role === "Head_office";
  const [team, setTeam] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(getTodayDateInput());
  const [lastRefreshed, setLastRefreshed] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false);
  const [holidayDate, setHolidayDate] = useState(getTodayDateInput());
  const [holidayReason, setHolidayReason] = useState("");
  const [holidaySubmitting, setHolidaySubmitting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [attendanceSettings, setAttendanceSettings] = useState({
    officePunchInTime: "08:00",
    officePunchOutTime: "22:00",
    blockEarlyPunchIn: true,
    autoPunchOutEnabled: true,
  });
  const [actionMessage, setActionMessage] = useState({ type: "", text: "" });
  const [downloadAnchor, setDownloadAnchor] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const loadAttendanceSettings = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API}/api/v1/attendance/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = res.data?.result || res.data?.data || {};
      setAttendanceSettings((prev) => ({ ...prev, ...result }));
    } catch (error) {
      console.error("Attendance settings fetch error:", error.message);
    }
  }, []);

  const fetchData = useCallback(async (showSpinner = true) => {
  if (showSpinner) setLoading(true);
  else setRefreshing(true);

    try {
    const targetDate = selectedDate;
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    // Step 1: Fetch team users (backend now filters by role — ASM sees only their team)
    let rawUsers = [];
    try {
      const usersRes = await axios.get(`${API}/api/v1/user/getManagerUnderUserList`, {
        headers, params: { limit: 200 },
      });
      rawUsers = usersRes.data?.result?.users || [];
    } catch (e) {
      console.error("Users API failed:", e.message);
    }

    // ✅ Step 2: Fetch attendance ONLY for the fetched user IDs
    // This prevents ASM from seeing attendance of users outside their team
    let attendances = [];
    try {
      const userIds = rawUsers.map((u) => String(u._id || u.id)).filter(Boolean);

      if (userIds.length > 0) {
        const attRes = await axios.get(`${API}/api/v1/attendance`, {
          headers,
          params: {
            startDate: targetDate,
            endDate: targetDate,
            limit: 200,
            // ✅ Backend role filter handles scoping automatically
            // No need to pass userIds — backend returns only what this role can see
          },
        });
        const allAtt = attRes.data?.result?.attendances || [];

        // ✅ Filter attendance to ONLY users returned from getManagerUnderUserList
        // Double safety: even if backend leaks extra records, we filter here too
        const allowedIdSet = new Set(userIds);
        attendances = allAtt.filter((a) => {
          const uid = String(a.user?.id || a.user?._id || "");
          return allowedIdSet.has(uid);
        });
      }
    } catch (e) {
      console.error("Attendance API failed:", e.message);
    }



      // Step 3: Fetch battery for all users
       let batteryMap = {};
    try {
      const userIds = rawUsers.map((u) => String(u._id || u.id)).filter(Boolean);
      if (userIds.length > 0) {
        const battRes = await axios.get(`${API}/api/v1/battery/all-latest`, {
          headers,
          params: { userIds: userIds.join(",") },
        });
        const batteryLogs = battRes.data?.data || battRes.data?.result || [];

        batteryLogs.forEach((b) => {
          // ✅ Fixed: use userId field, NOT b._id (b._id is the battery log's own ID)
          const key = String(b.userId || b.user?._id || b.user || "");
          if (key) {
            batteryMap[key] = {
              percentage: typeof b.percentage === "number" ? b.percentage : null,
              isCharging: b.isCharging ?? false,
            };
          }
        });
      }
    } catch (e) {
      console.error("Battery fetch failed:", e.message);
    }


      // Step 4: Map attendance by userId
      const attMap = {};
    attendances.forEach((a) => {
      const uid = String(a.user?.id || a.user?._id || "");
      if (uid) attMap[uid] = a;
    });

    // Step 5: Fetch petrol road KM plus GPS payable KM for users who punched in today
    const distanceMap = {};
    const punchedUserIds = rawUsers
      .map((u) => String(u._id || u.id || ""))
      .filter((uid) => uid && attMap[uid]?.punchIn?.time);

    await Promise.all(
      punchedUserIds.map(async (uid) => {
        try {
          const isPunchedOut = Boolean(attMap[uid]?.punchOut?.time);
          const roadEndpoint = isPunchedOut ? "mapbox-distance" : "travel-distance";
          const [verifiedResult, roadResult] = await Promise.allSettled([
            axios.get(`${API}/api/v1/location/verified-distance`, {
              headers,
              params: { salesmanId: uid, date: selectedDate },
            }),
            axios.get(`${API}/api/v1/location/${roadEndpoint}`, {
              headers,
              params: { salesmanId: uid, date: selectedDate },
            }),
          ]);

          const distance =
            verifiedResult.status === "fulfilled"
              ? (verifiedResult.value.data?.data || verifiedResult.value.data?.result || verifiedResult.value.data || {})
              : {};
          let roadDistance =
            roadResult.status === "fulfilled"
              ? (roadResult.value.data?.data || roadResult.value.data?.result || roadResult.value.data || {})
              : {};

          const isMapboxFallback =
            isPunchedOut &&
            (roadResult.status !== "fulfilled" ||
              roadDistance.status === "mapbox_not_configured" ||
              roadDistance.mapboxConfigured === false ||
              roadDistance.fallback);

          if (isMapboxFallback) {
            try {
              const fallback = await axios.get(`${API}/api/v1/location/travel-distance`, {
                headers,
                params: { salesmanId: uid, date: selectedDate },
              });
              const fbData = fallback.data?.data || fallback.data?.result || fallback.data || {};
              if (Number(fbData.totalKm || 0) > 0 || roadResult.status !== "fulfilled") {
                roadDistance = { ...fbData, source: fbData.source || "google-road" };
              }
            } catch {
              if (roadResult.status !== "fulfilled") {
                roadDistance = {};
              }
            }
          }

          const distanceSource = roadDistance.source || (isPunchedOut ? "mapbox" : "google-road");
          const isGpsFallbackDistance =
            distanceSource === "fallback" ||
            distanceSource === "gps-fallback" ||
            roadDistance.status === "mapbox_not_configured" ||
            roadDistance.fallback;

          const resolvedPetrolKm =
            !isGpsFallbackDistance && Number(roadDistance.totalKm || 0) > 0
              ? Number(roadDistance.totalKm || 0)
              : Number(distance.payableKm || roadDistance.totalKm || 0);

          distanceMap[uid] = {
            petrolKm: resolvedPetrolKm,
            payableKm: Number(distance.payableKm || 0),
            rawKm: Number(distance.rawKm || 0),
            reviewFlags: (Array.isArray(distance.flags) ? distance.flags.length : 0) + (isGpsFallbackDistance ? 1 : 0),
            distanceSource,
            distanceQuality: roadDistance.quality || null,
          };
        } catch (e) {
          distanceMap[uid] = null;
        }
      })
    );

    // Step 6: Merge users + attendance + battery + verified distance
    const merged = rawUsers.map((u) => {
      const uid = String(u._id || u.id || "");
      const att = attMap[uid] || null;
      const punchedIn = !!att?.punchIn?.time;
      const punchOutTime = att?.punchOut?.time ? formatTime(att.punchOut.time) : null;
      const holidayReason = att?.status === "holiday"
        ? (att?.remarks || att?.metadata?.holidayReason || "Holiday")
        : null;

      return {
        id: uid,
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        phoneNumber: u.phoneNumber || "",
        email: u.email || "",
        role: u.role || "TEAM",
        avatar: (u.firstName?.[0] || "").toUpperCase(),
        color: getColor(u.firstName || ""),
        status: att?.status || "absent",
        punchedIn,
        punchInTime: punchedIn ? formatTime(att.punchIn.time) : null,
        punchOutTime,
        location: att?.punchIn?.address || att?.punchOut?.address || null,
        totalHours: att?.workHours ? formatHours(att.workHours) : null,
        holidayReason,
        // ✅ Fixed battery key lookup
        batteryPercentage: batteryMap[uid]?.percentage ?? null,
        isCharging: batteryMap[uid]?.isCharging ?? false,
        petrolKm: distanceMap[uid]?.petrolKm ?? null,
        payableKm: distanceMap[uid]?.payableKm ?? null,
        rawKm: distanceMap[uid]?.rawKm ?? null,
        reviewFlags: distanceMap[uid]?.reviewFlags ?? 0,
        distanceSource: distanceMap[uid]?.distanceSource ?? null,
        distanceQuality: distanceMap[uid]?.distanceQuality ?? null,
      };
    });

    setTeam(merged);
    setLastRefreshed(new Date());
  } catch (err) {
    console.error("TeamAttendance fetch error:", err.message);
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (canCreateHoliday) loadAttendanceSettings();
  }, [canCreateHoliday, loadAttendanceSettings]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    if (!isTodayValue(selectedDate)) return undefined;
    const t = setInterval(() => fetchData(false), 60000);
    return () => clearInterval(t);
  }, [fetchData, selectedDate]);

  const openHolidayDialog = () => {
    setHolidayDate(selectedDate);
    setHolidayReason("");
    setActionMessage({ type: "", text: "" });
    setHolidayDialogOpen(true);
  };

  const handleCreateHoliday = async () => {
    if (!holidayDate || !holidayReason.trim()) {
      setActionMessage({ type: "error", text: "Please select a date and write the holiday reason." });
      return;
    }

    setHolidaySubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${API}/api/v1/attendance/holiday`,
        { date: holidayDate, reason: holidayReason.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const result = res.data?.result || res.data?.data || {};
      setActionMessage({
        type: "success",
        text: `Holiday saved. Created ${result.createdCount || 0}, updated ${result.updatedCount || 0}, skipped ${result.skippedCount || 0}.`,
      });
      setSelectedDate(holidayDate);
      setHolidayDialogOpen(false);
      await fetchData(false);
    } catch (error) {
      setActionMessage({
        type: "error",
        text: error?.response?.data?.message || error.message || "Failed to create holiday.",
      });
    } finally {
      setHolidaySubmitting(false);
    }
  };

  const openSettingsDialog = () => {
    setActionMessage({ type: "", text: "" });
    loadAttendanceSettings();
    setSettingsOpen(true);
  };

  const saveAttendanceSettings = async () => {
    setSettingsSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `${API}/api/v1/attendance/settings`,
        attendanceSettings,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const result = res.data?.result || res.data?.data || {};
      setAttendanceSettings((prev) => ({ ...prev, ...result }));
      setActionMessage({ type: "success", text: "Attendance settings saved." });
      setSettingsOpen(false);
    } catch (error) {
      setActionMessage({
        type: "error",
        text: error?.response?.data?.message || error.message || "Failed to save attendance settings.",
      });
    } finally {
      setSettingsSaving(false);
    }
  };

  const getMemberStatusRank = (m) => {
    if (m.punchedIn && !m.punchOutTime) return 0; // Active / Punched In first
    if (m.punchOutTime) return 1;                 // Punched Out second
    if (m.status === "holiday") return 2;         // Holiday third
    return 3;                                     // Not Punched In / Absent last
  };

  const sortMembers = (list) =>
    [...list].sort((a, b) => {
      const rankDiff = getMemberStatusRank(a) - getMemberStatusRank(b);
      if (rankDiff !== 0) return rankDiff;
      const nameA = `${a.firstName || ""} ${a.lastName || ""}`.trim().toLowerCase();
      const nameB = `${b.firstName || ""} ${b.lastName || ""}`.trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });

  const getStatusLabel = (m) => {
    if (m.punchedIn && !m.punchOutTime) return "Punched In (Active)";
    if (m.punchOutTime) return "Punched Out";
    if (m.status === "holiday") return "Holiday";
    return "Not Punched In";
  };

  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const getLogoDataUrl = async () => {
    try {
      const response = await fetch(BrandLogo);
      const blob = await response.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result || BrandLogo);
        reader.onerror = () => resolve(BrandLogo);
        reader.readAsDataURL(blob);
      });
    } catch {
      return BrandLogo;
    }
  };

  const handleDownloadExcel = () => {
    setDownloadAnchor(null);
    const sortedTeam = sortMembers(team);
    const punchedList = sortedTeam.filter((m) => m.punchedIn || m.punchOutTime);
    const attendanceRate = team.length
      ? `${Math.round(((punchedInCount + punchedOutCount) / team.length) * 100)}%`
      : "0%";

    const toRow = (m, idx) => ({
      "#": idx + 1,
      Name: `${m.firstName || ""} ${m.lastName || ""}`.trim(),
      Role: m.role || "",
      Phone: m.phoneNumber || "",
      Email: m.email || "",
      Status: getStatusLabel(m),
      "Punch In": m.punchInTime || "-",
      "Punch Out": m.punchOutTime || "-",
      Duration: m.totalHours || "-",
      "Petrol / Mapbox KM":
        typeof m.petrolKm === "number" && m.petrolKm > 0 ? Number(m.petrolKm.toFixed(2)) : "-",
      "GPS Payable KM":
        typeof m.payableKm === "number" && m.payableKm > 0 ? Number(m.payableKm.toFixed(2)) : "-",
      Location: m.location || "-",
      "Holiday Reason": m.status === "holiday" ? m.holidayReason || "Office holiday" : "-",
    });

    const wb = XLSX.utils.book_new();

    // Sheet 1: Punched In Details
    const punchedRows = punchedList.length
      ? punchedList.map(toRow)
      : [{ Message: "No team members punched in for this date." }];
    const wsPunched = XLSX.utils.json_to_sheet(punchedRows);
    wsPunched["!cols"] = [
      { wch: 5 }, { wch: 24 }, { wch: 12 }, { wch: 15 }, { wch: 28 },
      { wch: 20 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 18 },
      { wch: 15 }, { wch: 32 }, { wch: 20 },
    ];
    XLSX.utils.book_append_sheet(wb, wsPunched, "Punched In");

    // Sheet 2: Full Team Summary + All Members
    const summaryRows = [
      ["You & Me Solar — Team Attendance Report"],
      ["Selected Date", formatSelectedDateLabel(selectedDate)],
      ["Generated On", new Date().toLocaleString("en-IN")],
      [],
      ["Total Team", team.length],
      ["Punched In (Active)", punchedInCount],
      ["Punched Out", punchedOutCount],
      ["Total Present (In + Out)", punchedInCount + punchedOutCount],
      ["Holiday", holidayCount],
      ["Absent / Not Punched In", absentCount],
      ["Attendance Rate", attendanceRate],
      [],
    ];
    const wsFull = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.sheet_add_json(wsFull, sortedTeam.map(toRow), { origin: "A13" });
    wsFull["!cols"] = wsPunched["!cols"];
    XLSX.utils.book_append_sheet(wb, wsFull, "Full Report");

    XLSX.writeFile(wb, `Team_Attendance_${selectedDate}.xlsx`);
    setActionMessage({ type: "success", text: `Excel downloaded (${punchedList.length} punched in).` });
  };

  const handleDownloadPdf = async () => {
    setDownloadAnchor(null);
    setExportingPdf(true);
    try {
      const logoUrl = await getLogoDataUrl();
      const sortedTeam = sortMembers(team);
      const punchedList = sortedTeam.filter((m) => m.punchedIn || m.punchOutTime);
      const notPunchedList = sortedTeam.filter((m) => !m.punchedIn && !m.punchOutTime);
      const attendanceRate = team.length
        ? Math.round(((punchedInCount + punchedOutCount) / team.length) * 100)
        : 0;
      const dateLabel = formatSelectedDateLabel(selectedDate);
      const generatedAt = new Date().toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });

      const punchedRowsHtml = punchedList.length
        ? punchedList
            .map((m, idx) => {
              const isStillIn = m.punchedIn && !m.punchOutTime;
              const statusBg = isStillIn ? "#DDF3E6" : "#FDEED9";
              const statusFg = isStillIn ? "#2E734E" : "#9E6424";
              const kmText =
                typeof m.petrolKm === "number" && m.petrolKm > 0
                  ? `${m.petrolKm.toFixed(2)} km`
                  : typeof m.payableKm === "number" && m.payableKm > 0
                  ? `${m.payableKm.toFixed(2)} km`
                  : "-";
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td><strong>${escapeHtml(`${m.firstName || ""} ${m.lastName || ""}`.trim())}</strong></td>
                  <td>${escapeHtml(m.role || "-")}</td>
                  <td>${escapeHtml(m.phoneNumber || "-")}</td>
                  <td>${escapeHtml(m.email || "-")}</td>
                  <td><span class="badge" style="background:${statusBg};color:${statusFg};">${escapeHtml(isStillIn ? "Punched In" : "Punched Out")}</span></td>
                  <td>${escapeHtml(m.punchInTime || "-")}</td>
                  <td>${escapeHtml(m.punchOutTime || "-")}</td>
                  <td>${escapeHtml(m.totalHours || "-")}</td>
                  <td>${escapeHtml(kmText)}</td>
                  <td>${escapeHtml(m.location || "-")}</td>
                </tr>`;
            })
            .join("")
        : `<tr><td colspan="11" style="text-align:center;padding:22px;color:#6C7A8E;">No team members punched in for ${escapeHtml(dateLabel)}.</td></tr>`;

      const notPunchedRowsHtml = notPunchedList.length
        ? `
          <div class="section-title" style="margin-top:24px;">Not Punched In / Holiday (${notPunchedList.length})</div>
          <table>
            <thead>
              <tr>
                <th style="width:36px;text-align:center;">#</th>
                <th>Name</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Status</th>
                <th>Remark</th>
              </tr>
            </thead>
            <tbody>
              ${notPunchedList
                .map((m, idx) => {
                  const isHol = m.status === "holiday";
                  const statusBg = isHol ? "#F3E8FF" : "#FADCDD";
                  const statusFg = isHol ? "#7E22CE" : "#A84E53";
                  return `
                    <tr>
                      <td style="text-align:center;">${idx + 1}</td>
                      <td><strong>${escapeHtml(`${m.firstName || ""} ${m.lastName || ""}`.trim())}</strong></td>
                      <td>${escapeHtml(m.role || "-")}</td>
                      <td>${escapeHtml(m.phoneNumber || "-")}</td>
                      <td>${escapeHtml(m.email || "-")}</td>
                      <td><span class="badge" style="background:${statusBg};color:${statusFg};">${escapeHtml(isHol ? "Holiday" : "Absent")}</span></td>
                      <td>${escapeHtml(isHol ? m.holidayReason || "Office holiday" : "Not punched in")}</td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>`
        : "";

      const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Team Attendance Report - ${escapeHtml(selectedDate)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #141C2B;
      margin: 0;
      padding: 0;
      background: #fff;
      font-size: 11px;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #4F7CC3;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .brand { display: flex; align-items: center; gap: 14px; }
    .brand img {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #E6ECF4;
    }
    .brand-name { font-size: 20px; font-weight: 800; color: #141C2B; margin: 0; }
    .brand-sub { font-size: 12px; color: #6C7A8E; margin: 2px 0 0; }
    .meta { text-align: right; color: #4A596D; font-size: 11px; line-height: 1.6; }
    .meta strong { color: #141C2B; }
    .summary {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
      margin-bottom: 18px;
    }
    .kpi {
      border: 1px solid #E6ECF4;
      background: #F8FAFD;
      border-radius: 10px;
      padding: 10px 12px;
      text-align: center;
    }
    .kpi-value { font-size: 18px; font-weight: 800; color: #141C2B; }
    .kpi-label { font-size: 10px; font-weight: 600; color: #6C7A8E; text-transform: uppercase; letter-spacing: 0.04em; margin-top: 2px; }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      color: #141C2B;
      margin: 8px 0 8px;
      padding-left: 8px;
      border-left: 3px solid #4F7CC3;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th {
      background: #EDF3FA;
      color: #3E5470;
      font-weight: 700;
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      text-align: left;
      padding: 8px 7px;
      border: 1px solid #DCE5F0;
      white-space: nowrap;
    }
    td {
      padding: 7px;
      border: 1px solid #EBF0F6;
      vertical-align: top;
      word-break: break-word;
    }
    tbody tr:nth-child(even) { background: #FAFBFD; }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 9.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .footer {
      margin-top: 20px;
      padding-top: 10px;
      border-top: 1px solid #E6ECF4;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #6C7A8E;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${logoUrl}" alt="You & Me Solar Logo" />
      <div>
        <h1 class="brand-name">You &amp; Me Solar</h1>
        <p class="brand-sub">Team Attendance Report</p>
      </div>
    </div>
    <div class="meta">
      <div><strong>Date:</strong> ${escapeHtml(dateLabel)}</div>
      <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      <div><strong>Total Punched In:</strong> ${punchedList.length} of ${team.length} members</div>
    </div>
  </div>

  <div class="summary">
    <div class="kpi"><div class="kpi-value">${team.length}</div><div class="kpi-label">Total Team</div></div>
    <div class="kpi"><div class="kpi-value" style="color:#43976B;">${punchedInCount}</div><div class="kpi-label">Active Now</div></div>
    <div class="kpi"><div class="kpi-value" style="color:#C98A45;">${punchedOutCount}</div><div class="kpi-label">Punched Out</div></div>
    <div class="kpi"><div class="kpi-value" style="color:#7E22CE;">${holidayCount}</div><div class="kpi-label">Holiday</div></div>
    <div class="kpi"><div class="kpi-value" style="color:#C9686D;">${absentCount}</div><div class="kpi-label">Absent</div></div>
    <div class="kpi"><div class="kpi-value" style="color:#4F7CC3;">${attendanceRate}%</div><div class="kpi-label">Attendance Rate</div></div>
  </div>

  <div class="section-title">Punched-In Members Full Information (${punchedList.length})</div>
  <table>
    <thead>
      <tr>
        <th style="width:30px;text-align:center;">#</th>
        <th>Name</th>
        <th>Role</th>
        <th>Phone</th>
        <th>Email</th>
        <th>Status</th>
        <th>Punch In</th>
        <th>Punch Out</th>
        <th>Duration</th>
        <th>KM</th>
        <th>Location</th>
      </tr>
    </thead>
    <tbody>
      ${punchedRowsHtml}
    </tbody>
  </table>

  ${notPunchedRowsHtml}

  <div class="footer">
    <span>You &amp; Me Solar · Solar Management CRM</span>
    <span>Confidential Internal Attendance Report</span>
  </div>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

      const printWindow = window.open("", "_blank", "width=1200,height=800");
      if (!printWindow) {
        setActionMessage({
          type: "error",
          text: "Popup blocked. Please allow popups to download the PDF report.",
        });
        return;
      }
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      setActionMessage({ type: "success", text: `PDF report opened (${punchedList.length} punched in).` });
    } catch (err) {
      setActionMessage({ type: "error", text: err?.message || "Failed to generate PDF report." });
    } finally {
      setExportingPdf(false);
    }
  };

  const filtered = sortMembers(
    team.filter((m) => {
      const matchSearch = `${m.firstName} ${m.lastName} ${m.phoneNumber} ${m.email}`
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchFilter =
        filter === "all"
          ? true
          : filter === "holiday"
          ? m.status === "holiday"
          : filter === "in"
          ? m.punchedIn && !m.punchOutTime
          : filter === "out"
          ? !!m.punchOutTime
          : filter === "low"
          ? m.batteryPercentage !== null && m.batteryPercentage <= 20
          : !m.punchedIn;
      return matchSearch && matchFilter;
    })
  );

  const punchedInCount = team.filter((m) => m.punchedIn && !m.punchOutTime).length;
  const punchedOutCount = team.filter((m) => !!m.punchOutTime).length;
  const holidayCount = team.filter((m) => m.status === "holiday").length;
  const absentCount = team.filter((m) => !m.punchedIn && m.status !== "holiday").length;
  const lowBatteryCount = team.filter(
    (m) => m.batteryPercentage !== null && m.batteryPercentage <= 20
  ).length;

  const filterBtns = [
    { key: "all", label: "All", count: team.length, color: "#4F7CC3" },
    { key: "in", label: "Active", count: punchedInCount, color: "#22c55e" },
    { key: "out", label: "Punched Out", count: punchedOutCount, color: "#f59e0b" },
    { key: "holiday", label: "Holiday", count: holidayCount, color: "#9333ea" },
    { key: "absent", label: "Absent", count: absentCount, color: "#ef4444" },
    { key: "low", label: "Low Battery", count: lowBatteryCount, color: "#dc2626" },
  ];

  if (loading) {
    return <PageSkeleton variant="attendance" />;
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1400, mx: "auto" }}>

      {/* Header banner */}
      <Box
        sx={{
          background: "linear-gradient(120deg, #4F7CC3 0%, #3E68AD 60%, #6d28d9 100%)",
          borderRadius: "18px", p: { xs: 2.5, sm: 3 }, mb: 3,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 2, position: "relative", overflow: "hidden",
        }}
      >
        <Box
          sx={{
            position: "absolute", right: -40, top: -40, width: 180, height: 180,
            borderRadius: "50%", bgcolor: "rgba(255,255,255,0.07)",
          }}
        />
        <Box
          sx={{
            position: "absolute", right: 60, bottom: -60, width: 140, height: 140,
            borderRadius: "50%", bgcolor: "rgba(255,255,255,0.05)",
          }}
        />

        <Box sx={{ position: "relative" }}>
          <Typography variant="h5" sx={{ color: "#fff", fontWeight: 800, mb: 0.3 }}>
            Team Attendance
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.7)", fontSize: "0.85rem" }}>
            {team.length} team members ·{" "}
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long", day: "numeric", month: "long",
            })}
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.86)", fontSize: "0.78rem", fontWeight: 600, mt: 0.35 }}>
            Selected date: {formatSelectedDateLabel(selectedDate)}
          </Typography>
          <Box sx={{ mt: 1.5, width: { xs: "100%", sm: 280 } }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
              <Typography sx={{ color: "rgba(255,255,255,0.75)", fontSize: "0.72rem" }}>
                Attendance rate
              </Typography>
              <Typography sx={{ color: "#fff", fontSize: "0.72rem", fontWeight: 700 }}>
                {team.length
                  ? Math.round(((punchedInCount + punchedOutCount) / team.length) * 100)
                  : 0}
                %
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={
                team.length ? ((punchedInCount + punchedOutCount) / team.length) * 100 : 0
              }
              sx={{
                height: 6, borderRadius: 4, bgcolor: "rgba(255,255,255,0.2)",
                "& .MuiLinearProgress-bar": { bgcolor: "#4ade80", borderRadius: 4 },
              }}
            />
          </Box>
        </Box>

        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          <TextField
            type="date"
            size="small"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            sx={{
              minWidth: 170,
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                bgcolor: "rgba(255,255,255,0.15)",
                "& fieldset": { borderColor: "rgba(255,255,255,0.24)" },
              },
              "& .MuiInputBase-input": { color: "#fff" },
            }}
          />
          {canCreateHoliday && (
            <>
              <Button
                onClick={openSettingsDialog}
                startIcon={<Settings />}
                sx={{
                  borderRadius: "12px",
                  px: 1.6,
                  py: 1,
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.22)",
                  bgcolor: "rgba(255,255,255,0.14)",
                  textTransform: "none",
                  fontWeight: 700,
                  "&:hover": { bgcolor: "rgba(255,255,255,0.24)" },
                }}
              >
                Settings
              </Button>
              <Button
                onClick={openHolidayDialog}
                startIcon={<Celebration />}
                sx={{
                  borderRadius: "12px",
                  px: 1.6,
                  py: 1,
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.22)",
                  bgcolor: "rgba(255,255,255,0.14)",
                  textTransform: "none",
                  fontWeight: 700,
                  "&:hover": { bgcolor: "rgba(255,255,255,0.24)" },
                }}
              >
                Add Holiday
              </Button>
            </>
          )}
          <Button
            onClick={(e) => setDownloadAnchor(e.currentTarget)}
            startIcon={exportingPdf ? <CircularProgress size={16} color="inherit" /> : <Download />}
            endIcon={<KeyboardArrowDown />}
            disabled={exportingPdf || team.length === 0}
            sx={{
              borderRadius: "12px",
              px: 1.8,
              py: 1,
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.28)",
              bgcolor: "rgba(255,255,255,0.18)",
              textTransform: "none",
              fontWeight: 700,
              "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
              "&.Mui-disabled": { color: "rgba(255,255,255,0.55)" },
            }}
          >
            Download
          </Button>
          <Menu
            anchorEl={downloadAnchor}
            open={Boolean(downloadAnchor)}
            onClose={() => setDownloadAnchor(null)}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 210,
                borderRadius: "14px",
                border: "1px solid #E6ECF4",
                boxShadow: "0 16px 36px rgba(20, 28, 43, 0.12)",
              },
            }}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
          >
            <MenuItem onClick={handleDownloadExcel} sx={{ py: 1.2, px: 2, gap: 1 }}>
              <ListItemIcon sx={{ minWidth: 32, color: "#43976B" }}>
                <TableView fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="Excel (.xlsx)"
                secondary="Punched-in & full sheet"
                primaryTypographyProps={{ fontSize: "0.86rem", fontWeight: 600, color: "#141C2B" }}
                secondaryTypographyProps={{ fontSize: "0.7rem", color: "#6C7A8E" }}
              />
            </MenuItem>
            <Divider sx={{ my: 0.25 }} />
            <MenuItem onClick={handleDownloadPdf} sx={{ py: 1.2, px: 2, gap: 1 }}>
              <ListItemIcon sx={{ minWidth: 32, color: "#C9686D" }}>
                <PictureAsPdf fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="PDF Report"
                secondary="With You & Me Solar logo"
                primaryTypographyProps={{ fontSize: "0.86rem", fontWeight: 600, color: "#141C2B" }}
                secondaryTypographyProps={{ fontSize: "0.7rem", color: "#6C7A8E" }}
              />
            </MenuItem>
          </Menu>
          <Tooltip title="Refresh attendance">
            <IconButton
              onClick={() => fetchData(false)}
              sx={{
                bgcolor: "rgba(255,255,255,0.15)", color: "#fff",
                borderRadius: "12px", width: 44, height: 44,
                "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
              }}
            >
              <Refresh
                sx={{
                  animation: refreshing ? "spin 0.8s linear infinite" : "none",
                  "@keyframes spin": {
                    from: { transform: "rotate(0deg)" },
                    to: { transform: "rotate(360deg)" },
                  },
                }}
              />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Stats row */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
          gap: 2, mb: 3,
        }}
      >
        {[
          { label: "Total", value: team.length, color: "#4F7CC3", bg: "#eff6ff" },
          { label: "Active Now", value: punchedInCount, color: "#16a34a", bg: "#f0fdf4" },
          { label: "Punched Out", value: punchedOutCount, color: "#d97706", bg: "#fffbeb" },
          { label: "Holiday", value: holidayCount, color: "#9333ea", bg: "#faf5ff" },
          { label: "Absent", value: absentCount, color: "#dc2626", bg: "#fef2f2" },
          { label: "Low Battery", value: lowBatteryCount, color: "#b45309", bg: "#fefce8" },
        ].map((stat) => (
          <Box
            key={stat.label}
            sx={{
              bgcolor: stat.bg, borderRadius: "14px", p: 2, textAlign: "center",
              border: `1.5px solid ${stat.color}22`,
            }}
          >
            <Typography
              sx={{ fontSize: "1.6rem", fontWeight: 800, color: stat.color, lineHeight: 1 }}
            >
              {stat.value}
            </Typography>
            <Typography sx={{ fontSize: "0.72rem", color: "#64748b", mt: 0.4, fontWeight: 500 }}>
              {stat.label}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Search + Filter */}
      <Box
        sx={{ display: "flex", gap: 1.5, mb: 2.5, flexWrap: "wrap", alignItems: "center" }}
      >
        <TextField
          placeholder="Search team members..."
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search sx={{ fontSize: "1rem", color: "#94a3b8" }} />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1, minWidth: 200,
            "& .MuiOutlinedInput-root": {
              borderRadius: "10px", bgcolor: "#fff",
              "& fieldset": { borderColor: "#e2e8f0" },
            },
          }}
        />
        {actionMessage.text && (
          <Box
            sx={{
              px: 1.25, py: 0.85, borderRadius: "10px",
              bgcolor: actionMessage.type === "success" ? "#f0fdf4" : "#fef2f2",
              color: actionMessage.type === "success" ? "#166534" : "#b91c1c",
              border: `1px solid ${actionMessage.type === "success" ? "#bbf7d0" : "#fecaca"}`,
              fontSize: "0.76rem", fontWeight: 600,
            }}
          >
            {actionMessage.text}
          </Box>
        )}
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {filterBtns.map((btn) => (
            <Box
              key={btn.key}
              onClick={() => setFilter(btn.key)}
              sx={{
                px: 1.5, py: 0.6, borderRadius: "8px", cursor: "pointer",
                fontSize: "0.78rem", fontWeight: 600,
                border: `1.5px solid ${filter === btn.key ? btn.color : "#e2e8f0"}`,
                bgcolor: filter === btn.key ? `${btn.color}15` : "#fff",
                color: filter === btn.key ? btn.color : "#64748b",
                transition: "all 0.15s", userSelect: "none",
                display: "flex", alignItems: "center", gap: 0.5,
                "&:hover": { borderColor: btn.color, color: btn.color },
              }}
            >
              {btn.label}
              <Box
                sx={{
                  bgcolor: filter === btn.key ? btn.color : "#e2e8f0",
                  color: filter === btn.key ? "#fff" : "#64748b",
                  borderRadius: "5px", px: 0.6, py: 0.1,
                  fontSize: "0.65rem", fontWeight: 700, lineHeight: 1.6,
                }}
              >
                {btn.count}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Typography sx={{ fontSize: "0.72rem", color: "#94a3b8", mb: 0.5 }}>
        {isTodayValue(selectedDate) ? "Auto-refresh is active for today" : "Viewing saved attendance for selected date"}
      </Typography>
      <Typography sx={{ fontSize: "0.72rem", color: "#94a3b8", mb: 2 }}>
        Auto-refreshes every 60s · Last updated:{" "}
        {lastRefreshed.toLocaleTimeString("en-IN", {
          hour: "2-digit", minute: "2-digit", second: "2-digit",
        })}
      </Typography>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <Box sx={{ textAlign: "center", py: 6, color: "#94a3b8" }}>
          <Person sx={{ fontSize: 48, mb: 1, opacity: 0.4 }} />
          <Typography>No members found</Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr", sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)", lg: "repeat(4, 1fr)",
            },
            gap: 2.5,
            alignItems: "stretch",
          }}
        >
          {filtered.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </Box>
      )}

      <Dialog
        open={holidayDialogOpen}
        onClose={() => !holidaySubmitting && setHolidayDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "18px" } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", pb: 1 }}>
          Create Holiday
        </DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Holiday Date"
              type="date"
              value={holidayDate}
              onChange={(e) => setHolidayDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Reason"
              placeholder="Example: Ram Navami, Office Closed, National Holiday"
              value={holidayReason}
              onChange={(e) => setHolidayReason(e.target.value)}
              multiline
              minRows={3}
            />
            <Box
              sx={{
                px: 1.25, py: 1, borderRadius: "12px",
                bgcolor: "#faf5ff", border: "1px solid #e9d5ff",
              }}
            >
              <Typography sx={{ fontSize: "0.76rem", fontWeight: 700, color: "#7e22ce" }}>
                This will mark the selected date as holiday for all scoped users.
              </Typography>
              <Typography sx={{ fontSize: "0.72rem", color: "#6b21a8", mt: 0.4 }}>
                Users who already punched in or punched out on that date will be skipped.
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setHolidayDialogOpen(false)}
            disabled={holidaySubmitting}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateHoliday}
            disabled={holidaySubmitting}
            startIcon={holidaySubmitting ? <CircularProgress size={14} color="inherit" /> : <Celebration />}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "10px",
              background: "linear-gradient(135deg, #9333ea, #7c3aed)",
            }}
          >
            {holidaySubmitting ? "Saving..." : "Save Holiday"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={settingsOpen}
        onClose={() => !settingsSaving && setSettingsOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "18px" } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#0f172a", pb: 1 }}>
          Attendance Settings
        </DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Office Punch In Time"
              type="time"
              value={attendanceSettings.officePunchInTime}
              helperText="Use 24-hour time, for example 08:00"
              onChange={(e) =>
                setAttendanceSettings((prev) => ({
                  ...prev,
                  officePunchInTime: e.target.value,
                }))
              }
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Office Punch Out Time"
              type="time"
              value={attendanceSettings.officePunchOutTime}
              helperText="Use 24-hour time. For 6 PM enter 18:00, not 06:00."
              onChange={(e) =>
                setAttendanceSettings((prev) => ({
                  ...prev,
                  officePunchOutTime: e.target.value,
                }))
              }
              InputLabelProps={{ shrink: true }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={attendanceSettings.blockEarlyPunchIn}
                  onChange={(e) =>
                    setAttendanceSettings((prev) => ({
                      ...prev,
                      blockEarlyPunchIn: e.target.checked,
                    }))
                  }
                />
              }
              label="Block punch in before office time"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={attendanceSettings.autoPunchOutEnabled}
                  onChange={(e) =>
                    setAttendanceSettings((prev) => ({
                      ...prev,
                      autoPunchOutEnabled: e.target.checked,
                    }))
                  }
                />
              }
              label="Auto punch out at office time"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setSettingsOpen(false)}
            disabled={settingsSaving}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveAttendanceSettings}
            disabled={settingsSaving}
            startIcon={settingsSaving ? <CircularProgress size={14} color="inherit" /> : <Settings />}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "10px",
              background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
            }}
          >
            {settingsSaving ? "Saving..." : "Save Settings"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TeamAttendance;
