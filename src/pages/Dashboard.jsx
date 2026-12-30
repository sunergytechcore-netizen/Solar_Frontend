// pages/Dashboard.jsx
import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Stack,
  Paper,
  Chip,
  useTheme,
  useMediaQuery,
  ToggleButton,
  ToggleButtonGroup,
  IconButton,
  alpha,
  Skeleton,
  Alert,
  AlertTitle,
  LinearProgress,
  Tooltip,
  SwipeableDrawer,
  BottomNavigation,
  BottomNavigationAction,
  Badge,
} from "@mui/material";
import {
  Visibility,
  PersonAdd,
  AccountBalance,
  Description,
  Payments,
  CheckCircle,
  TrendingUp,
  Mail,
  Phone,
  ArrowUpward,
  ArrowDownward,
  Today,
  CalendarMonth,
  Event,
  Refresh,
  NavigateNext,
  TrendingFlat,
  AccessTime,
  TaskAlt,
  Cancel,
  AssignmentTurnedIn,
  Info,
  Schedule,
  Group,
  Assessment,
  BarChart,
  FilterList,
  Star,
  Home,
  Menu as MenuIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useDashboard } from "../contexts/DashboardContext";
import { useAuth } from "../contexts/AuthContext";
import { PALETTE, SHADOWS } from "../theme/designTokens";
import SalespersonActivityCharts from "../components/SalespersonActivityCharts";

const getInitials = (name) => {
  if (!name || typeof name !== "string") return "??";
  return name
    .split(" ")
    .map((n) => n?.[0] || "")
    .join("")
    .toUpperCase()
    .substring(0, 2);
};

// Period options with icons
const PERIOD_OPTIONS = [
  { value: "today", label: "Today", icon: <Today sx={{ fontSize: 16 }} /> },
  { value: "weekly", label: "Weekly", icon: <CalendarMonth sx={{ fontSize: 16 }} /> },
  { value: "monthly", label: "Monthly", icon: <Event sx={{ fontSize: 16 }} /> },
  { value: "yearly", label: "Yearly", icon: <AccessTime sx={{ fontSize: 16 }} /> },
];

// Quick action items for mobile
const QUICK_ACTIONS = [
  { label: "New Visit", icon: <Visibility />, path: "/create-visit" },
  { label: "Registration", icon: <PersonAdd />, path: "/registration" },
  { label: "Bank Loan", icon: <AccountBalance />, path: "/bank-loan-apply" },
  { label: "Document", icon: <Description />, path: "/document-submission" },
];

// Pastel badge style lookup for statuses
const getStatusChipStyle = (status) => {
  const s = (status || "").toLowerCase();
  if (s.includes("complet") || s.includes("register") || s.includes("approv") || s.includes("active")) {
    return { bgcolor: PALETTE.successBg, color: PALETTE.success };
  }
  if (s.includes("miss") || s.includes("reject") || s.includes("cancel") || s.includes("fail")) {
    return { bgcolor: PALETTE.errorBg, color: PALETTE.error };
  }
  if (s.includes("pend") || s.includes("hold") || s.includes("follow")) {
    return { bgcolor: PALETTE.warningBg, color: PALETTE.warning };
  }
  return { bgcolor: PALETTE.infoBg, color: PALETTE.info };
};

// Trend pill style lookup
const getTrendPillStyle = (trend) => {
  if (trend === "up") {
    return {
      bgcolor: PALETTE.successBg,
      color: PALETTE.success,
      icon: <ArrowUpward sx={{ fontSize: 12 }} />,
    };
  }
  if (trend === "down") {
    return {
      bgcolor: PALETTE.errorBg,
      color: PALETTE.error,
      icon: <ArrowDownward sx={{ fontSize: 12 }} />,
    };
  }
  return {
    bgcolor: PALETTE.warningBg,
    color: PALETTE.warning,
    icon: <TrendingFlat sx={{ fontSize: 12 }} />,
  };
};

// Empty State Component matching reference screenshot inner card
const EmptyStatePanel = ({ title, message, icon, iconBg, iconColor, action, minHeight = 200 }) => (
  <Box
    sx={{
      borderRadius: "14px",
      bgcolor: PALETTE.surfaceSubtle,
      border: `1px solid ${PALETTE.borderLight}`,
      flex: 1,
      minHeight,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      px: 2.5,
      py: 3.5,
    }}
  >
    <Box
      sx={{
        width: 64,
        height: 64,
        borderRadius: "50%",
        bgcolor: iconBg || PALETTE.primaryTint,
        color: iconColor || PALETTE.primaryLight,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        mb: 2,
        "& svg": { fontSize: 30 },
      }}
    >
      {icon}
    </Box>
    <Typography
      variant="subtitle2"
      sx={{
        color: PALETTE.textPrimary,
        fontWeight: 600,
        fontSize: "0.95rem",
        mb: 0.5,
      }}
    >
      {title}
    </Typography>
    <Typography
      variant="body2"
      sx={{
        color: PALETTE.textMuted,
        maxWidth: 240,
        fontSize: "0.82rem",
        mb: action ? 2 : 0,
      }}
    >
      {message}
    </Typography>
    {action}
  </Box>
);

