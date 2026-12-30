// src/components/SalespersonActivityCharts.jsx
// Salesperson Monthly Activity & Target Achievement charts calculated from APK visits.
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  Avatar,
  Chip,
  Stack,
  IconButton,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
  Skeleton,
  TextField,
  Button,
  alpha,
} from "@mui/material";
import {
  Refresh,
  EmojiEvents,
  TrackChanges,
  TrendingUp,
  Edit as EditIcon,
  Check as CheckIcon,
  BarChart as BarChartIcon,
  ShowChart as ShowChartIcon,
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import { PALETTE, SHADOWS } from "../theme/designTokens";

const TARGET_STORAGE_KEY = "sunergy_monthly_visit_target";
const DEFAULT_MONTHLY_TARGET = 50;

const getCurrentMonthKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const getMonthBounds = (monthKey) => {
  const [y, m] = monthKey.split("-").map(Number);
  const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
  const end = new Date(y, m, 0, 23, 59, 59, 999);
  const daysInMonth = end.getDate();
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    daysInMonth,
    label: start.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
  };
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

const getAchievementBadgeStyle = (pct) => {
  if (pct >= 100) return { bg: PALETTE.successBg, fg: PALETTE.success, bar: PALETTE.success };
  if (pct >= 60) return { bg: PALETTE.infoBg, fg: PALETTE.info, bar: PALETTE.primary };
  if (pct >= 30) return { bg: PALETTE.warningBg, fg: PALETTE.warning, bar: PALETTE.warning };
  return { bg: PALETTE.errorBg, fg: PALETTE.error, bar: PALETTE.error };
};

const getRankStyle = (idx) => {
  if (idx === 0) return { bg: "#FEF3C7", fg: "#B45309", border: "#FDE68A" };
  if (idx === 1) return { bg: "#E2E8F0", fg: "#475569", border: "#CBD5E1" };
  if (idx === 2) return { bg: "#FDE8DE", fg: "#B45C3E", border: "#F7CDBE" };
  return { bg: PALETTE.surfaceMuted, fg: PALETTE.textMuted, border: PALETTE.border };
};

const SalespersonActivityCharts = () => {
  const { user, fetchAPI } = useAuth();
  const isManager = ["Head_office", "ZSM", "ASM"].includes(user?.role);

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [monthlyTarget, setMonthlyTarget] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(TARGET_STORAGE_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : DEFAULT_MONTHLY_TARGET;
    } catch {
      return DEFAULT_MONTHLY_TARGET;
    }
  });
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState(String(monthlyTarget));
  const [rightTab, setRightTab] = useState("achievement");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visits, setVisits] = useState([]);
  const [teamUsers, setTeamUsers] = useState([]);
  const [hoveredDay, setHoveredDay] = useState(null);

  const monthBounds = useMemo(() => getMonthBounds(selectedMonth), [selectedMonth]);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        // Fetch paginated APK visits for the selected month (backend limit max = 100)
        const allVisits = [];
        let page = 1;
        let totalPages = 1;
        const maxPages = 10; // Safety cap (up to 1,000 visits/month)

        while (page <= totalPages && page <= maxPages) {
          const qs = new URLSearchParams({
            startDate: monthBounds.startIso,
            endDate: monthBounds.endIso,
            page: String(page),
            limit: "100",
          }).toString();

          const res = await fetchAPI(`/visit?${qs}`, {
            method: "GET",
            forceRefresh,
          });
          const data = res?.result || res?.data || {};
          const list = Array.isArray(data?.visits) ? data.visits : [];
          allVisits.push(...list);

          totalPages = Number(data?.pagination?.totalPages || 1);
          page += 1;
        }

        setVisits(allVisits);

        // Fetch team roster for managers so members with 0 visits still appear
        if (isManager) {
          try {
            const usersRes = await fetchAPI("/user/getManagerUnderUserList?limit=200", {
              method: "GET",
              forceRefresh,
            });
            const rawUsers =
              usersRes?.result?.users || usersRes?.data?.users || [];
            setTeamUsers(Array.isArray(rawUsers) ? rawUsers : []);
          } catch {
            setTeamUsers([]);
          }
        } else if (user) {
          setTeamUsers([user]);
        }
      } catch (err) {
        console.error("Salesperson activity fetch failed:", err?.message || err);
        setVisits([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchAPI, monthBounds.startIso, monthBounds.endIso, isManager, user]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleSaveTarget = () => {
    const num = Math.max(1, Math.min(10000, Math.round(Number(targetDraft) || DEFAULT_MONTHLY_TARGET)));
    setMonthlyTarget(num);
    setTargetDraft(String(num));
    setEditingTarget(false);
    try {
      localStorage.setItem(TARGET_STORAGE_KEY, String(num));
    } catch {
      // Ignore storage errors
    }
  };

  // Aggregate visits by salesperson + daily counts
  const { leaderboard, dailySeries, totalVisits, teamTarget, teamAchievementPct, topPerformer } =
    useMemo(() => {
      const map = new Map();

      // Seed active team users so 0-visit members are included
      teamUsers.forEach((u) => {
        const id = String(u?._id || u?.id || "");
        if (!id) return;
        const name = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email || "Unknown";
        map.set(id, {
          id,
          name,
          role: u.role || "TEAM",
          visits: 0,
          completed: 0,
        });
      });

      const dayBuckets = Array.from({ length: monthBounds.daysInMonth }, (_, i) => ({
        day: i + 1,
        count: 0,
      }));

      visits.forEach((v) => {
        const uObj = v?.user && typeof v.user === "object" ? v.user : null;
        const uid = String(uObj?._id || uObj?.id || v?.user || "unknown");
        if (!map.has(uid)) {
          const name = uObj
            ? `${uObj.firstName || ""} ${uObj.lastName || ""}`.trim() || uObj.email || "Unknown"
            : "Unknown";
          map.set(uid, {
            id: uid,
            name,
            role: uObj?.role || "TEAM",
            visits: 0,
            completed: 0,
          });
        }
        const entry = map.get(uid);
        entry.visits += 1;
        if (String(v?.status || "").toLowerCase() === "completed") {
          entry.completed += 1;
        }

        const dateRef = v?.visitDate || v?.createdAt;
        if (dateRef) {
          const d = new Date(dateRef);
          if (!Number.isNaN(d.getTime())) {
            const idx = d.getDate() - 1;
            if (idx >= 0 && idx < dayBuckets.length) {
              dayBuckets[idx].count += 1;
            }
          }
        }
      });

      const ranked = Array.from(map.values())
        .map((item) => {
          const achievementPct = monthlyTarget > 0 ? Math.round((item.visits / monthlyTarget) * 100) : 0;
          return {
            ...item,
            target: monthlyTarget,
            achievementPct,
            remaining: Math.max(0, monthlyTarget - item.visits),
          };
        })
        .sort((a, b) => {
          if (b.visits !== a.visits) return b.visits - a.visits;
          return a.name.localeCompare(b.name);
        });

      const sumVisits = visits.length;
      const memberCount = Math.max(1, ranked.length);
      const totalTarget = memberCount * monthlyTarget;
      const avgPct = totalTarget > 0 ? Math.round((sumVisits / totalTarget) * 100) : 0;

      return {
        leaderboard: ranked,
        dailySeries: dayBuckets,
        totalVisits: sumVisits,
        teamTarget: totalTarget,
        teamAchievementPct: avgPct,
        topPerformer: ranked[0] && ranked[0].visits > 0 ? ranked[0] : null,
      };
    }, [teamUsers, visits, monthlyTarget, monthBounds.daysInMonth]);

  const topChartRows = useMemo(() => leaderboard.slice(0, 8), [leaderboard]);
  const maxBarValue = useMemo(
    () => Math.max(monthlyTarget, ...topChartRows.map((r) => r.visits), 1),
    [monthlyTarget, topChartRows]
  );

  // Build SVG polyline path for daily trend
  const trendGeometry = useMemo(() => {
    const W = 440;
    const H = 190;
    const padL = 32;
    const padR = 14;
    const padT = 16;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(...dailySeries.map((d) => d.count), 4);
    const stepX = dailySeries.length > 1 ? plotW / (dailySeries.length - 1) : plotW;

    const pts = dailySeries.map((d, i) => ({
      ...d,
      x: padL + i * stepX,
      y: padT + plotH - (d.count / maxVal) * plotH,
    }));

    const linePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath = pts.length
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

    return { W, H, padL, padR, padT, padB, plotH, maxVal, pts, linePath, areaPath };
  }, [dailySeries]);

  const teamBadgeStyle = getAchievementBadgeStyle(teamAchievementPct);

  return (
    <Card
      sx={{
        borderRadius: "18px",
        border: `1px solid ${PALETTE.border}`,
        boxShadow: SHADOWS.card,
        bgcolor: PALETTE.surface,
        mt: 3,
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5, md: 3 }, "&:last-child": { pb: { xs: 2, sm: 2.5, md: 3 } } }}>
        {/* Header & Controls */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", md: "center" },
            gap: 2,
            mb: 2.5,
          }}
        >
          <Box>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700, color: PALETTE.textPrimary, fontSize: "1.08rem", letterSpacing: "-0.01em" }}
            >
              Salesperson Activity &amp; Monthly Targets
            </Typography>
            <Typography variant="caption" sx={{ color: PALETTE.textMuted, fontSize: "0.8rem" }}>
              Achievement = (APK Visits Created ÷ Monthly Target) × 100 · Ranked by most visits created
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            {/* Month picker */}
            <TextField
              type="month"
              size="small"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              sx={{
                width: 158,
                "& .MuiOutlinedInput-root": {
                  borderRadius: "999px",
                  bgcolor: PALETTE.surfaceSubtle,
                  fontSize: "0.82rem",
                  height: 36,
                  "& fieldset": { borderColor: PALETTE.borderStrong },
                },
              }}
            />

            {/* Editable Monthly Target */}
            {editingTarget ? (
              <Stack direction="row" spacing={0.5} alignItems="center">
                <TextField
                  type="number"
                  size="small"
                  value={targetDraft}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTarget()}
                  inputProps={{ min: 1, max: 10000 }}
                  sx={{
                    width: 82,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: "999px",
                      height: 36,
                      fontSize: "0.82rem",
                    },
                  }}
                />
                <IconButton
                  size="small"
                  onClick={handleSaveTarget}
                  sx={{
                    bgcolor: PALETTE.successBg,
                    color: PALETTE.success,
                    width: 34,
                    height: 34,
                    "&:hover": { bgcolor: "#C7EAD5" },
                  }}
                >
                  <CheckIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Stack>
            ) : (
              <Tooltip title="Click to change monthly visit target per salesperson" arrow>
                <Button
                  size="small"
                  onClick={() => {
                    setTargetDraft(String(monthlyTarget));
                    setEditingTarget(true);
                  }}
                  startIcon={<TrackChanges sx={{ fontSize: 16 }} />}
                  endIcon={<EditIcon sx={{ fontSize: 14, opacity: 0.7 }} />}
                  sx={{
                    height: 36,
                    borderRadius: "999px",
                    px: 1.75,
                    bgcolor: PALETTE.primaryTint,
                    color: PALETTE.primaryDark,
                    border: `1px solid ${PALETTE.primaryBorder}`,
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    "&:hover": { bgcolor: PALETTE.primarySoft },
                  }}
                >
                  Target: {monthlyTarget}/mo
                </Button>
              </Tooltip>
            )}

            <Tooltip title="Refresh chart data" arrow>
              <IconButton
                size="small"
                onClick={() => loadData(true)}
                disabled={refreshing || loading}
                sx={{
                  bgcolor: PALETTE.primarySoft,
                  color: PALETTE.primary,
                  width: 36,
                  height: 36,
                  "&:hover": { bgcolor: "#CDE0F7" },
                  "& svg": {
                    animation: refreshing ? "spin 0.8s linear infinite" : "none",
                    "@keyframes spin": {
                      from: { transform: "rotate(0deg)" },
                      to: { transform: "rotate(360deg)" },
                    },
                  },
                }}
              >
                <Refresh sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>

        {/* Loading Skeleton */}
        {loading ? (
          <Box>
            <Grid container spacing={2} sx={{ mb: 2.5 }}>
              {[1, 2, 3, 4].map((i) => (
                <Grid item xs={6} md={3} key={i}>
                  <Skeleton variant="rounded" animation="wave" height={74} sx={{ borderRadius: "14px" }} />
                </Grid>
              ))}
            </Grid>
            <Grid container spacing={2.5}>
              <Grid item xs={12} lg={7}>
                <Skeleton variant="rounded" animation="wave" height={280} sx={{ borderRadius: "16px" }} />
              </Grid>
              <Grid item xs={12} lg={5}>
                <Skeleton variant="rounded" animation="wave" height={280} sx={{ borderRadius: "16px" }} />
              </Grid>
            </Grid>
          </Box>
        ) : (
          <>
            {/* Summary Strip */}
            <Grid container spacing={2} sx={{ mb: 2.5 }}>
              <Grid item xs={6} md={3}>
                <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: PALETTE.surfaceSubtle, border: `1px solid ${PALETTE.borderLight}` }}>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 600, color: PALETTE.textMuted, mb: 0.35 }}>
                    Total Visits ({monthBounds.label.split(" ")[0]})
                  </Typography>
                  <Typography sx={{ fontSize: "1.4rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.15 }}>
                    {totalVisits.toLocaleString("en-IN")}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} md={3}>
                <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: PALETTE.surfaceSubtle, border: `1px solid ${PALETTE.borderLight}` }}>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 600, color: PALETTE.textMuted, mb: 0.35 }}>
                    Team Monthly Target
                  </Typography>
                  <Typography sx={{ fontSize: "1.4rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.15 }}>
                    {teamTarget.toLocaleString("en-IN")}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} md={3}>
                <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: PALETTE.surfaceSubtle, border: `1px solid ${PALETTE.borderLight}` }}>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 600, color: PALETTE.textMuted, mb: 0.35 }}>
                    Overall Achievement
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontSize: "1.4rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.15 }}>
                      {teamAchievementPct}%
                    </Typography>
                    <Chip
                      size="small"
                      label={teamAchievementPct >= 100 ? "Target Met" : "In Progress"}
                      sx={{
                        height: 20,
                        fontSize: "0.66rem",
                        fontWeight: 700,
                        bgcolor: teamBadgeStyle.bg,
                        color: teamBadgeStyle.fg,
                      }}
                    />
                  </Stack>
                </Box>
              </Grid>

              <Grid item xs={6} md={3}>
                <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: "#FFFBF0", border: "1px solid #FDE68A" }}>
                  <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mb: 0.35 }}>
                    <EmojiEvents sx={{ fontSize: 15, color: "#D97706" }} />
                    <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: "#B45309" }}>
                      Top Performer
                    </Typography>
                  </Stack>
                  <Typography noWrap sx={{ fontSize: "0.95rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.25 }}>
                    {topPerformer ? topPerformer.name : "No visits yet"}
                  </Typography>
                  {topPerformer && (
                    <Typography sx={{ fontSize: "0.7rem", color: "#92400E", fontWeight: 600 }}>
                      {topPerformer.visits} visits · {topPerformer.achievementPct}% achieved
                    </Typography>
                  )}
                </Box>
              </Grid>
            </Grid>

            {/* Charts Grid */}
            <Grid container spacing={2.5}>
              {/* Left Chart: Visits vs Target Bar Chart */}
              <Grid item xs={12} lg={7}>
                <Box
                  sx={{
                    p: 2.25,
                    borderRadius: "16px",
                    border: `1px solid ${PALETTE.borderLight}`,
                    bgcolor: PALETTE.surfaceSubtle,
                    height: "100%",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <BarChartIcon sx={{ fontSize: 18, color: PALETTE.primary }} />
                      <Typography sx={{ fontWeight: 700, fontSize: "0.92rem", color: PALETTE.textPrimary }}>
                        Visits Created vs Monthly Target
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Box sx={{ width: 9, height: 9, borderRadius: "3px", bgcolor: PALETTE.primary }} />
                        <Typography sx={{ fontSize: "0.7rem", color: PALETTE.textMuted }}>Visits</Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Box sx={{ width: 9, height: 9, borderRadius: "3px", bgcolor: PALETTE.success }} />
                        <Typography sx={{ fontSize: "0.7rem", color: PALETTE.textMuted }}>Target Met</Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Box sx={{ width: 12, height: 0, borderTop: `2px dashed ${PALETTE.warning}` }} />
                        <Typography sx={{ fontSize: "0.7rem", color: PALETTE.textMuted }}>Target ({monthlyTarget})</Typography>
                      </Stack>
                    </Stack>
                  </Stack>

                  {topChartRows.length === 0 ? (
                    <Box sx={{ py: 7, textAlign: "center", color: PALETTE.textMuted }}>
                      <Typography variant="body2">No salesperson activity found for {monthBounds.label}.</Typography>
                    </Box>
                  ) : (
                    <Box sx={{ position: "relative" }}>
                      <Stack spacing={1.4}>
                        {topChartRows.map((person) => {
                          const barPct = Math.min(100, (person.visits / maxBarValue) * 100);
                          const targetLinePct = Math.min(100, (monthlyTarget / maxBarValue) * 100);
                          const met = person.visits >= monthlyTarget;
                          const badge = getAchievementBadgeStyle(person.achievementPct);

                          return (
                            <Tooltip
                              key={person.id}
                              arrow
                              placement="top"
                              title={`${person.name} • ${person.visits} / ${monthlyTarget} visits (${person.achievementPct}%)${
                                person.remaining > 0 ? ` • ${person.remaining} to target` : " • Target achieved!"
                              }`}
                            >
                              <Box>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.45 }}>
                                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                                    <Typography
                                      noWrap
                                      sx={{ fontSize: "0.82rem", fontWeight: 600, color: PALETTE.textPrimary, maxWidth: 180 }}
                                    >
                                      {person.name}
                                    </Typography>
                                    <Typography sx={{ fontSize: "0.68rem", color: PALETTE.textSubtle }}>
                                      {person.role}
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Typography sx={{ fontSize: "0.78rem", fontWeight: 700, color: PALETTE.textPrimary }}>
                                      {person.visits}
                                      <Typography component="span" sx={{ color: PALETTE.textSubtle, fontWeight: 500, fontSize: "0.72rem" }}>
                                        {" "}/ {monthlyTarget}
                                      </Typography>
                                    </Typography>
                                    <Box
                                      sx={{
                                        px: 0.85,
                                        py: 0.15,
                                        borderRadius: "999px",
                                        bgcolor: badge.bg,
                                        color: badge.fg,
                                        fontSize: "0.66rem",
                                        fontWeight: 700,
                                        minWidth: 44,
                                        textAlign: "center",
                                      }}
                                    >
                                      {person.achievementPct}%
                                    </Box>
                                  </Stack>
                                </Stack>

                                <Box
                                  sx={{
                                    position: "relative",
                                    height: 12,
                                    borderRadius: "999px",
                                    bgcolor: "#E5ECF5",
                                    overflow: "visible",
                                  }}
                                >
                                  <Box
                                    sx={{
                                      height: "100%",
                                      width: `${barPct}%`,
                                      minWidth: person.visits > 0 ? 8 : 0,
                                      borderRadius: "999px",
                                      bgcolor: met ? PALETTE.success : PALETTE.primary,
                                      transition: "width 0.4s ease",
                                    }}
                                  />
                                  {/* Dashed monthly target marker */}
                                  <Box
                                    sx={{
                                      position: "absolute",
                                      top: -3,
                                      bottom: -3,
                                      left: `${targetLinePct}%`,
                                      borderLeft: `2px dashed ${PALETTE.warning}`,
                                      pointerEvents: "none",
                                    }}
                                  />
                                </Box>
                              </Box>
                            </Tooltip>
                          );
                        })}
                      </Stack>
                    </Box>
                  )}
                </Box>
              </Grid>

              {/* Right Panel: Achievement Leaderboard / Daily Visit Trend */}
              <Grid item xs={12} lg={5}>
                <Box
                  sx={{
                    p: 2.25,
                    borderRadius: "16px",
                    border: `1px solid ${PALETTE.borderLight}`,
                    bgcolor: PALETTE.surfaceSubtle,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2, gap: 1 }}>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      {rightTab === "achievement" ? (
                        <TrendingUp sx={{ fontSize: 18, color: PALETTE.primary }} />
                      ) : (
                        <ShowChartIcon sx={{ fontSize: 18, color: PALETTE.primary }} />
                      )}
                      <Typography sx={{ fontWeight: 700, fontSize: "0.92rem", color: PALETTE.textPrimary }}>
                        {rightTab === "achievement" ? "Achievement Ranking" : "Daily APK Visits"}
                      </Typography>
                    </Stack>

                    <ToggleButtonGroup
                      size="small"
                      exclusive
                      value={rightTab}
                      onChange={(_, val) => val && setRightTab(val)}
                      sx={{
                        bgcolor: "#E9EFF7",
                        borderRadius: "999px",
                        p: "2px",
                        "& .MuiToggleButtonGroup-grouped": {
                          border: "none !important",
                          borderRadius: "999px !important",
                          px: 1.25,
                          py: 0.3,
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          color: PALETTE.textSecondary,
                          "&.Mui-selected": {
                            bgcolor: PALETTE.surface,
                            color: PALETTE.textPrimary,
                            boxShadow: "0 1px 4px rgba(30,58,95,0.08)",
                          },
                        },
                      }}
                    >
                      <ToggleButton value="achievement">Ranking</ToggleButton>
                      <ToggleButton value="trend">Daily Trend</ToggleButton>
                    </ToggleButtonGroup>
                  </Stack>

                  {rightTab === "achievement" ? (
                    leaderboard.length === 0 ? (
                      <Box sx={{ py: 7, textAlign: "center", color: PALETTE.textMuted }}>
                        <Typography variant="body2">No team members to display.</Typography>
                      </Box>
                    ) : (
                      <Stack spacing={1.1} sx={{ maxHeight: 310, overflowY: "auto", pr: 0.5 }}>
                        {leaderboard.slice(0, 10).map((person, idx) => {
                          const rank = getRankStyle(idx);
                          const badge = getAchievementBadgeStyle(person.achievementPct);
                          return (
                            <Box
                              key={person.id}
                              sx={{
                                px: 1.5,
                                py: 1.1,
                                borderRadius: "12px",
                                bgcolor: PALETTE.surface,
                                border: `1px solid ${PALETTE.border}`,
                                display: "flex",
                                alignItems: "center",
                                gap: 1.25,
                              }}
                            >
                              <Box
                                sx={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: "50%",
                                  bgcolor: rank.bg,
                                  color: rank.fg,
                                  border: `1px solid ${rank.border}`,
                                  fontSize: "0.7rem",
                                  fontWeight: 800,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {idx + 1}
                              </Box>
                              <Avatar
                                sx={{
                                  width: 32,
                                  height: 32,
                                  bgcolor: PALETTE.primarySoft,
                                  color: PALETTE.primaryDark,
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                }}
                              >
                                {getInitials(person.name)}
                              </Avatar>
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography noWrap sx={{ fontSize: "0.84rem", fontWeight: 600, color: PALETTE.textPrimary }}>
                                  {person.name}
                                </Typography>
                                <Typography sx={{ fontSize: "0.7rem", color: PALETTE.textMuted }}>
                                  {person.visits} visits · {person.completed} completed
                                </Typography>
                              </Box>
                              <Chip
                                size="small"
                                label={`${person.achievementPct}%`}
                                sx={{
                                  height: 22,
                                  fontSize: "0.7rem",
                                  fontWeight: 700,
                                  bgcolor: badge.bg,
                                  color: badge.fg,
                                }}
                              />
                            </Box>
                          );
                        })}
                      </Stack>
                    )
                  ) : (
                    /* SVG Daily Trend Area Chart */
                    <Box sx={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                      <Box sx={{ width: "100%", position: "relative" }}>
                        <svg
                          viewBox={`0 0 ${trendGeometry.W} ${trendGeometry.H}`}
                          style={{ width: "100%", height: "auto", display: "block" }}
                        >
                          <defs>
                            <linearGradient id="visitTrendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={PALETTE.primary} stopOpacity="0.28" />
                              <stop offset="100%" stopColor={PALETTE.primary} stopOpacity="0.02" />
                            </linearGradient>
                          </defs>

                          {/* Horizontal grid lines */}
                          {[0, 0.5, 1].map((ratio) => {
                            const y = trendGeometry.padT + trendGeometry.plotH * (1 - ratio);
                            const label = Math.round(trendGeometry.maxVal * ratio);
                            return (
                              <g key={ratio}>
                                <line
                                  x1={trendGeometry.padL}
                                  x2={trendGeometry.W - trendGeometry.padR}
                                  y1={y}
                                  y2={y}
                                  stroke="#E2E8F0"
                                  strokeDasharray="3 3"
                                />
                                <text
                                  x={trendGeometry.padL - 6}
                                  y={y + 3}
                                  textAnchor="end"
                                  fill="#94A2B5"
                                  fontSize="9"
                                  fontFamily="Inter, sans-serif"
                                >
                                  {label}
                                </text>
                              </g>
                            );
                          })}

                          {/* Area & Line */}
                          {trendGeometry.areaPath && (
                            <path d={trendGeometry.areaPath} fill="url(#visitTrendFill)" />
                          )}
                          {trendGeometry.linePath && (
                            <path
                              d={trendGeometry.linePath}
                              fill="none"
                              stroke={PALETTE.primary}
                              strokeWidth="2.5"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                            />
                          )}

                          {/* Data points & X-axis labels */}
                          {trendGeometry.pts.map((pt) => {
                            const isHovered = hoveredDay?.day === pt.day;
                            const showLabel =
                              pt.day === 1 || pt.day === 10 || pt.day === 20 || pt.day === dailySeries.length;
                            return (
                              <g
                                key={pt.day}
                                onMouseEnter={() => setHoveredDay(pt)}
                                onMouseLeave={() => setHoveredDay(null)}
                                style={{ cursor: "pointer" }}
                              >
                                <circle cx={pt.x} cy={pt.y} r="7" fill="transparent" />
                                {(pt.count > 0 || isHovered) && (
                                  <circle
                                    cx={pt.x}
                                    cy={pt.y}
                                    r={isHovered ? 4.5 : 3}
                                    fill={isHovered ? PALETTE.primaryDark : "#fff"}
                                    stroke={PALETTE.primary}
                                    strokeWidth="2"
                                  />
                                )}
                                {showLabel && (
                                  <text
                                    x={pt.x}
                                    y={trendGeometry.H - 8}
                                    textAnchor="middle"
                                    fill="#6C7A8E"
                                    fontSize="9"
                                    fontFamily="Inter, sans-serif"
                                  >
                                    {pt.day}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </svg>
                      </Box>

                      <Box
                        sx={{
                          mt: 1,
                          px: 1.5,
                          py: 0.9,
                          borderRadius: "10px",
                          bgcolor: PALETTE.surface,
                          border: `1px solid ${PALETTE.border}`,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography sx={{ fontSize: "0.76rem", color: PALETTE.textMuted }}>
                          {hoveredDay
                            ? `Day ${hoveredDay.day} of ${monthBounds.label}`
                            : "Hover chart points to inspect daily visits"}
                        </Typography>
                        <Chip
                          size="small"
                          label={
                            hoveredDay
                              ? `${hoveredDay.count} visits`
                              : `Avg ${(totalVisits / monthBounds.daysInMonth).toFixed(1)}/day`
                          }
                          sx={{
                            height: 20,
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            bgcolor: alpha(PALETTE.primary, 0.12),
                            color: PALETTE.primaryDark,
                          }}
                        />
                      </Box>
                    </Box>
                  )}
                </Box>
              </Grid>
            </Grid>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default SalespersonActivityCharts;
