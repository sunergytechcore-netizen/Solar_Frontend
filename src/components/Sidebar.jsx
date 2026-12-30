// components/Sidebar.jsx
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Drawer,
  Box,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  IconButton,
  Tooltip,
  SwipeableDrawer,
  Avatar,
  useTheme,
  useMediaQuery,
  Badge,
  AppBar,
  Toolbar,
} from "@mui/material";
import {
  Dashboard,
  Groups,
  PersonAdd,
  AccountBalance,
  Description,
  ReceiptLong,
  TaskAlt,
  Warning,
  CloudUpload,
  CalendarMonth,
  FilterAlt,
  Paid,
  AdminPanelSettings,
  PendingActions,
  Insights,
  AccountTree,
  Notifications,
  Logout,
  EventBusy,
  ChevronLeft,
  ChevronRight,
  Menu as MenuIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import { useAuth } from "../contexts/AuthContext";
import BrandLogo from "../assets/youme-solar-logo.png";
import { PALETTE, LAYOUT, SHADOWS } from "../theme/designTokens";

const SIDEBAR_WIDTH = LAYOUT.sidebarWidth;
const COLLAPSED_WIDTH = LAYOUT.sidebarCollapsedWidth;
const MOBILE_WIDTH = LAYOUT.mobileDrawerWidth;

const Sidebar = ({
  open,
  toggleDrawer,
  onClose,
  isCollapsed: controlledCollapsed,
  onToggleCollapse,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));
  const navigate = useNavigate();
  const location = useLocation();

  // Local fallback if used standalone
  const [internalCollapsed, setInternalCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("sidebarCollapsed");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const isControlled = typeof controlledCollapsed === "boolean";
  const isCollapsed = isControlled ? controlledCollapsed : internalCollapsed;

  useEffect(() => {
    if (!isControlled && !isMobile && !isTablet) {
      localStorage.setItem("sidebarCollapsed", JSON.stringify(internalCollapsed));
    }
  }, [internalCollapsed, isControlled, isMobile, isTablet]);

  const handleCollapseClick = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((v) => !v);
    }
  };

  const effectiveCollapsed = isCollapsed && !isMobile && !isTablet;
  const { user, logout } = useAuth();

  const menuItems = useMemo(
    () => [
      {
        text: "Dashboard",
        icon: <Dashboard />,
        path: "/dashboard",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Lead Funnel",
        icon: <AccountTree />,
        path: "/lead-funnel",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "All Leads",
        icon: <FilterAlt />,
        path: "/all-leads",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Total Visits",
        icon: <Groups />,
        path: "/total-visits",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Registration",
        icon: <PersonAdd />,
        path: "/registration",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Document",
        icon: <Description />,
        path: "/document-submission",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Bank Loan",
        icon: <AccountBalance />,
        path: "/bank-loan-apply",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Loan Pending",
        icon: <PendingActions />,
        path: "/bank-at-pending",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Disbursement",
        icon: <ReceiptLong />,
        path: "/disbursement",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Installation",
        icon: <TaskAlt />,
        path: "/installation-completion",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Missed Leads",
        icon: <Warning />,
        path: "/missed-leads",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Attendance",
        icon: <CalendarMonth />,
        path: ["Head_office", "ZSM", "ASM"].includes(user?.role)
          ? "/team-attendance"
          : "/attendance",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Leave Management",
        icon: <EventBusy />,
        path: "/leave-management",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Location Visit",
        icon: <LocationOnIcon />,
        path: user?.role === "TEAM" ? "/add-visit" : "/team-tracking",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Expense",
        icon: <Paid />,
        path: "/expense",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
      {
        text: "Import Leads",
        icon: <CloudUpload />,
        path: "/import-leads",
        roles: ["Head_office", "ZSM"],
      },
      {
        text: "Users",
        icon: <AdminPanelSettings />,
        path: "/user-management",
        roles: ["Head_office", "ZSM", "ASM"],
      },
      {
        text: "Reports",
        icon: <Insights />,
        path: "/reports",
        roles: ["Head_office", "ZSM", "ASM"],
      },
      {
        text: "Notifications",
        icon: <Notifications />,
        path: "/notifications",
        roles: ["Head_office", "ZSM", "ASM", "TEAM"],
      },
    ],
    [user?.role],
  );

  const filteredItems = useMemo(
    () => menuItems.filter((item) => item.roles.includes(user?.role)),
    [menuItems, user?.role],
  );

  const isActive = (path) => location.pathname === path;

  const handleNavigate = useCallback(
    (path) => {
      navigate(path);
      if (isMobile || isTablet) onClose?.();
    },
    [navigate, isMobile, isTablet, onClose],
  );

  const handleLogout = () => {
    logout?.();
    navigate("/login", { replace: true });
  };

  const getUserInitials = () =>
    `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() || "ST";

  const displayFullName =
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Sunergy Tech";

  const itemBtnSx = (active) => ({
    px: effectiveCollapsed ? 0 : 1.75,
    justifyContent: effectiveCollapsed ? "center" : "flex-start",
    borderRadius: "12px",
    mx: effectiveCollapsed ? 1 : 1.5,
    my: 0.35,
    bgcolor: active ? PALETTE.primarySoft : "transparent",
    color: active ? PALETTE.textPrimary : PALETTE.textSecondary,
    minHeight: isMobile ? 48 : 42,
    py: isMobile ? 1 : 0.75,
    transition: "background-color 0.18s ease, color 0.18s ease",
    "&:hover": {
      bgcolor: active ? PALETTE.primarySoft : "#E9F0FA",
      color: PALETTE.textPrimary,
      "& .MuiListItemIcon-root": {
        color: PALETTE.textPrimary,
      },
    },
  });

  const renderMenuItem = (item) => {
    const active = isActive(item.path);

    const btn = (
      <ListItemButton
        key={item.path}
        onClick={() => handleNavigate(item.path)}
        sx={itemBtnSx(active)}
      >
        <ListItemIcon
          sx={{
            minWidth: effectiveCollapsed ? "auto" : 36,
            color: active ? PALETTE.textPrimary : "#5C6B80",
            justifyContent: "center",
            "& svg": { fontSize: isMobile ? "1.3rem" : "1.2rem" },
          }}
        >
          {item.badge ? (
            <Badge badgeContent={item.badge} color="error" variant="dot">
              {item.icon}
            </Badge>
          ) : (
            item.icon
          )}
        </ListItemIcon>

        {!effectiveCollapsed && (
          <ListItemText
            primary={item.text}
            primaryTypographyProps={{
              fontSize: isMobile ? "0.92rem" : "0.875rem",
              fontWeight: active ? 600 : 500,
              letterSpacing: "-0.005em",
              noWrap: true,
              color: active ? PALETTE.textPrimary : PALETTE.textSecondary,
            }}
          />
        )}

        {item.badge && !effectiveCollapsed && (
          <Box
            sx={{
              bgcolor: PALETTE.errorBg,
              color: PALETTE.error,
              borderRadius: "999px",
              px: 0.9,
              py: 0.2,
              fontSize: "0.68rem",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {item.badge}
          </Box>
        )}
      </ListItemButton>
    );

    return effectiveCollapsed ? (
      <Tooltip key={item.path} title={item.text} placement="right" arrow>
        {btn}
      </Tooltip>
    ) : (
      <React.Fragment key={item.path}>{btn}</React.Fragment>
    );
  };

  const scrollArea = (
    <Box
      sx={{
        flex: 1,
        overflowY: "auto",
        overflowX: "hidden",
        py: 1.5,
        "&::-webkit-scrollbar": { width: "4px" },
        "&::-webkit-scrollbar-thumb": {
          background: "#D3DEEC",
          borderRadius: "999px",
        },
        "&::-webkit-scrollbar-track": { background: "transparent" },
      }}
    >
      {filteredItems.map((item) => renderMenuItem(item))}
    </Box>
  );

  const logoBar = (
    <Box
      sx={{
        px: effectiveCollapsed ? 1 : 2.25,
        py: 1.75,
        display: "flex",
        alignItems: "center",
        justifyContent: effectiveCollapsed ? "center" : "flex-start",
        gap: 1.5,
        minHeight: LAYOUT.topbarHeightDesktop,
        borderBottom: `1px solid ${PALETTE.sidebarBorder}`,
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          width: effectiveCollapsed ? 40 : 44,
          height: effectiveCollapsed ? 40 : 44,
          borderRadius: "50%",
          bgcolor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <Box
          component="img"
          src={BrandLogo}
          alt="You & Me Solar logo"
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </Box>
      {!effectiveCollapsed && (
        <Box sx={{ overflow: "hidden", minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{
              color: PALETTE.textPrimary,
              fontWeight: 700,
              fontSize: "1.02rem",
              lineHeight: 1.15,
              letterSpacing: "-0.015em",
              whiteSpace: "nowrap",
            }}
          >
            Sunergy Tech
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: PALETTE.textMuted,
              fontSize: "0.7rem",
              fontWeight: 500,
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            Solar Management
          </Typography>
        </Box>
      )}
    </Box>
  );

  const mobileHeader = (
    <Box
      sx={{
        px: 2.25,
        py: 1.5,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: `1px solid ${PALETTE.sidebarBorder}`,
        flexShrink: 0,
        minHeight: LAYOUT.topbarHeightDesktop,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            bgcolor: "transparent",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          <Box
            component="img"
            src={BrandLogo}
            alt="You & Me Solar logo"
            sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{
              color: PALETTE.textPrimary,
              fontWeight: 700,
              fontSize: "1rem",
              lineHeight: 1.15,
              whiteSpace: "nowrap",
            }}
          >
            Sunergy Tech
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: PALETTE.textMuted,
              fontSize: "0.68rem",
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            Solar Management
          </Typography>
        </Box>
      </Box>
      <Tooltip title="Close Sidebar" arrow>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{
            color: PALETTE.textSecondary,
            bgcolor: PALETTE.primarySoft,
            "&:hover": { bgcolor: "#CFE0F8" },
            width: 34,
            height: 34,
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );

  const footer = (
    <Box
      sx={{
        px: effectiveCollapsed ? 1 : 2,
        py: 1.75,
        borderTop: `1px solid ${PALETTE.sidebarBorder}`,
        flexShrink: 0,
      }}
    >
      {/* Collapse toggle — desktop only */}
      {!isMobile && !isTablet && (
        <Box sx={{ display: "flex", justifyContent: "center", mb: 1.5 }}>
          <Tooltip
            title={effectiveCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            placement="right"
            arrow
          >
            <IconButton
              onClick={handleCollapseClick}
              size="small"
              sx={{
                color: PALETTE.primary,
                bgcolor: PALETTE.primarySoft,
                "&:hover": { bgcolor: "#CDE0F7" },
                width: 32,
                height: 32,
                transition: "all 0.2s ease",
              }}
            >
              {effectiveCollapsed ? (
                <ChevronRight fontSize="small" />
              ) : (
                <ChevronLeft fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Box
        sx={{
          display: "flex",
          justifyContent: effectiveCollapsed ? "center" : "space-between",
          alignItems: "center",
          gap: 1.25,
          flexDirection: effectiveCollapsed ? "column" : "row",
        }}
      >
        {!effectiveCollapsed && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, overflow: "hidden", flex: 1 }}>
            <Avatar
              sx={{
                width: 34,
                height: 34,
                bgcolor: "#E3EAF5",
                color: "#2C3A4F",
                fontSize: "0.75rem",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {getUserInitials()}
            </Avatar>
            <Box sx={{ overflow: "hidden", minWidth: 0 }}>
              <Typography
                variant="caption"
                sx={{
                  color: PALETTE.textPrimary,
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  display: "block",
                  lineHeight: 1.25,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {displayFullName}
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: PALETTE.textMuted, fontSize: "0.68rem", display: "block" }}
              >
                v2.2.0
              </Typography>
            </Box>
          </Box>
        )}
        <Tooltip
          title="Logout"
          placement={effectiveCollapsed ? "right" : "top"}
          arrow
        >
          <IconButton
            size="small"
            onClick={handleLogout}
            sx={{
              color: PALETTE.logoutFg,
              bgcolor: PALETTE.logoutBg,
              borderRadius: "10px",
              "&:hover": { bgcolor: PALETTE.logoutHoverBg },
              width: 34,
              height: 34,
              flexShrink: 0,
            }}
          >
            <Logout sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  const DesktopContent = (
    <Box
      sx={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: PALETTE.sidebarBg,
        borderRight: `1px solid ${PALETTE.sidebarBorder}`,
        boxShadow: SHADOWS.sidebar,
      }}
    >
      {logoBar}
      {scrollArea}
      {footer}
    </Box>
  );

  const MobileContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: PALETTE.sidebarBg,
        width: MOBILE_WIDTH,
      }}
    >
      {mobileHeader}
      {scrollArea}
      {footer}
    </Box>
  );

  return (
    <>
      {!isMobile && (
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", sm: "block" },
            width: effectiveCollapsed ? COLLAPSED_WIDTH : SIDEBAR_WIDTH,
            flexShrink: 0,
            transition: "width 0.24s ease-in-out",
            "& .MuiDrawer-paper": {
              width: effectiveCollapsed ? COLLAPSED_WIDTH : SIDEBAR_WIDTH,
              boxSizing: "border-box",
              overflowX: "hidden",
              transition: "width 0.24s ease-in-out",
              backgroundColor: "transparent",
              border: "none",
              boxShadow: "none",
            },
          }}
        >
          {DesktopContent}
        </Drawer>
      )}

      {isMobile && (
        <SwipeableDrawer
          anchor="left"
          open={open}
          onClose={onClose}
          onOpen={toggleDrawer}
          swipeAreaWidth={28}
          disableSwipeToOpen={false}
          ModalProps={{ keepMounted: true }}
          sx={{
            zIndex: (t) => t.zIndex.drawer + 2,
            "& .MuiDrawer-paper": {
              width: MOBILE_WIDTH,
              maxWidth: "88vw",
              backgroundColor: PALETTE.sidebarBg,
              border: "none",
              boxShadow: SHADOWS.dropdown,
            },
          }}
        >
          {MobileContent}
        </SwipeableDrawer>
      )}
    </>
  );
};

// Optional Mobile Top AppBar (kept for backwards compatibility)
export const MobileTopBar = ({ onMenuClick, title = "Dashboard" }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  if (!isMobile) return null;

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        bgcolor: PALETTE.surface,
        borderBottom: `1px solid ${PALETTE.border}`,
        zIndex: theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar
        sx={{
          minHeight: `${LAYOUT.topbarHeightMobile}px !important`,
          px: 1.5,
          gap: 1,
        }}
      >
        <Tooltip title="Open Menu" arrow>
          <IconButton
            edge="start"
            onClick={onMenuClick}
            sx={{
              color: PALETTE.primary,
              bgcolor: PALETTE.primarySoft,
              borderRadius: "10px",
              width: 38,
              height: 38,
              "&:hover": { bgcolor: "#CDE0F7" },
            }}
            size="medium"
          >
            <MenuIcon />
          </IconButton>
        </Tooltip>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              bgcolor: "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            <Box
              component="img"
              src={BrandLogo}
              alt="You & Me Solar logo"
              sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              sx={{
                color: PALETTE.textPrimary,
                fontWeight: 700,
                fontSize: "0.95rem",
                lineHeight: 1.1,
                whiteSpace: "nowrap",
              }}
            >
              Sunergy Tech
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: PALETTE.textMuted,
                fontSize: "0.66rem",
                whiteSpace: "nowrap",
                display: "block",
              }}
            >
              {title}
            </Typography>
          </Box>
        </Box>

        <Avatar
          sx={{
            width: 34,
            height: 34,
            bgcolor: "#E3EAF5",
            color: "#2C3A4F",
            fontSize: "0.75rem",
            fontWeight: 700,
          }}
        >
          ST
        </Avatar>
      </Toolbar>
    </AppBar>
  );
};

export default Sidebar;