// Stat Card Component matching reference screenshot
const StatCard = ({ stat, onClick }) => {
  const trendStyle = getTrendPillStyle(stat.trend);

  return (
    <Card
      onClick={onClick}
      sx={{
        borderRadius: "18px",
        boxShadow: SHADOWS.card,
        height: "100%",
        width: "100%",
        transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
        cursor: "pointer",
        bgcolor: PALETTE.surface,
        border: `1px solid ${PALETTE.border}`,
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: SHADOWS.cardHover,
          borderColor: PALETTE.primaryBorder,
        },
        "&:active": {
          transform: "scale(0.99)",
        },
      }}
    >
      <CardContent
        sx={{
          p: { xs: 2, sm: 2.25, md: 2.5 },
          "&:last-child": { pb: { xs: 2, sm: 2.25, md: 2.5 } },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: "100%",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 1.5,
            mb: 2.25,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: "1.45rem", sm: "1.7rem", md: "1.95rem" },
                fontWeight: 700,
                color: PALETTE.textPrimary,
                lineHeight: 1.15,
                letterSpacing: "-0.025em",
                mb: 0.5,
              }}
            >
              {stat.value}
            </Typography>
            <Typography
              sx={{
                fontSize: { xs: "0.78rem", sm: "0.86rem", md: "0.9rem" },
                fontWeight: 500,
                color: PALETTE.textSecondary,
                lineHeight: 1.25,
              }}
            >
              {stat.title}
            </Typography>
          </Box>

          <Box
            sx={{
              width: { xs: 40, sm: 46, md: 48 },
              height: { xs: 40, sm: 46, md: 48 },
              borderRadius: "50%",
              bgcolor: stat.iconBg || PALETTE.infoBg,
              color: stat.iconColor || PALETTE.info,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              "& svg": { fontSize: { xs: 20, sm: 22 } },
            }}
          >
            {stat.icon}
          </Box>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.4,
              px: 1.1,
              py: 0.3,
              borderRadius: "999px",
              bgcolor: trendStyle.bgcolor,
              color: trendStyle.color,
              fontSize: "0.74rem",
              fontWeight: 600,
              lineHeight: 1.3,
            }}
          >
            {trendStyle.icon}
            <span>{stat.change}</span>
          </Box>
          <Typography
            sx={{
              fontSize: "0.76rem",
              fontWeight: 500,
              color: PALETTE.textSubtle,
              whiteSpace: "nowrap",
            }}
          >
            {stat.subtitle}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

// Mobile Stat Card
const MobileStatCard = ({ stat, onClick }) => {
  const trendStyle = getTrendPillStyle(stat.trend);
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        p: 1.75,
        borderRadius: "16px",
        bgcolor: PALETTE.surface,
        border: `1px solid ${PALETTE.border}`,
        boxShadow: SHADOWS.card,
        cursor: "pointer",
        minWidth: 168,
        flexShrink: 0,
        "&:active": {
          bgcolor: PALETTE.surfaceSubtle,
        },
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.25 }}>
        <Box>
          <Typography sx={{ fontSize: "1.25rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.15 }}>
            {stat.value}
          </Typography>
          <Typography sx={{ fontSize: "0.74rem", fontWeight: 500, color: PALETTE.textSecondary, mt: 0.25 }}>
            {stat.title}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            bgcolor: stat.iconBg || PALETTE.infoBg,
            color: stat.iconColor || PALETTE.info,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            "& svg": { fontSize: 17 },
          }}
        >
          {stat.icon}
        </Box>
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.25,
            px: 0.85,
            py: 0.2,
            borderRadius: "999px",
            bgcolor: trendStyle.bgcolor,
            color: trendStyle.color,
            fontSize: "0.66rem",
            fontWeight: 600,
          }}
        >
          {trendStyle.icon}
          <span>{stat.change}</span>
        </Box>
        <Typography sx={{ fontSize: "0.66rem", color: PALETTE.textSubtle }}>
          {stat.subtitle}
        </Typography>
      </Box>
    </Paper>
  );
};

