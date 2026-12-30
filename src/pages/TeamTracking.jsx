  // pages/TeamTracking.jsx
  import React, { useState, useEffect, useCallback } from "react";
  import {
    Box, Typography, Button, Grid, Paper, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Avatar, Chip, IconButton, Stack,
    Tooltip, alpha, useMediaQuery, useTheme, Badge, Skeleton, InputBase,
  } from "@mui/material";
  import {
    Add, Groups, RadioButtonChecked, Storefront,
    AssignmentLate, LocationOn, MyLocation,
    TrendingUp, AccessTime, ChevronRight, Search, Refresh, Close,
  } from "@mui/icons-material";
  import axios from "axios";
  import { useNavigate } from "react-router-dom";
  import { buildCacheKey, getCachedData, setCachedData } from "../utils/apiCache";

  const API = "https://solar-backend-2-r6k9.onrender.com";
  const PRIMARY = "#4F7CC3";

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const handleAuthError = (error) => {
    if (error?.response?.status !== 401) return false;

    localStorage.removeItem("token");
    localStorage.removeItem("authToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    window.location.href = "/login";
    return true;
  };

  const formatTime = (iso) =>
    iso
      ? new Date(iso).toLocaleTimeString("en-IN", {
          hour: "2-digit", minute: "2-digit", hour12: true,
        })
      : null;

  const resolveAddress = (address) => {
    if (!address) return null;
    if (typeof address === "string") return address;
    return address.full || address.short || [address.road, address.city].filter(Boolean).join(", ") || null;
  };

  const locationAddressCache = new window.Map();

  const fetchLocationAddress = async (lat, lng) => {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return "";

    const key = `${numLat.toFixed(5)},${numLng.toFixed(5)}`;
    if (locationAddressCache.has(key)) return locationAddressCache.get(key);

    let address = "";

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${numLat}&lon=${numLng}&format=json`
      );
      const data = await res.json();
      if (data) {
        const addr = data.address || {};
        const street = addr.road || addr.pedestrian || addr.street || "";
        const area = addr.suburb || addr.neighbourhood || addr.quarter || addr.residential || addr.village || "";
        const city = addr.city || addr.town || addr.county || addr.state_district || "";
        const state = addr.state || "";
        const postcode = addr.postcode || "";

        const locationParts = [street, area, city, state, postcode].filter(Boolean);
        if (locationParts.length >= 2) {
          address = locationParts.join(", ");
        } else if (data.display_name) {
          address = data.display_name;
        }
      }
    } catch (e) {}

    if (!address) {
      try {
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${numLat}&longitude=${numLng}&localityLanguage=en`
        );
        const data = await res.json();
        if (data) {
          const parts = [
            data.locality || data.city || data.name,
            data.principalSubdivision || data.state,
            data.countryName,
          ].filter(Boolean);
          if (parts.length > 0) address = parts.join(", ");
        }
      } catch (e) {}
    }

    if (address) {
      locationAddressCache.set(key, address);
    }
    return address;
  };

  const MemberLocationAddress = ({ location, lat, lng }) => {
    const isRawCoords = (text) => {
      if (!text || typeof text !== "string") return true;
      const trimmed = text.trim();
      return !trimmed || trimmed.includes("°") || /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(trimmed);
    };

    const [addressText, setAddressText] = useState(() => {
      return isRawCoords(location) ? "" : location.trim();
    });
    const [loading, setLoading] = useState(!addressText && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)));

    useEffect(() => {
      if (addressText) return;

      const numLat = Number(lat);
      const numLng = Number(lng);
      if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
        setLoading(false);
        return;
      }

      let cancelled = false;
      setLoading(true);

      fetchLocationAddress(numLat, numLng).then((resolved) => {
        if (!cancelled) {
          setAddressText(resolved || `${numLat.toFixed(6)}, ${numLng.toFixed(6)}`);
          setLoading(false);
        }
      });

      return () => {
        cancelled = true;
      };
    }, [location, lat, lng, addressText]);

    if (loading) {
      return <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Fetching address...</span>;
    }

    if (addressText) {
      return <span>{addressText}</span>;
    }

    if (location && !isRawCoords(location)) {
      return <span>{location}</span>;
    }

    return <span style={{ color: "#94a3b8" }}>Not punched in</span>;
  };

  const avatarColors = ["#4F7CC3","#7c3aed","#0ea5e9","#f59e0b","#10b981","#f43f5e","#8b5cf6","#06b6d4"];
  const getAvatarColor = (name = "") => avatarColors[name.charCodeAt(0) % avatarColors.length];

  // Map dutyStatus from backend → UI status key
  const getDutyStatus = (att, user) => {
    if (!att || !att.punchIn?.time) return "offline";
    if (att.punchIn?.time && !att.punchOut?.time) return "active";
    if (att.punchIn?.time && att.punchOut?.time) return "completed";
    return "offline";
  };

  // ── Status Config ─────────────────────────────────────────────────────────────
  const STATUS_CONFIG = {
    active: {
      label: "On Duty",
      bg: alpha("#10b981", 0.1),
      color: "#059669",
      dotColor: "#10b981",
      pulse: true,
    },
    completed: {
      label: "Completed",
      bg: alpha("#4E86C6", 0.1),
      color: "#4F7CC3",
      dotColor: "#4E86C6",
      pulse: false,
    },
    offline: {
      label: "Not Punched In",
      bg: "#f1f5f9",
      color: "#64748b",
      dotColor: "#94a3b8",
      pulse: false,
    },
    location_off: {
      label: "Location Off",
      bg: alpha("#ef4444", 0.1),
      color: "#dc2626",
      dotColor: "#ef4444",
      pulse: true,
    },
    no_signal: {
      label: "No Signal",
      bg: alpha("#f59e0b", 0.12),
      color: "#d97706",
      dotColor: "#f59e0b",
      pulse: true,
    },
    logged_out: {
      label: "Logged Out",
      bg: alpha("#ef4444", 0.1),
      color: "#dc2626",
      dotColor: "#dc2626",
      pulse: false,
    },
  };




  const getBatteryColor = (pct) => {
    if (pct === null || pct === undefined) return { color: "#94a3b8", bg: "#f1f5f9", label: "N/A" };
    if (pct > 60) return { color: "#059669", bg: alpha("#10b981", 0.1), label: `${pct}%` };
    if (pct > 20) return { color: "#d97706", bg: alpha("#f59e0b", 0.1), label: `${pct}%` };
    return { color: "#dc2626", bg: alpha("#ef4444", 0.1), label: `${pct}%` };
  };


  const BatteryChip = ({ percentage, isCharging }) => {
    const { color, bg, label } = getBatteryColor(percentage);
    const icon =
      percentage === null ? "🔋" :
      isCharging          ? "⚡" :
      percentage > 60     ? "🔋" :
      percentage > 20     ? "🪫" : "❗";

    return (
      <Chip
        size="small"
        label={`${icon} ${label}`}
        sx={{
          bgcolor: bg, color, fontWeight: 700,
          fontSize: "0.65rem", height: 24, borderRadius: "999px",
        }}
      />
    );
  };

  // ── StatusChip ────────────────────────────────────────────────────────────────
  const StatusChip = ({ status, reason }) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.offline;
    const chip = (
      <Chip
        size="small"
        label={cfg.label}
        icon={
          <Box component="span" sx={{
            width: 6, height: 6, borderRadius: "50%", bgcolor: cfg.dotColor,
            flexShrink: 0, ml: "6px !important",
            ...(cfg.pulse && {
              animation: "dotPulse 1.5s ease-in-out infinite",
              "@keyframes dotPulse": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.3 } },
            }),
          }} />
        }
        sx={{
          bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: "0.65rem",
          height: 24, borderRadius: "999px", "& .MuiChip-icon": { mr: 0 },
        }}
      />
    );
    return reason ? <Tooltip title={reason}>{chip}</Tooltip> : chip;
  };

  // ── Mobile Member Card ────────────────────────────────────────────────────────
  const MemberCard = ({ member, onViewDetails }) => (
    <Paper elevation={0} sx={{
      borderRadius: "1rem", border: "1px solid #e8edf5", bgcolor: "#fff", p: 2,
      transition: "all 0.2s",
      "&:hover": { boxShadow: "0 8px 24px rgba(19,109,236,0.08)", borderColor: alpha(PRIMARY, 0.2), transform: "translateY(-1px)" },
    }}>
      {/* Top Row */}
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={1.5}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Badge overlap="circular" anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            badgeContent={
              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: STATUS_CONFIG[member.status]?.dotColor, border: "2px solid #fff" }} />
            }>
            <Avatar sx={{ width: 46, height: 46, border: "2px solid #f0f4fa", bgcolor: member.avatarColor, fontWeight: 700, fontSize: "1rem" }}>
              {member.initials}
            </Avatar>
          </Badge>
          <Box>
            <Typography fontWeight={700} fontSize="0.88rem" color="#0f172a" lineHeight={1.3}>{member.name}</Typography>
            <Typography fontSize="0.7rem" color="#94a3b8" fontWeight={500}>{member.role}</Typography>
          </Box>
        </Stack>
        <StatusChip status={member.status} reason={member.trackingReason} />
      </Stack>

      <Divider sx={{ borderColor: "#f1f5f9", mb: 1.5 }} />

      {/* Location */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
          <LocationOn sx={{ fontSize: 14, color: member.status === "offline" ? "#cbd5e1" : PRIMARY, flexShrink: 0 }} />
          <Typography fontSize="0.75rem" color="#475569" fontWeight={500} noWrap>
            <MemberLocationAddress location={member.location} lat={member.punchInLat} lng={member.punchInLng} />
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0, ml: 1 }}>
          <AccessTime sx={{ fontSize: 13, color: "#cbd5e1" }} />
          <Typography fontSize="0.7rem" color="#94a3b8">{member.checkin || "—"}</Typography>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Typography fontSize="0.68rem" color="#94a3b8" fontWeight={700} textTransform="uppercase" letterSpacing="0.04em">
          Battery
        </Typography>
        <BatteryChip percentage={member.batteryPercentage} isCharging={member.isCharging} />
      </Stack>

      {/* Footer */}
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Box sx={{ px: 1.25, py: 0.4, borderRadius: "0.375rem", bgcolor: alpha(PRIMARY, 0.06), display: "inline-flex", alignItems: "center", gap: 0.5 }}>
          <Storefront sx={{ fontSize: 12, color: PRIMARY }} />
          <Typography fontSize="0.65rem" fontWeight={700} color={PRIMARY}>
            {member.visits} visits today
          </Typography>
        </Box>
        <Button size="small" endIcon={<ChevronRight sx={{ fontSize: 14, ml: -0.5 }} />}
          onClick={onViewDetails}
          sx={{
            color: PRIMARY, border: `1px solid ${alpha(PRIMARY, 0.2)}`, bgcolor: alpha(PRIMARY, 0.05),
            fontWeight: 700, fontSize: "0.7rem", borderRadius: "0.5rem", textTransform: "none",
            px: 1.5, py: 0.55,
            "&:hover": { bgcolor: PRIMARY, color: "#fff", borderColor: PRIMARY },
          }}>
          Details
        </Button>
      </Stack>
    </Paper>
  );

  // ── Table Row Skeleton (matches all 7 real columns) ───────────────────────────
  const TableRowSkeleton = () => (
    <TableRow sx={{ "&:last-child td": { borderBottom: "none" } }}>
      {/* Team Member */}
      <TableCell sx={{ pl: 3, py: 2 }}>
        <Stack direction="row" spacing={1.75} alignItems="center">
          <Skeleton variant="circular" width={42} height={42} sx={{ flexShrink: 0 }} />
          <Box sx={{ minWidth: 120 }}>
            <Skeleton variant="rectangular" width={128} height={13} sx={{ borderRadius: "6px", mb: 0.85, bgcolor: "#CED9E8" }} />
            <Skeleton variant="rectangular" width={62} height={10} sx={{ borderRadius: "5px" }} />
          </Box>
        </Stack>
      </TableCell>
      {/* Status */}
      <TableCell>
        <Skeleton variant="rectangular" width={82} height={24} sx={{ borderRadius: "999px" }} />
      </TableCell>
      {/* Punch-In Location */}
      <TableCell align="center">
        <Skeleton variant="rectangular" width={150} height={13} sx={{ borderRadius: "6px", mx: "auto" }} />
      </TableCell>
      {/* Punch-In Time */}
      <TableCell align="center">
        <Skeleton variant="rectangular" width={76} height={13} sx={{ borderRadius: "6px", mx: "auto" }} />
      </TableCell>
      {/* Battery */}
      <TableCell align="center">
        <Skeleton variant="rectangular" width={58} height={24} sx={{ borderRadius: "999px", mx: "auto" }} />
      </TableCell>
      {/* Visits Today */}
      <TableCell align="center">
        <Skeleton variant="rectangular" width={54} height={24} sx={{ borderRadius: "999px", mx: "auto" }} />
      </TableCell>
      {/* Actions */}
      <TableCell align="right" sx={{ pr: 3 }}>
        <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center">
          <Skeleton variant="rectangular" width={34} height={32} sx={{ borderRadius: "8px" }} />
          <Skeleton variant="rectangular" width={92} height={32} sx={{ borderRadius: "8px", bgcolor: "#CED9E8" }} />
        </Stack>
      </TableCell>
    </TableRow>
  );

  // ── Mobile Card Skeleton ──────────────────────────────────────────────────────
  const MemberCardSkeleton = () => (
    <Paper elevation={0} sx={{ p: 2, borderRadius: "16px", border: "1px solid #E6ECF4", bgcolor: "#fff" }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.75 }}>
        <Skeleton variant="circular" width={42} height={42} sx={{ flexShrink: 0 }} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="rectangular" width="62%" height={14} sx={{ borderRadius: "6px", mb: 0.75, bgcolor: "#CED9E8" }} />
          <Skeleton variant="rectangular" width="38%" height={10} sx={{ borderRadius: "5px" }} />
        </Box>
        <Skeleton variant="rectangular" width={72} height={22} sx={{ borderRadius: "999px" }} />
      </Stack>
      <Stack spacing={0.9} sx={{ mb: 1.75 }}>
        <Skeleton variant="rectangular" width="85%" height={12} sx={{ borderRadius: "6px" }} />
        <Skeleton variant="rectangular" width="52%" height={12} sx={{ borderRadius: "6px" }} />
      </Stack>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Skeleton variant="rectangular" width={88} height={24} sx={{ borderRadius: "6px" }} />
        <Skeleton variant="rectangular" width={78} height={28} sx={{ borderRadius: "8px", bgcolor: "#CED9E8" }} />
      </Stack>
    </Paper>
  );

  // ── Main Component ────────────────────────────────────────────────────────────
  export default function TeamTracking() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));
    const navigate = useNavigate();

    const [hoveredRow, setHoveredRow] = useState(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [teamMembers, setTeamMembers] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [summary, setSummary] = useState({ total: 0, active: 0, visitsToday: 0, pending: 0 });

    // ── Fetch Data (with 60s user-scoped cache) ─────────────────────────────────
    const fetchData = useCallback(async (showSpinner = true, forceRefresh = false) => {
      const today = new Date().toISOString().split("T")[0];
      const cacheKey = buildCacheKey(`/team-tracking/merged`, { date: today });

      if (!forceRefresh) {
        const cached = getCachedData(cacheKey);
        if (cached) {
          setTeamMembers(cached.members || []);
          setSummary(cached.summary || { total: 0, active: 0, visitsToday: 0, pending: 0 });
          setLoading(false);
          if (!showSpinner) setRefreshing(false);
          return;
        }
      }

      if (showSpinner) setLoading(true);
      else setRefreshing(true);

      try {
        const headers = getAuthHeaders();

        // Step 1: Fetch team members
        let rawUsers = [];
        try {
          const usersRes = await axios.get(`${API}/api/v1/user/getManagerUnderUserList`, {
            headers, params: { limit: 200 },
          });
          rawUsers = usersRes.data?.result?.users || usersRes.data?.data?.users || [];
        } catch (e) {
          if (handleAuthError(e)) return;
          console.error("Users fetch failed:", e.message);
        }

        // Step 2: Fetch today's attendance (for punch-in locations)
        let attendances = [];
        try {
          const attRes = await axios.get(`${API}/api/v1/attendance`, {
            headers, params: { startDate: today, endDate: today, limit: 200 },
          });
          attendances = attRes.data?.result?.attendances || attRes.data?.data?.attendances || [];
        } catch (e) {
          if (handleAuthError(e)) return;
          console.error("Attendance fetch failed:", e.message);
        }

        // Step 3: Fetch today's visit stats per user
       let visits = [];
try {
  const visitsRes = await axios.get(`${API}/api/v1/visit`, {
    headers, params: { startDate: today, endDate: today, limit: 100 },
  });
  visits = visitsRes.data?.result?.visits || visitsRes.data?.data?.visits || [];
} catch (e) {
  if (handleAuthError(e)) return;
  console.error("Visits fetch failed:", e.message);
}

        // Step 4: Fetch latest battery logs for the team
        let batteryMap = {};
        try {
          const userIds = rawUsers.map((u) => String(u._id || u.id)).filter(Boolean);
          if (userIds.length > 0) {
            const battRes = await axios.get(`${API}/api/v1/battery/all-latest`, {
              headers, params: { userIds: userIds.join(",") },
            });
            const batteryLogs = battRes.data?.data || battRes.data?.result || [];
            batteryLogs.forEach((b) => {
              const key = String(b.userId || b.user?._id || b.user || b._id || "");
              if (key) {
                batteryMap[key] = {
                  percentage: typeof b.percentage === "number" ? b.percentage : null,
                  isCharging: b.isCharging ?? false,
                };
              }
            });
          }
        } catch (e) {
          if (handleAuthError(e)) return;
          console.error("Battery fetch failed:", e.message);
        }

        // Step 5: Fetch tracking status for field users
        let trackingStatusMap = {};
        try {
          const userIds = rawUsers.map((u) => String(u._id || u.id)).filter(Boolean);
          if (userIds.length > 0) {
            const trackingRes = await axios.get(`${API}/api/v1/tracking-status`, {
              headers, params: { userIds: userIds.join(",") },
            });
            const trackingStatuses = trackingRes.data?.data || trackingRes.data?.result || [];
            trackingStatuses.forEach((entry) => {
              const key = String(entry.userId || entry.user?._id || entry.user || "");
              if (key) trackingStatusMap[key] = entry;
            });
          }
        } catch (e) {
          if (handleAuthError(e)) return;
          console.error("Tracking status fetch failed:", e.message);
        }

        // Step 6: Map attendance by userId
        const attMap = {};
        attendances.forEach((a) => {
          const uid = String(a.user?._id || a.user?.id || a.user || "");
          if (uid) attMap[uid] = a;
        });

        // Step 7: Count visits by userId
        const visitCountMap = {};
        visits.forEach((v) => {
          const uid = String(v.user?._id || v.user?.id || v.user || "");
          if (uid) visitCountMap[uid] = (visitCountMap[uid] || 0) + 1;
        });

        // Step 8: Merge into member objects
        const merged = rawUsers.map((u) => {
          const uid = String(u._id || u.id || "");
          const att = attMap[uid] || null;
          const baseStatus = getDutyStatus(att, u);
          const trackingStatus = trackingStatusMap[uid] || null;
          const status =
            baseStatus === "active" && trackingStatus?.derivedState === "logged_out"
              ? "logged_out"
              : baseStatus === "active" && trackingStatus?.derivedState === "location_off"
              ? "location_off"
              : baseStatus === "active" && trackingStatus?.derivedState === "no_signal"
              ? "no_signal"
              : baseStatus;
          const punchInTime = att?.punchIn?.time ? formatTime(att.punchIn.time) : null;
          const punchOutTime = att?.punchOut?.time ? formatTime(att.punchOut.time) : null;
          const punchBattery = att?.punchIn?.battery || att?.metadata?.batteryAtPunchIn || null;
          const normalizedPunchBattery =
            punchBattery?.percentage !== undefined && punchBattery?.percentage !== null
              ? Number(punchBattery.percentage)
              : null;
          const latestBattery =
            batteryMap[uid]?.percentage !== undefined && batteryMap[uid]?.percentage !== null
              ? Number(batteryMap[uid].percentage)
              : null;
          const resolvedBatteryPercentage = Number.isFinite(latestBattery)
            ? latestBattery
            : (Number.isFinite(normalizedPunchBattery) ? normalizedPunchBattery : null);
          const resolvedIsCharging = Number.isFinite(latestBattery)
            ? (batteryMap[uid]?.isCharging ?? false)
            : (punchBattery?.isCharging ?? false);

          return {
            id: uid,
            name: `${u.firstName || ""} ${u.lastName || ""}`.trim(),
            firstName: u.firstName || "",
            lastName: u.lastName || "",
            role: u.role || "TEAM",
            email: u.email || "",
            phoneNumber: u.phoneNumber || "",
            initials: (u.firstName?.[0] || "").toUpperCase() + (u.lastName?.[0] || "").toUpperCase(),
            avatarColor: getAvatarColor(u.firstName || ""),
            status,
            // Punch-in address = user's location when they started
            location: resolveAddress(att?.punchIn?.address) || resolveAddress(att?.punchOut?.address) || null,
            // Punch-in coordinates for map
            punchInLat: att?.punchIn?.location?.lat || null,
            punchInLng: att?.punchIn?.location?.lng || null,
            checkin: punchInTime
              ? `${punchInTime}${punchOutTime ? ` → ${punchOutTime}` : ""}`
              : null,
            punchInTime,
            punchOutTime,
            visits: visitCountMap[uid] || 0,
            batteryPercentage: resolvedBatteryPercentage,
            isCharging: resolvedIsCharging,
            lastHeartbeatAt: trackingStatus?.lastHeartbeatAt || null,
            trackingState: trackingStatus?.derivedState || "ok",
            trackingReason: trackingStatus?.derivedReason || trackingStatus?.lastLocationOffReason || "",
          };
        });

        setTeamMembers(merged);

        // Summary stats
        const activeCount = merged.filter((m) => m.status === "active").length;
        const totalVisits = Object.values(visitCountMap).reduce((a, b) => a + b, 0);
        const computedSummary = {
          total: merged.length,
          active: activeCount,
          visitsToday: totalVisits,
          pending: merged.filter((m) => m.status === "offline").length,
        };
        setSummary(computedSummary);
        setCachedData(cacheKey, { members: merged, summary: computedSummary }, 60 * 1000);

      } catch (err) {
        console.error("TeamTracking fetch error:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Auto-refresh every 60s (bypass cache to stay live)
    useEffect(() => {
      const t = setInterval(() => fetchData(false, true), 60000);
      return () => clearInterval(t);
    }, [fetchData]);

    const filteredMembers = teamMembers.filter((member) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [
        member.name,
        member.role,
        member.email,
        member.phoneNumber,
        member.location,
        member.status,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });

    const handleSearchSubmit = (e) => {
      if (e) e.preventDefault();
      setPage(1);
    };

    const paginationLabels = isMobile
      ? ["Prev", "1", "2", "3", "Next"]
      : ["Previous", "1", "2", "3", "Next"];

    const SUMMARY_CARDS = [
      {
        title: "Total Members",
        value: loading ? "—" : String(summary.total),
        icon: <Groups />,
        iconBg: alpha("#4E86C6", 0.1),
        iconColor: "#4F7CC3",
        sub: null,
      },
      {
        title: "Currently Active",
        value: loading ? "—" : String(summary.active),
        icon: <RadioButtonChecked />,
        iconBg: alpha("#10b981", 0.1),
        iconColor: "#059669",
        sub: "live",
        subText: "On duty now",
      },
      {
        title: "Visits Today",
        value: loading ? "—" : String(summary.visitsToday),
        icon: <Storefront />,
        iconBg: alpha("#f59e0b", 0.1),
        iconColor: "#d97706",
        sub: "trend",
        subText: "Total field visits",
      },
      {
        title: "Not Punched In",
        value: loading ? "—" : String(summary.pending),
        icon: <AssignmentLate />,
        iconBg: alpha("#ef4444", 0.1),
        iconColor: "#dc2626",
        sub: null,
      },
    ];

    return (
      <Box sx={{ minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

        {/* ── Mobile Top Bar ──────────────────────────────────────────────── */}
        {isMobile && (
          <Box sx={{
            bgcolor: "#fff", px: 2.5, py: 1.5, borderBottom: "1px solid #e8edf5",
            position: "sticky", top: 0, zIndex: 100, boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
          }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography fontWeight={800} fontSize="1.05rem" color="#0f172a" letterSpacing="-0.3px">
                Team Tracking
              </Typography>
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={() => fetchData(false, true)} sx={{ color: "#64748b", borderRadius: "0.5rem" }}>
                  <Refresh sx={{
                    fontSize: 20,
                    animation: refreshing ? "spin 0.8s linear infinite" : "none",
                    "@keyframes spin": { from: { transform: "rotate(0deg)" }, to: { transform: "rotate(360deg)" } },
                  }} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>
        )}

        <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1400, mx: "auto" }}>

          {/* ── Desktop Header ───────────────────────────────────────────── */}
          {!isMobile && (
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 4 }}>
              <Box>
                <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.5px", color: "#0f172a", lineHeight: 1.1 }}>
                  Team Tracking
                </Typography>
                <Typography variant="body2" sx={{ color: "#94a3b8", mt: 0.5, fontWeight: 500 }}>
                  Real-time field activity and team locations
                </Typography>
              </Box>
              <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap">
                <Box
                  component="form"
                  onSubmit={handleSearchSubmit}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    bgcolor: "#fff",
                    border: "1px solid #D5DFEB",
                    borderRadius: "999px",
                    pl: 1.75,
                    pr: 0.5,
                    py: 0.4,
                    width: { sm: 250, md: 300 },
                    transition: "all 0.2s ease",
                    "&:focus-within": {
                      borderColor: PRIMARY,
                      boxShadow: `0 0 0 3px ${alpha(PRIMARY, 0.14)}`,
                    },
                  }}
                >
                  <Search sx={{ fontSize: 18, color: "#94A2B5", mr: 1 }} />
                  <InputBase
                    placeholder="Search members..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    sx={{
                      flex: 1,
                      fontSize: "0.84rem",
                      color: "#141C2B",
                      "& input::placeholder": { color: "#94A2B5", opacity: 1 },
                    }}
                  />
                  {searchQuery && (
                    <IconButton
                      size="small"
                      onClick={() => setSearchQuery("")}
                      sx={{ color: "#94A2B5", p: 0.4, mr: 0.4 }}
                    >
                      <Close sx={{ fontSize: 16 }} />
                    </IconButton>
                  )}
                  <Button
                    type="submit"
                    size="small"
                    variant="contained"
                    sx={{
                      bgcolor: "#DCE8FA",
                      color: PRIMARY,
                      fontWeight: 600,
                      fontSize: "0.78rem",
                      borderRadius: "999px",
                      textTransform: "none",
                      px: 1.75,
                      py: 0.5,
                      minWidth: "auto",
                      boxShadow: "none",
                      "&:hover": { bgcolor: "#CDE0F7", boxShadow: "none" },
                    }}
                  >
                    Search
                  </Button>
                </Box>
                <Tooltip title="Refresh">
                  <IconButton onClick={() => fetchData(false, true)} sx={{ color: PRIMARY, bgcolor: "#DCE8FA", borderRadius: "999px", width: 38, height: 38, "&:hover": { bgcolor: "#CDE0F7" } }}>
                    <Refresh sx={{
                      fontSize: 18,
                      animation: refreshing ? "spin 0.8s linear infinite" : "none",
                      "@keyframes spin": { from: { transform: "rotate(0deg)" }, to: { transform: "rotate(360deg)" } },
                    }} />
                  </IconButton>
                </Tooltip>
                <Button variant="contained" startIcon={<Add sx={{ fontSize: 18 }} />}
                  onClick={() => navigate("/add-visit")}
                  sx={{ bgcolor: PRIMARY, color: "#fff", fontWeight: 600, fontSize: "0.82rem", borderRadius: "999px", textTransform: "none", px: 2.5, py: 0.9, boxShadow: "none", "&:hover": { bgcolor: "#3E68AD", boxShadow: `0 4px 12px ${alpha(PRIMARY, 0.25)}` } }}>
                  Add Visit
                </Button>
              </Stack>
            </Box>
          )}

          {/* ── Summary Cards ────────────────────────────────────────────── */}
          <Grid container spacing={{ xs: 1.5, sm: 2, md: 2.5 }} sx={{ mb: { xs: 3, md: 4 } }}>
            {SUMMARY_CARDS.map((card, i) => (
              <Grid item xs={6} sm={6} lg={3} key={i}>
                <Paper elevation={0} sx={{
                  p: { xs: 1.75, sm: 2.5 }, borderRadius: "0.875rem", border: "1px solid #e8edf5",
                  bgcolor: "#fff", height: "100%", transition: "all 0.2s",
                  "&:hover": { boxShadow: "0 6px 20px rgba(0,0,0,0.07)", transform: "translateY(-1px)" },
                }}>
                  <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: { xs: 1.5, sm: 2 } }}>
                    <Box>
                      <Typography sx={{ color: "#94a3b8", fontWeight: 500, fontSize: { xs: "0.68rem", sm: "0.75rem" }, display: "block", mb: 0.5 }}>
                        {card.title}
                      </Typography>
                      {loading ? (
                        <Skeleton variant="rectangular" width={54} height={26} sx={{ borderRadius: "7px", mt: 0.5, bgcolor: "#CED9E8" }} />
                      ) : (
                        <Typography fontWeight={800} sx={{ color: "#0f172a", fontSize: { xs: "1.6rem", sm: "1.9rem" }, lineHeight: 1, letterSpacing: "-0.5px" }}>
                          {card.value}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ p: { xs: 0.75, sm: 1 }, borderRadius: "0.6rem", bgcolor: card.iconBg, color: card.iconColor, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {React.cloneElement(card.icon, { sx: { fontSize: { xs: 18, sm: 22 } } })}
                    </Box>
                  </Box>
                  {card.sub === "live" && (
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                      <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#10b981", flexShrink: 0, animation: "livePulse 1.5s ease-in-out infinite", "@keyframes livePulse": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.3 } } }} />
                      <Typography sx={{ color: "#64748b", fontWeight: 600, fontSize: "0.68rem" }}>{card.subText}</Typography>
                    </Stack>
                  )}
                  {card.sub === "trend" && (
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <TrendingUp sx={{ fontSize: 13, color: "#10b981" }} />
                      <Typography sx={{ color: "#64748b", fontWeight: 500, fontSize: "0.68rem" }}>{card.subText}</Typography>
                    </Stack>
                  )}
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* ── Mobile Action Bar ────────────────────────────────────────── */}
          {isMobile && (
            <Stack spacing={1.25} sx={{ mb: 2.5 }}>
              <Box
                component="form"
                onSubmit={handleSearchSubmit}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  bgcolor: "#fff",
                  border: "1px solid #D5DFEB",
                  borderRadius: "999px",
                  pl: 1.75,
                  pr: 0.5,
                  py: 0.4,
                }}
              >
                <Search sx={{ fontSize: 18, color: "#94A2B5", mr: 1 }} />
                <InputBase
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{
                    flex: 1,
                    fontSize: "0.85rem",
                    color: "#141C2B",
                    "& input::placeholder": { color: "#94A2B5", opacity: 1 },
                  }}
                />
                {searchQuery && (
                  <IconButton
                    size="small"
                    onClick={() => setSearchQuery("")}
                    sx={{ color: "#94A2B5", p: 0.4, mr: 0.4 }}
                  >
                    <Close sx={{ fontSize: 16 }} />
                  </IconButton>
                )}
                <Button
                  type="submit"
                  size="small"
                  variant="contained"
                  sx={{
                    bgcolor: "#DCE8FA",
                    color: PRIMARY,
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    borderRadius: "999px",
                    textTransform: "none",
                    px: 1.75,
                    py: 0.5,
                    minWidth: "auto",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#CDE0F7", boxShadow: "none" },
                  }}
                >
                  Search
                </Button>
              </Box>
              <Button fullWidth variant="contained" startIcon={<Add sx={{ fontSize: 16 }} />}
                onClick={() => navigate("/add-visit")}
                sx={{ bgcolor: PRIMARY, color: "#fff", fontWeight: 600, fontSize: "0.82rem", borderRadius: "999px", textTransform: "none", py: 1, boxShadow: "none", "&:hover": { bgcolor: "#3E68AD" } }}>
                Add Visit
              </Button>
            </Stack>
          )}

          {/* ── Section Header ───────────────────────────────────────────── */}
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
            <Typography fontWeight={700} fontSize={{ xs: "0.9rem", md: "1rem" }} color="#0f172a">
              Team Member Status
              {!loading && (
                <Typography component="span" sx={{ ml: 1, fontSize: "0.72rem", color: "#94a3b8", fontWeight: 400 }}>
                  ({filteredMembers.length}{searchQuery.trim() ? ` of ${teamMembers.length}` : ""} members)
                </Typography>
              )}
            </Typography>
          </Box>

          {/* ── Mobile: Card List ────────────────────────────────────────── */}
          {isMobile && (
            <>
              {loading ? (
                <Stack spacing={1.5}>
                  {[1, 2, 3].map((i) => (
                    <MemberCardSkeleton key={i} />
                  ))}
                </Stack>
              ) : filteredMembers.length === 0 ? (
                <Paper elevation={0} sx={{ p: 4, textAlign: "center", borderRadius: "1rem", border: "1px solid #e8edf5", bgcolor: "#fff", color: "#94a3b8" }}>
                  No team members match "{searchQuery}"
                </Paper>
              ) : (
                <Stack spacing={1.5}>
                  {filteredMembers.map((member) => (
                    <MemberCard
                      key={member.id}
                      member={member}
                      onViewDetails={() =>
                        navigate(`/member-history/${member.id}`, {
                          state: {
                            memberName: member.name,
                            memberRole: member.role,
                            memberPhone: member.phoneNumber,
                            memberEmail: member.email,
                            fromTeam: true,
                          },
                        })
                      }
                    />
                  ))}
                </Stack>
              )}
              <Box sx={{ pt: 2, pb: 3, textAlign: "center" }}>
                <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "0.72rem", display: "block", mb: 1.5 }}>
                  Showing {filteredMembers.length} team members
                </Typography>
              </Box>
            </>
          )}

          {/* ── Desktop: Table ───────────────────────────────────────────── */}
          {!isMobile && (
            <Paper elevation={0} sx={{ borderRadius: "1rem", border: "1px solid #e8edf5", bgcolor: "#fff", overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{
                      bgcolor: "#f8fafc",
                      "& .MuiTableCell-root": { borderBottom: "1px solid #e8edf5", py: 1.75, color: "#94a3b8", fontWeight: 700, fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.06em" },
                    }}>
                      <TableCell sx={{ pl: 3 }}>Team Member</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="center">Punch-In Location</TableCell>
                      <TableCell align="center">Punch-In Time</TableCell>
                      <TableCell align="center">Battery</TableCell>
                      <TableCell align="center">Visits Today</TableCell>
                      <TableCell align="right" sx={{ pr: 3 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      [1, 2, 3, 4, 5].map((i) => <TableRowSkeleton key={i} />)
                    ) : filteredMembers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 6, color: "#94a3b8" }}>
                          {searchQuery.trim()
                            ? `No team members match "${searchQuery}"`
                            : "No team members found"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMembers.map((member) => (
                        <TableRow key={member.id}
                          onMouseEnter={() => setHoveredRow(member.id)}
                          onMouseLeave={() => setHoveredRow(null)}
                          sx={{
                            borderBottom: "1px solid #f8fafc", transition: "background 0.12s",
                            "&:hover": { bgcolor: "#fafbff" },
                            "&:last-child td": { borderBottom: "none" },
                          }}>

                          {/* Member */}
                          <TableCell sx={{ pl: 3, py: 2.25 }}>
                            <Stack direction="row" spacing={1.75} alignItems="center">
                              <Badge overlap="circular" anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                                badgeContent={
                                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: STATUS_CONFIG[member.status]?.dotColor, border: "2px solid #fff" }} />
                                }>
                                <Avatar sx={{ width: 42, height: 42, border: "2px solid #f0f4fa", bgcolor: member.avatarColor, fontWeight: 700, fontSize: "0.9rem" }}>
                                  {member.initials}
                                </Avatar>
                              </Badge>
                              <Box>
                                <Typography variant="body2" fontWeight={700} sx={{ color: "#0f172a", fontSize: "0.85rem", lineHeight: 1.3 }}>
                                  {member.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "0.7rem", fontWeight: 500 }}>
                                  {member.role}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          {/* Status */}
                          <TableCell sx={{ py: 2.25 }}>
                            <StatusChip status={member.status} reason={member.trackingReason} />
                          </TableCell>

                          {/* Punch-in Location */}
                          <TableCell align="center" sx={{ py: 2.25 }}>
                            <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                              <LocationOn sx={{ fontSize: 15, color: member.status === "offline" ? "#cbd5e1" : PRIMARY }} />
                              <Typography variant="body2" sx={{ color: "#475569", fontSize: "0.78rem", maxWidth: 240 }} noWrap>
                                <MemberLocationAddress location={member.location} lat={member.punchInLat} lng={member.punchInLng} />
                              </Typography>
                            </Stack>
                          </TableCell>

                          {/* Punch-in Time */}
                          <TableCell align="center" sx={{ py: 2.25 }}>
                            {member.punchInTime ? (
                              <Stack spacing={0.25} alignItems="center">
                                <Stack direction="row" spacing={0.5} alignItems="center">
                                  <AccessTime sx={{ fontSize: 13, color: "#10b981" }} />
                                  <Typography variant="body2" sx={{ color: "#064e3b", fontSize: "0.78rem", fontWeight: 600 }}>
                                    In: {member.punchInTime}
                                  </Typography>
                                </Stack>
                                {member.punchOutTime && (
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <AccessTime sx={{ fontSize: 13, color: "#f59e0b" }} />
                                    <Typography variant="body2" sx={{ color: "#78350f", fontSize: "0.75rem", fontWeight: 500 }}>
                                      Out: {member.punchOutTime}
                                    </Typography>
                                  </Stack>
                                )}
                              </Stack>
                            ) : (
                              <Typography variant="body2" sx={{ color: "#cbd5e1", fontSize: "0.75rem" }}>
                                —
                              </Typography>
                            )}
                          </TableCell>

                          {/* Battery */}
                          <TableCell align="center" sx={{ py: 2.25 }}>
                            <BatteryChip
                              percentage={member.batteryPercentage}
                              isCharging={member.isCharging}
                            />
                          </TableCell>

                          {/* Visits Today */}
                          <TableCell align="center" sx={{ py: 2.25 }}>
                            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.25, py: 0.4, borderRadius: "0.375rem", bgcolor: alpha(PRIMARY, 0.06) }}>
                              <Storefront sx={{ fontSize: 13, color: PRIMARY }} />
                              <Typography fontSize="0.75rem" fontWeight={700} color={PRIMARY}>
                                {member.visits}
                              </Typography>
                            </Box>
                          </TableCell>

                          {/* Actions */}
                          <TableCell align="right" sx={{ pr: 3, py: 2.25 }}>
                            <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                              {member.status === "active" && (
                                <Tooltip title="Track Live Location">
                                  <IconButton size="small"
                                    onClick={() => navigate(`/member-history/${member.id}`, { state: { memberName: member.name, memberRole: member.role, memberPhone: member.phoneNumber, memberEmail: member.email, fromTeam: true } })}
                                    sx={{
                                      color: "#10b981", borderRadius: "0.5rem", width: 32, height: 32,
                                      border: `1px solid ${alpha("#10b981", 0.3)}`, bgcolor: alpha("#10b981", 0.05),
                                      "&:hover": { bgcolor: alpha("#10b981", 0.1) },
                                    }}>
                                    <MyLocation sx={{ fontSize: 17 }} />
                                  </IconButton>
                                </Tooltip>
                              )}
                              <Button size="small" variant="outlined"
                                onClick={() =>
                                  navigate(`/member-history/${member.id}`, {
                                    state: {
                                      memberName: member.name,
                                      memberRole: member.role,
                                      memberPhone: member.phoneNumber,
                                      memberEmail: member.email,
                                      fromTeam: true,
                                    },
                                  })
                                }
                                sx={{
                                  color: PRIMARY, borderColor: alpha(PRIMARY, 0.2), bgcolor: alpha(PRIMARY, 0.04),
                                  fontWeight: 700, fontSize: "0.72rem", borderRadius: "0.5rem",
                                  textTransform: "none", px: 1.75, py: 0.6, whiteSpace: "nowrap", transition: "all 0.15s",
                                  "&:hover": { bgcolor: PRIMARY, color: "#fff", borderColor: PRIMARY, boxShadow: `0 2px 8px ${alpha(PRIMARY, 0.3)}` },
                                }}>
                                View Details
                              </Button>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Pagination */}
              <Box sx={{ px: 3, py: 2, borderTop: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {loading ? (
                  <Skeleton variant="rectangular" width={140} height={13} sx={{ borderRadius: "6px" }} />
                ) : (
                  <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "0.72rem" }}>
                    Showing {filteredMembers.length} team members
                  </Typography>
                )}
                <Stack direction="row" spacing={0.5}>
                  {paginationLabels.map((label, i) => {
                    const isActive = label === String(page);
                    return (
                      <Button key={i} size="small"
                        onClick={() => { if (!["Previous", "Next"].includes(label)) setPage(Number(label)); }}
                        sx={{
                          minWidth: 0, px: 1.25, py: 0.4, fontSize: "0.72rem",
                          fontWeight: isActive ? 700 : 400, borderRadius: "0.375rem", border: "1px solid",
                          borderColor: isActive ? alpha(PRIMARY, 0.3) : "#e2e8f0", textTransform: "none",
                          color: isActive ? PRIMARY : "#475569", bgcolor: isActive ? alpha(PRIMARY, 0.07) : "#fff",
                          "&:hover": { bgcolor: "#f8fafc" }, boxShadow: "none",
                        }}>
                        {label}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>
            </Paper>
          )}
        </Box>
      </Box>
    );
  }