// Activity Card Component
const ActivityCard = ({ activity }) => {
  const chipStyle = getStatusChipStyle(activity.status);
  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        borderRadius: "12px",
        border: `1px solid ${PALETTE.borderLight}`,
        bgcolor: PALETTE.surfaceSubtle,
        transition: "all 0.18s ease",
        "&:hover": {
          borderColor: PALETTE.primaryBorder,
          bgcolor: PALETTE.surface,
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Avatar
          sx={{
            bgcolor: PALETTE.primarySoft,
            color: PALETTE.primaryDark,
            width: 38,
            height: 38,
            fontSize: "0.82rem",
            fontWeight: 700,
          }}
        >
          {getInitials(activity.leadName)}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 0.25 }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 600,
                color: PALETTE.textPrimary,
                fontSize: "0.88rem",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {activity.leadName}
            </Typography>
            <Chip
              label={activity.status}
              size="small"
              sx={{
                height: 22,
                fontSize: "0.68rem",
                fontWeight: 600,
                bgcolor: chipStyle.bgcolor,
                color: chipStyle.color,
              }}
            />
          </Box>
          <Typography
            variant="caption"
            sx={{
              display: "block",
              color: PALETTE.textSecondary,
              mb: 0.25,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {activity.description || "Activity updated"}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <AccessTime sx={{ fontSize: 12, color: PALETTE.textSubtle }} />
            <Typography variant="caption" sx={{ color: PALETTE.textSubtle, fontSize: "0.7rem" }}>
              {activity.updatedAt ? new Date(activity.updatedAt).toLocaleString() : "Just now"}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
};

// Team Member Card Component
const TeamMemberCard = ({ member }) => {
  const isActive = member.status === "active";
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: "14px",
        border: `1px solid ${PALETTE.borderLight}`,
        bgcolor: PALETTE.surfaceSubtle,
        transition: "all 0.2s ease",
        height: "100%",
        "&:hover": {
          bgcolor: PALETTE.surface,
          boxShadow: SHADOWS.soft,
          borderColor: PALETTE.primaryBorder,
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
        <Avatar
          sx={{
            bgcolor: PALETTE.primarySoft,
            color: PALETTE.primaryDark,
            width: 42,
            height: 42,
            fontSize: "0.88rem",
            fontWeight: 700,
          }}
        >
          {getInitials(`${member.firstName || ""} ${member.lastName || ""}`)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              color: PALETTE.textPrimary,
              fontSize: "0.9rem",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {member.firstName || ""} {member.lastName || ""}
          </Typography>
          <Typography variant="caption" sx={{ color: PALETTE.textMuted, display: "block" }}>
            {member.role || "Team Member"}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1, gap: 0.5 }}>
        <Chip
          label={isActive ? "Active" : "Inactive"}
          size="small"
          sx={{
            fontSize: "0.68rem",
            fontWeight: 600,
            height: 22,
            bgcolor: isActive ? PALETTE.successBg : PALETTE.errorBg,
            color: isActive ? PALETTE.success : PALETTE.error,
          }}
        />
        {member.performance && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
            <Star sx={{ fontSize: 13, color: PALETTE.warning }} />
            <Typography variant="caption" fontWeight={600} color={PALETTE.textSecondary}>
              {member.performance}%
            </Typography>
          </Box>
        )}
      </Box>

      {member.email && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
          <Mail sx={{ fontSize: 13, color: PALETTE.textSubtle }} />
          <Typography
            variant="caption"
            sx={{
              color: PALETTE.textMuted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {member.email}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

// Mobile Quick Actions Drawer
const QuickActionsDrawer = ({ open, onClose, navigate }) => (
  <SwipeableDrawer
    anchor="bottom"
    open={open}
    onClose={onClose}
    onOpen={() => {}}
    disableSwipeToOpen={false}
    swipeAreaWidth={30}
    PaperProps={{
      sx: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: "70vh",
        bgcolor: PALETTE.surface,
      },
    }}
  >
    <Box sx={{ p: 2.5 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h6" fontWeight={700} color={PALETTE.textPrimary} sx={{ fontSize: "1.05rem" }}>
          Quick Actions
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: PALETTE.textMuted }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Grid container spacing={1.5}>
        {QUICK_ACTIONS.map((action, index) => (
          <Grid item xs={6} key={index}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: "14px",
                bgcolor: PALETTE.surfaceSubtle,
                border: `1px solid ${PALETTE.borderLight}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 1,
                cursor: "pointer",
                "&:active": {
                  bgcolor: PALETTE.primaryTint,
                },
              }}
              onClick={() => {
                navigate(action.path);
                onClose();
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  bgcolor: PALETTE.primarySoft,
                  color: PALETTE.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  "& svg": { fontSize: 20 },
                }}
              >
                {action.icon}
              </Box>
              <Typography variant="caption" fontWeight={600} color={PALETTE.textPrimary}>
                {action.label}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  </SwipeableDrawer>
);

// Mobile Filter Drawer
const FilterDrawer = ({ open, onClose, timeFilter, onFilterChange }) => (
  <SwipeableDrawer
    anchor="bottom"
    open={open}
    onClose={onClose}
    onOpen={() => {}}
    PaperProps={{
      sx: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        bgcolor: PALETTE.surface,
      },
    }}
  >
    <Box sx={{ p: 2.5 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h6" fontWeight={700} color={PALETTE.textPrimary} sx={{ fontSize: "1.05rem" }}>
          Select Time Period
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: PALETTE.textMuted }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Stack spacing={1}>
        {PERIOD_OPTIONS.map((option) => {
          const selected = timeFilter === option.value;
          return (
            <Paper
              key={option.value}
              elevation={0}
              sx={{
                p: 1.75,
                borderRadius: "12px",
                bgcolor: selected ? PALETTE.primarySoft : PALETTE.surfaceSubtle,
                border: `1px solid ${selected ? PALETTE.primaryBorder : PALETTE.borderLight}`,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                cursor: "pointer",
              }}
              onClick={() => {
                onFilterChange(null, option.value);
                onClose();
              }}
            >
              <Box sx={{ color: selected ? PALETTE.primary : PALETTE.textMuted, display: "flex" }}>
                {option.icon}
              </Box>
              <Typography
                fontWeight={selected ? 600 : 500}
                color={selected ? PALETTE.textPrimary : PALETTE.textSecondary}
                sx={{ fontSize: "0.92rem" }}
              >
                {option.label}
              </Typography>
            </Paper>
          );
        })}
      </Stack>
    </Box>
  </SwipeableDrawer>
);

// Mobile Bottom Navigation
const MobileBottomNav = ({ value, onChange }) => (
  <Paper
    elevation={0}
    sx={{
      position: "fixed",
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      borderTop: `1px solid ${PALETTE.border}`,
      bgcolor: PALETTE.surface,
      display: { xs: "block", sm: "none" },
    }}
  >
    <BottomNavigation
      value={value}
      onChange={onChange}
      showLabels
      sx={{
        height: 60,
        bgcolor: PALETTE.surface,
        "& .MuiBottomNavigationAction-root": {
          color: PALETTE.textMuted,
          minWidth: "auto",
          "&.Mui-selected": {
            color: PALETTE.primary,
          },
          "& .MuiBottomNavigationAction-label": {
            fontSize: "0.7rem",
            fontWeight: 500,
            "&.Mui-selected": {
              fontSize: "0.7rem",
              fontWeight: 600,
            },
          },
        },
      }}
    >
      <BottomNavigationAction label="Home" icon={<Home sx={{ fontSize: 20 }} />} />
      <BottomNavigationAction label="Stats" icon={<BarChart sx={{ fontSize: 20 }} />} />
      <BottomNavigationAction
        label="Actions"
        icon={
          <Badge badgeContent={4} color="primary" variant="dot">
            <MenuIcon sx={{ fontSize: 20 }} />
          </Badge>
        }
      />
      <BottomNavigationAction label="Team" icon={<Group sx={{ fontSize: 20 }} />} />
    </BottomNavigation>
  </Paper>
);

// Reusable record row item matching the reference screenshot
const RecordRow = ({ name, phone, status, statusColor }) => {
  const chipStyle = statusColor || getStatusChipStyle(status);
  return (
    <Paper
      elevation={0}
      sx={{
        px: 1.75,
        py: 1.35,
        borderRadius: "12px",
        border: `1px solid ${PALETTE.borderLight}`,
        bgcolor: PALETTE.surfaceSubtle,
        transition: "all 0.18s ease",
        "&:hover": {
          bgcolor: PALETTE.surface,
          borderColor: PALETTE.primaryBorder,
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 0.4 }}>
        <Typography
          sx={{
            fontWeight: 600,
            color: PALETTE.textPrimary,
            fontSize: "0.9rem",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {name}
        </Typography>
        <Chip
          label={status}
          size="small"
          sx={{
            height: 22,
            fontSize: "0.68rem",
            fontWeight: 600,
            bgcolor: chipStyle.bgcolor,
            color: chipStyle.color,
            flexShrink: 0,
          }}
        />
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
        <Phone sx={{ fontSize: 13, color: PALETTE.textSubtle }} />
        <Typography sx={{ fontSize: "0.78rem", color: PALETTE.textMuted, fontWeight: 500 }}>
          {phone || "N/A"}
        </Typography>
      </Box>
    </Paper>
  );
};

// Reusable section card wrapper
const SectionCard = ({ title, actionLabel = "View All", onAction, children }) => (
  <Card
    sx={{
      borderRadius: "18px",
      boxShadow: SHADOWS.card,
      border: `1px solid ${PALETTE.border}`,
      bgcolor: PALETTE.surface,
      height: "100%",
      display: "flex",
      flexDirection: "column",
    }}
  >
    <CardContent
      sx={{
        p: { xs: 2, sm: 2.5 },
        "&:last-child": { pb: { xs: 2, sm: 2.5 } },
        display: "flex",
        flexDirection: "column",
        flex: 1,
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            color: PALETTE.textPrimary,
            fontSize: { xs: "1rem", sm: "1.08rem" },
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </Typography>
        {onAction && (
          <Button
            variant="text"
            size="small"
            onClick={onAction}
            endIcon={<NavigateNext sx={{ fontSize: 16 }} />}
            sx={{
              color: PALETTE.textMuted,
              fontSize: "0.8rem",
              fontWeight: 500,
              px: 1,
              minWidth: 0,
              "&:hover": {
                color: PALETTE.primary,
                bgcolor: PALETTE.primaryTint,
              },
            }}
          >
            {actionLabel}
          </Button>
        )}
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {children}
      </Box>
    </CardContent>
  </Card>
);

export default function UnifiedDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();

  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));

  const { user } = useAuth();
  const {
    dashboardData,
    loading,
    error,
    fetchDashboardData,
    refreshDashboard,
    getRoleDisplayName,
  } = useDashboard();

  const [timeFilter, setTimeFilter] = useState("today");
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState([]);
  const [mobileNavValue, setMobileNavValue] = useState(0);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleTimeFilterChange = (event, newFilter) => {
    if (newFilter !== null) {
      setTimeFilter(newFilter);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshDashboard();
    setRefreshing(false);
  };

  const handleNavigateTo = (path) => {
    navigate(path);
  };

  const getTimeSubtitle = () => {
    switch (timeFilter) {
      case "today":
        return "Today";
      case "weekly":
        return "This week";
      case "monthly":
        return "This month";
      case "yearly":
        return "This year";
      default:
        return "";
    }
  };

  useEffect(() => {
    if (dashboardData?.overview) {
      const processedStats = processStats();
      setStats(processedStats);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardData, timeFilter, user?.role, isMobile, isTablet]);

  const processStats = () => {
    try {
      if (!dashboardData?.overview) return [];

      const { overview } = dashboardData;
      const userRole = user?.role;

      const baseStats = [
        {
          title: "Total Visits",
          value: (overview.totalVisits || 0).toLocaleString(),
          change: overview.totalVisits > 0 ? "+8.2%" : "0%",
          trend: overview.totalVisits > 0 ? "up" : "flat",
          icon: <Visibility />,
          iconBg: PALETTE.infoBg,
          iconColor: PALETTE.info,
          subtitle: getTimeSubtitle(),
          navigateTo: "/total-visits",
        },
        {
          title: "Registrations",
          value: (overview.totalRegistrations || 0).toLocaleString(),
          change: overview.totalRegistrations > 0 ? "+15.5%" : "0%",
          trend: overview.totalRegistrations > 0 ? "up" : "flat",
          icon: <PersonAdd />,
          iconBg: PALETTE.warningBg,
          iconColor: PALETTE.warning,
          subtitle: getTimeSubtitle(),
          navigateTo: "/registration",
        },
        {
          title: "Missed Leads",
          value: (overview.totalMissedLeads || 0).toLocaleString(),
          change: overview.totalMissedLeads > 0 ? "+5.3%" : "0%",
          trend: overview.totalMissedLeads > 0 ? "up" : "down",
          icon: <Cancel />,
          iconBg: PALETTE.errorBg,
          iconColor: PALETTE.error,
          subtitle: getTimeSubtitle(),
          navigateTo: "/missed-leads",
        },
      ];

      let roleSpecificStats = [];

      if (userRole === "Head_office" || userRole === "ZSM") {
        roleSpecificStats = [
          {
            title: "Bank Loans",
            value: (overview.totalBankLoanApply || 0).toLocaleString(),
            change: overview.totalBankLoanApply > 0 ? "+5.2%" : "0%",
            trend: overview.totalBankLoanApply > 0 ? "up" : "flat",
            icon: <AccountBalance />,
            iconBg: PALETTE.maroonBg,
            iconColor: PALETTE.maroon,
            subtitle: getTimeSubtitle(),
            navigateTo: "/bank-loan-apply",
          },
          {
            title: "Documents",
            value: (overview.totalDocumentSubmission || 0).toLocaleString(),
            change: overview.totalDocumentSubmission > 0 ? "+12.1%" : "0%",
            trend: overview.totalDocumentSubmission > 0 ? "up" : "flat",
            icon: <Description />,
            iconBg: PALETTE.slateBg,
            iconColor: PALETTE.slate,
            subtitle: getTimeSubtitle(),
            navigateTo: "/document-submission",
          },
          {
            title: "Disbursement",
            value: `₹${(overview.totalDisbursement || 0).toLocaleString("en-IN")}`,
            change: overview.totalDisbursement > 0 ? "+18.3%" : "0%",
            trend: overview.totalDisbursement > 0 ? "up" : "flat",
            icon: <Payments />,
            iconBg: PALETTE.peachBg,
            iconColor: PALETTE.peach,
            subtitle: getTimeSubtitle(),
            navigateTo: "/disbursement",
          },
          {
            title: "Installations",
            value: (overview.totalInstallations || 0).toLocaleString(),
            change: overview.totalInstallations > 0 ? "+8.7%" : "0%",
            trend: overview.totalInstallations > 0 ? "up" : "flat",
            icon: <CheckCircle />,
            iconBg: PALETTE.successBg,
            iconColor: PALETTE.success,
            subtitle: getTimeSubtitle(),
            navigateTo: "/installation-completion",
          },
          {
            title: "Team Members",
            value: (overview.totalTeamMembers || 0).toLocaleString(),
            change: overview.totalTeamMembers > 0 ? "+3.1%" : "0%",
            trend: overview.totalTeamMembers > 0 ? "up" : "flat",
            icon: <Group />,
            iconBg: PALETTE.skyBg,
            iconColor: PALETTE.sky,
            subtitle: "Active members",
            navigateTo: "/team-members",
          },
        ];
      } else if (userRole === "ASM") {
        roleSpecificStats = [
          {
            title: "My Team",
            value: (overview.totalTeamMembers || 0).toLocaleString(),
            change: overview.totalTeamMembers > 0 ? "+2.4%" : "0%",
            trend: overview.totalTeamMembers > 0 ? "up" : "flat",
            icon: <Group />,
            iconBg: PALETTE.skyBg,
            iconColor: PALETTE.sky,
            subtitle: "Under management",
            navigateTo: "/my-team",
          },
          {
            title: "Total Leads",
            value: (overview.totalLeads || 0).toLocaleString(),
            change: overview.totalLeads > 0 ? "+10.2%" : "0%",
            trend: overview.totalLeads > 0 ? "up" : "flat",
            icon: <AssignmentTurnedIn />,
            iconBg: PALETTE.slateBg,
            iconColor: PALETTE.slate,
            subtitle: getTimeSubtitle(),
            navigateTo: "/all-leads",
          },
          {
            title: "Conversion",
            value: overview.conversionRate ? `${overview.conversionRate}%` : "0%",
            change: "+5.3%",
            trend: "up",
            icon: <TrendingUp />,
            iconBg: PALETTE.successBg,
            iconColor: PALETTE.success,
            subtitle: "Visit to Registration",
            navigateTo: "/performance",
          },
        ];
      } else if (userRole === "TEAM") {
        roleSpecificStats = [
          {
            title: "My Leads",
            value: (overview.totalLeads || 0).toLocaleString(),
            change: overview.totalLeads > 0 ? "+10.2%" : "0%",
            trend: overview.totalLeads > 0 ? "up" : "flat",
            icon: <AssignmentTurnedIn />,
            iconBg: PALETTE.slateBg,
            iconColor: PALETTE.slate,
            subtitle: getTimeSubtitle(),
            navigateTo: "/all-leads",
          },
          {
            title: "Today's Target",
            value: overview.todaysTarget?.toString() || "0/5",
            change: "+20%",
            trend: "up",
            icon: <TaskAlt />,
            iconBg: PALETTE.successBg,
            iconColor: PALETTE.success,
            subtitle: "Visits completed",
            navigateTo: "/my-targets",
          },
          {
            title: "My Performance",
            value: overview.conversionRate ? `${overview.conversionRate}%` : "0%",
            change: "+3.2%",
            trend: "up",
            icon: <Assessment />,
            iconBg: PALETTE.skyBg,
            iconColor: PALETTE.sky,
            subtitle: "This month",
            navigateTo: "/my-performance",
          },
        ];
      }

      const allStats = [...baseStats, ...roleSpecificStats];
      if (isMobile) return allStats.slice(0, 4);
      if (isTablet) return allStats.slice(0, 6);
      return allStats;
    } catch (err) {
      console.error("Error in processStats:", err);
      return [];
    }
  };

  const getRecentVisits = useMemo(
    () => dashboardData?.recentData?.visits?.slice(0, isMobile ? 3 : 5) || [],
    [dashboardData, isMobile],
  );

  const getRecentRegistrations = useMemo(
    () => dashboardData?.recentData?.registrations?.slice(0, isMobile ? 3 : 5) || [],
    [dashboardData, isMobile],
  );

  const hasMissedLeadsData = useMemo(
    () => dashboardData?.recentData?.missedLeads !== undefined,
    [dashboardData],
  );

  const getRecentMissedLeads = useMemo(
    () => dashboardData?.recentData?.missedLeads?.slice(0, isMobile ? 3 : 5) || [],
    [dashboardData, isMobile],
  );

  const getRecentActivities = useMemo(
    () => dashboardData?.activities?.slice(0, isMobile ? 3 : 6) || [],
    [dashboardData, isMobile],
  );

  const getTeamMembers = useMemo(
    () => dashboardData?.team?.members?.slice(0, isMobile ? 4 : 8) || [],
    [dashboardData, isMobile],
  );

  const getTeamPerformance = useMemo(
    () => dashboardData?.teamPerformance?.slice(0, isMobile ? 4 : 5) || [],
    [dashboardData, isMobile],
  );

  const hasDashboardData = useMemo(() => {
    if (!dashboardData) return false;
    const { overview, recentData, activities, team, teamPerformance } = dashboardData;
    const hasOverviewData = overview && Object.keys(overview).length > 0;
    const hasRecentData =
      recentData &&
      (recentData.visits?.length > 0 ||
        recentData.registrations?.length > 0 ||
        recentData.missedLeads !== undefined);
    return (
      hasOverviewData ||
      hasRecentData ||
      activities?.length > 0 ||
      team?.members?.length > 0 ||
      teamPerformance?.length > 0
    );
  }, [dashboardData]);

  const handleMobileNavChange = (event, newValue) => {
    setMobileNavValue(newValue);
    switch (newValue) {
      case 0:
        setActiveSection("home");
        break;
      case 1:
        setActiveSection("stats");
        break;
      case 2:
        setQuickActionsOpen(true);
        break;
      case 3:
        setActiveSection("team");
        break;
      default:
        setActiveSection("home");
    }
  };

  // Loading skeleton
  if (loading && !dashboardData) {
    return (
      <Box sx={{ width: "100%" }}>
        <Box sx={{ mb: 3 }}>
          <Skeleton variant="text" width={280} height={42} sx={{ mb: 0.5 }} />
          <Skeleton variant="text" width={190} height={24} />
        </Box>
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <Grid item xs={6} sm={6} md={4} lg={3} key={item}>
              <Skeleton variant="rounded" height={132} sx={{ borderRadius: "18px" }} />
            </Grid>
          ))}
        </Grid>
        <Grid container spacing={2.5}>
          {[1, 2, 3].map((item) => (
            <Grid item xs={12} md={6} lg={4} key={item}>
              <Skeleton variant="rounded" height={280} sx={{ borderRadius: "18px" }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Box sx={{ width: "100%" }}>
        <Alert
          severity="error"
          sx={{ borderRadius: "14px", border: `1px solid ${PALETTE.errorBorder}` }}
          action={
            <Button color="inherit" size="small" onClick={handleRefresh}>
              Retry
            </Button>
          }
        >
          <AlertTitle>Error Loading Dashboard</AlertTitle>
          {error}
        </Alert>
      </Box>
    );
  }

  // Empty state
  if (!hasDashboardData && !loading) {
    return (
      <Box sx={{ width: "100%", textAlign: "center", py: { xs: 5, sm: 8 } }}>
        <Box
          sx={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            bgcolor: PALETTE.primarySoft,
            color: PALETTE.primary,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            mx: "auto",
            mb: 2,
          }}
        >
          <Info sx={{ fontSize: 34 }} />
        </Box>
        <Typography variant="h5" color={PALETTE.textPrimary} gutterBottom fontWeight={700}>
          No Data Available
        </Typography>
        <Typography variant="body2" color={PALETTE.textMuted} sx={{ mb: 3, maxWidth: 460, mx: "auto" }}>
          Your dashboard is currently empty. Start by creating visits or registrations to see your performance data.
        </Typography>
        <Button
          variant="contained"
          onClick={handleRefresh}
          startIcon={<Refresh />}
          sx={{
            bgcolor: PALETTE.primary,
            borderRadius: "12px",
            px: 3.5,
            py: 1.2,
            "&:hover": { bgcolor: PALETTE.primaryHover },
          }}
        >
          Refresh Dashboard
        </Button>
      </Box>
    );
  }

  // Mobile View
  if (isMobile) {
    return (
      <>
        <Box sx={{ width: "100%", pb: 9 }}>
          {/* Mobile Header */}
          <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Typography sx={{ fontSize: "1.2rem", fontWeight: 700, color: PALETTE.textPrimary, lineHeight: 1.2 }}>
                {getRoleDisplayName()} Dashboard
              </Typography>
              <Typography sx={{ fontSize: "0.78rem", color: PALETTE.textMuted, mt: 0.25 }}>
                Welcome back, {user?.firstName || "User"}!
              </Typography>
            </Box>
            <Box sx={{ display: "flex", gap: 0.75 }}>
              <IconButton
                size="small"
                onClick={() => setFilterDrawerOpen(true)}
                sx={{
                  bgcolor: PALETTE.surface,
                  border: `1px solid ${PALETTE.border}`,
                  color: PALETTE.textSecondary,
                  width: 36,
                  height: 36,
                }}
              >
                <FilterList sx={{ fontSize: 18 }} />
              </IconButton>
              <IconButton
                size="small"
                onClick={handleRefresh}
                disabled={refreshing}
                sx={{
                  bgcolor: PALETTE.primarySoft,
                  color: PALETTE.primary,
                  width: 36,
                  height: 36,
                }}
              >
                <Refresh sx={{ fontSize: 18 }} />
              </IconButton>
            </Box>
          </Box>

          {/* Horizontal Stat Cards */}
          <Box sx={{ mb: 2.5, overflowX: "auto", pb: 1, WebkitOverflowScrolling: "touch" }}>
            <Box sx={{ display: "flex", gap: 1.5, minWidth: "min-content" }}>
              {stats.map((stat, index) => (
                <MobileStatCard
                  key={index}
                  stat={stat}
                  onClick={() => stat.navigateTo && handleNavigateTo(stat.navigateTo)}
                />
              ))}
            </Box>
          </Box>

          {(activeSection === "home" || activeSection === "stats") && (
            <Stack spacing={2}>
              <SectionCard title="Recent Visits" onAction={() => handleNavigateTo("/total-visits")}>
                {getRecentVisits.length === 0 ? (
                  <EmptyStatePanel
                    title="No Recent Visits"
                    message="Create a new visit to get started."
                    icon={<Visibility />}
                    iconBg={PALETTE.infoBg}
                    iconColor={PALETTE.info}
                    minHeight={160}
                  />
                ) : (
                  <Stack spacing={1.25}>
                    {getRecentVisits.map((visit, index) => (
                      <RecordRow
                        key={index}
                        name={`${visit.firstName || ""} ${visit.lastName || ""}`.trim() || "Customer"}
                        phone={visit.phone}
                        status={visit.visitStatus || "Pending"}
                      />
                    ))}
                  </Stack>
                )}
              </SectionCard>

              <SectionCard title="Recent Registrations" onAction={() => handleNavigateTo("/registration")}>
                {getRecentRegistrations.length === 0 ? (
                  <EmptyStatePanel
                    title="No Recent Registrations"
                    message="Complete a visit to create a registration."
                    icon={<PersonAdd />}
                    iconBg="#ECEAF6"
                    iconColor="#9A96BC"
                    minHeight={160}
                  />
                ) : (
                  <Stack spacing={1.25}>
                    {getRecentRegistrations.map((reg, index) => (
                      <RecordRow
                        key={index}
                        name={`${reg.firstName || ""} ${reg.lastName || ""}`.trim() || "Customer"}
                        phone={reg.phone}
                        status="Registered"
                      />
                    ))}
                  </Stack>
                )}
              </SectionCard>

              <SectionCard
                title={hasMissedLeadsData ? "Missed Leads" : "Recent Activities"}
                onAction={() => handleNavigateTo(hasMissedLeadsData ? "/missed-leads" : "/activities")}
              >
                {hasMissedLeadsData ? (
                  getRecentMissedLeads.length === 0 ? (
                    <EmptyStatePanel
                      title="No Missed Leads"
                      message="Great job! No missed leads to show."
                      icon={<CheckCircle />}
                      iconBg={PALETTE.successBg}
                      iconColor={PALETTE.success}
                      minHeight={160}
                    />
                  ) : (
                    <Stack spacing={1.25}>
                      {getRecentMissedLeads.map((lead, index) => (
                        <Paper
                          key={index}
                          elevation={0}
                          sx={{
                            p: 1.5,
                            borderRadius: "12px",
                            border: `1px solid ${PALETTE.errorBorder}`,
                            bgcolor: PALETTE.errorBg,
                          }}
                        >
                          <Typography fontWeight={600} color={PALETTE.error} fontSize="0.88rem">
                            {lead.firstName} {lead.lastName}
                          </Typography>
                          <Typography variant="caption" color={PALETTE.textSecondary}>
                            {lead.reason || "No reason provided"}
                          </Typography>
                        </Paper>
                      ))}
                    </Stack>
                  )
                ) : getRecentActivities.length === 0 ? (
                  <EmptyStatePanel
                    title="No Recent Activity"
                    message="Your activity feed will appear here."
                    icon={<Schedule />}
                    iconBg={PALETTE.primaryTint}
                    iconColor={PALETTE.primary}
                    minHeight={160}
                  />
                ) : (
                  <Stack spacing={1.25}>
                    {getRecentActivities.map((activity, index) => (
                      <ActivityCard key={index} activity={activity} />
                    ))}
                  </Stack>
                )}
              </SectionCard>
            </Stack>
          )}

          {activeSection === "team" &&
            (user?.role === "Head_office" || user?.role === "ZSM" || user?.role === "ASM") && (
              <Stack spacing={2}>
                {getTeamMembers.length > 0 && (
                  <SectionCard title="Team Members" onAction={() => handleNavigateTo("/team-members")}>
                    <Grid container spacing={1.25}>
                      {getTeamMembers.map((member, index) => (
                        <Grid item xs={12} key={index}>
                          <TeamMemberCard member={member} />
                        </Grid>
                      ))}
                    </Grid>
                  </SectionCard>
                )}
                {getTeamPerformance.length > 0 && (
                  <SectionCard title="Team Performance" onAction={() => handleNavigateTo("/performance")}>
                    <Stack spacing={1.25}>
                      {getTeamPerformance.map((member, index) => (
                        <Paper
                          key={index}
                          elevation={0}
                          sx={{
                            p: 1.5,
                            borderRadius: "12px",
                            bgcolor: PALETTE.surfaceSubtle,
                            border: `1px solid ${PALETTE.borderLight}`,
                          }}
                        >
                          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                            <Typography variant="body2" fontWeight={600} color={PALETTE.textPrimary}>
                              {member.name}
                            </Typography>
                            <Typography variant="caption" fontWeight={600} color={PALETTE.primary}>
                              {member.performance}%
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={member.performance || 0}
                            sx={{ height: 6, borderRadius: 999 }}
                          />
                        </Paper>
                      ))}
                    </Stack>
                  </SectionCard>
                )}
              </Stack>
            )}

          {(activeSection === "home" || activeSection === "stats") && (
            <SalespersonActivityCharts />
          )}
        </Box>

        <MobileBottomNav value={mobileNavValue} onChange={handleMobileNavChange} />
        <QuickActionsDrawer open={quickActionsOpen} onClose={() => setQuickActionsOpen(false)} navigate={navigate} />
        <FilterDrawer
          open={filterDrawerOpen}
          onClose={() => setFilterDrawerOpen(false)}
          timeFilter={timeFilter}
          onFilterChange={handleTimeFilterChange}
        />
      </>
    );
  }

  // Desktop / Tablet View
  return (
    <Box sx={{ width: "100%", pb: 2 }}>
      {/* Header Section */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: PALETTE.textPrimary,
              fontSize: { sm: "1.6rem", md: "1.85rem" },
              letterSpacing: "-0.025em",
              lineHeight: 1.2,
              mb: 0.5,
            }}
          >
            {getRoleDisplayName()} Dashboard
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: PALETTE.textMuted,
              fontSize: "0.92rem",
              fontWeight: 400,
            }}
          >
            Welcome back, {user?.firstName || "Sunergy"}!
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
          <ToggleButtonGroup
            value={timeFilter}
            exclusive
            onChange={handleTimeFilterChange}
            size="small"
            sx={{
              bgcolor: "#E9EFF7",
              borderRadius: "999px",
              p: "4px",
              border: `1px solid ${PALETTE.border}`,
              gap: 0.25,
              "& .MuiToggleButtonGroup-grouped": {
                border: "none !important",
                borderRadius: "999px !important",
                margin: 0,
              },
              "& .MuiToggleButton-root": {
                px: { sm: 1.6, md: 2 },
                py: 0.65,
                color: PALETTE.textSecondary,
                fontSize: "0.82rem",
                fontWeight: 500,
                textTransform: "none",
                transition: "all 0.18s ease",
                "&:hover": {
                  bgcolor: alpha(PALETTE.surface, 0.55),
                  color: PALETTE.textPrimary,
                },
                "&.Mui-selected": {
                  bgcolor: PALETTE.surface,
                  color: PALETTE.textPrimary,
                  fontWeight: 600,
                  boxShadow: "0 2px 8px rgba(30, 58, 95, 0.08)",
                  "&:hover": {
                    bgcolor: PALETTE.surface,
                  },
                },
              },
            }}
          >
            {PERIOD_OPTIONS.map((option) => (
              <ToggleButton key={option.value} value={option.value}>
                {option.icon}
                <Box component="span" sx={{ ml: 0.75, display: { xs: "none", sm: "inline" } }}>
                  {option.label}
                </Box>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Tooltip title="Refresh Dashboard" arrow>
            <IconButton
              onClick={handleRefresh}
              disabled={refreshing}
              sx={{
                bgcolor: PALETTE.primarySoft,
                color: PALETTE.primary,
                width: 40,
                height: 40,
                transition: "all 0.2s ease",
                "&:hover": { bgcolor: "#CDE0F7" },
                "& svg": {
                  animation: refreshing ? "spin 0.9s linear infinite" : "none",
                },
                "@keyframes spin": {
                  from: { transform: "rotate(0deg)" },
                  to: { transform: "rotate(360deg)" },
                },
              }}
            >
              <Refresh sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Stats Grid (4-col desktop, 2-row) */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {stats.map((stat, index) => (
          <Grid item xs={6} sm={6} md={4} lg={3} key={index}>
            <StatCard
              stat={stat}
              onClick={() => stat.navigateTo && handleNavigateTo(stat.navigateTo)}
            />
          </Grid>
        ))}
      </Grid>

      {/* Main Content 3-Column Grid */}
      <Grid container spacing={2.5}>
        {/* Recent Visits */}
        <Grid item xs={12} md={6} lg={4}>
          <SectionCard title="Recent Visits" onAction={() => handleNavigateTo("/total-visits")}>
            {getRecentVisits.length === 0 ? (
              <EmptyStatePanel
                title="No Recent Visits"
                message="Create a new visit to get started."
                icon={<Visibility />}
                iconBg={PALETTE.infoBg}
                iconColor={PALETTE.info}
                action={
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => navigate("/create-visit")}
                    sx={{ px: 2.25, py: 0.75, borderRadius: "10px" }}
                  >
                    Create Visit
                  </Button>
                }
              />
            ) : (
              <Stack spacing={1.25}>
                {getRecentVisits.map((visit, index) => (
                  <RecordRow
                    key={index}
                    name={`${visit.firstName || ""} ${visit.lastName || ""}`.trim() || "Customer"}
                    phone={visit.phone}
                    status={visit.visitStatus || "Pending"}
                  />
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>

        {/* Recent Registrations */}
        <Grid item xs={12} md={6} lg={4}>
          <SectionCard title="Recent Registrations" onAction={() => handleNavigateTo("/registration")}>
            {getRecentRegistrations.length === 0 ? (
              <EmptyStatePanel
                title="No Recent Registrations"
                message="Complete a visit to create a registration."
                icon={<PersonAdd />}
                iconBg="#ECEAF6"
                iconColor="#9A96BC"
                action={
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => navigate("/registration")}
                    sx={{ px: 2.25, py: 0.75, borderRadius: "10px" }}
                  >
                    New Registration
                  </Button>
                }
              />
            ) : (
              <Stack spacing={1.25}>
                {getRecentRegistrations.map((reg, index) => (
                  <RecordRow
                    key={index}
                    name={`${reg.firstName || ""} ${reg.lastName || ""}`.trim() || "Customer"}
                    phone={reg.phone}
                    status="Registered"
                  />
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>

        {/* Missed Leads or Recent Activities */}
        <Grid item xs={12} md={6} lg={4}>
          <SectionCard
            title={hasMissedLeadsData ? "Missed Leads" : "Recent Activities"}
            onAction={() => handleNavigateTo(hasMissedLeadsData ? "/missed-leads" : "/activities")}
          >
            {hasMissedLeadsData ? (
              getRecentMissedLeads.length === 0 ? (
                <EmptyStatePanel
                  title="No Missed Leads"
                  message="Great job! No missed leads to show."
                  icon={<CheckCircle />}
                  iconBg={PALETTE.successBg}
                  iconColor={PALETTE.success}
                  action={
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate("/missed-leads")}
                      sx={{ px: 2.25, py: 0.75, borderRadius: "10px" }}
                    >
                      View All
                    </Button>
                  }
                />
              ) : (
                <Stack spacing={1.25}>
                  {getRecentMissedLeads.map((lead, index) => (
                    <Paper
                      key={index}
                      elevation={0}
                      sx={{
                        p: 1.5,
                        borderRadius: "12px",
                        border: `1px solid ${PALETTE.errorBorder}`,
                        bgcolor: PALETTE.errorBg,
                      }}
                    >
                      <Typography fontWeight={600} color={PALETTE.error} fontSize="0.88rem" gutterBottom>
                        {lead.firstName} {lead.lastName}
                      </Typography>
                      <Typography variant="caption" color={PALETTE.textSecondary}>
                        {lead.reason || "No reason provided"}
                      </Typography>
                    </Paper>
                  ))}
                </Stack>
              )
            ) : getRecentActivities.length === 0 ? (
              <EmptyStatePanel
                title="No Recent Activity"
                message="Your activity feed will appear here."
                icon={<Schedule />}
                iconBg={PALETTE.primaryTint}
                iconColor={PALETTE.primary}
                action={
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleRefresh}
                    startIcon={<Refresh sx={{ fontSize: 16 }} />}
                    sx={{ px: 2.25, py: 0.75, borderRadius: "10px" }}
                  >
                    Refresh
                  </Button>
                }
              />
            ) : (
              <Stack spacing={1.25}>
                {getRecentActivities.slice(0, 5).map((activity, index) => (
                  <ActivityCard key={index} activity={activity} />
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>

        {/* Team Overview */}
        {(user?.role === "Head_office" || user?.role === "ZSM" || user?.role === "ASM") &&
          getTeamMembers.length > 0 && (
            <Grid item xs={12}>
              <SectionCard
                title="Team Overview"
                actionLabel="View All Team"
                onAction={() => handleNavigateTo("/team-members")}
              >
                <Grid container spacing={2}>
                  {getTeamMembers.map((member, index) => (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                      <TeamMemberCard member={member} />
                    </Grid>
                  ))}
                </Grid>
              </SectionCard>
            </Grid>
          )}

        {/* Team Performance */}
        {getTeamPerformance.length > 0 && (
          <Grid item xs={12}>
            <SectionCard
              title="Team Performance"
              actionLabel="View Details"
              onAction={() => handleNavigateTo("/performance")}
            >
              <Grid container spacing={2}>
                {getTeamPerformance.map((member, index) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: "14px",
                        border: `1px solid ${PALETTE.borderLight}`,
                        bgcolor: PALETTE.surfaceSubtle,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
                        <Avatar
                          sx={{
                            bgcolor: PALETTE.primarySoft,
                            color: PALETTE.primaryDark,
                            width: 40,
                            height: 40,
                            fontSize: "0.85rem",
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(member.name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} color={PALETTE.textPrimary} noWrap>
                            {member.name}
                          </Typography>
                          <Typography variant="caption" color={PALETTE.textMuted}>
                            {member.role}
                          </Typography>
                        </Box>
                      </Box>

                      <Box>
                        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
                          <Typography variant="caption" color={PALETTE.textMuted}>
                            Performance
                          </Typography>
                          <Typography variant="caption" fontWeight={700} color={PALETTE.primary}>
                            {member.performance}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={member.performance || 0}
                          sx={{ height: 6, borderRadius: 999 }}
                        />
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </SectionCard>
          </Grid>
        )}
      </Grid>

      {/* Salesperson Activity, Monthly Targets & Achievement Charts (from APK visits) */}
      <SalespersonActivityCharts />
    </Box>
  );
}
