// components/Topbar.jsx
import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  AppBar,
  Toolbar,
  IconButton,
  Avatar,
  Box,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Typography,
  alpha,
  Badge,
  InputBase,
  Divider,
  CircularProgress,
  SwipeableDrawer,
  Button,
  Paper,
  Tooltip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Logout as LogoutIcon,
  Notifications as NotificationsIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  ArrowBack as ArrowBackIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { PALETTE, LAYOUT, SHADOWS } from "../theme/designTokens";

const API = "https://solar-backend-2-r6k9.onrender.com/api/v1";

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  localStorage.getItem("accessToken") ||
  "";

const Topbar = ({
  toggleDrawer,
  isMobile,
  isTablet,
  drawerOpen,
  sidebarWidth = LAYOUT.sidebarWidth,
  collapsedWidth = LAYOUT.sidebarCollapsedWidth,
}) => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationAnchor, setNotificationAnchor] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const { user, logout } = useAuth();

  const fetchNotifications = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await fetch(`${API}/notifications?limit=8`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) return;
      const payload = await res.json();
      const data = payload?.data || payload?.result || {};
      const list = data?.notifications || [];

      setNotifications(
        list.map((item) => ({
          id: item._id || item.id,
          title: item.title,
          message: item.message,
          time: item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN") : "Just now",
          read: Boolean(item.read),
          type: item.type || "general",
        })),
      );
    } catch (error) {
      console.error("Notification fetch failed:", error.message);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleProfileMenu = useCallback((event) => setAnchorEl(event.currentTarget), []);
  const handleNotificationMenu = useCallback((event) => setNotificationAnchor(event.currentTarget), []);
  const handleNotificationCenter = useCallback(() => {
    setNotificationAnchor(null);
    navigate("/notifications");
  }, [navigate]);

  const handleClose = useCallback(() => {
    setAnchorEl(null);
    setNotificationAnchor(null);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      setLoggingOut(true);
      handleClose();
      logout?.();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      logout?.();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }, [navigate, handleClose, logout]);

  const handleSearch = useCallback(
    (e) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
        if (isMobile) {
          setMobileSearchOpen(false);
        }
      }
    },
    [navigate, searchQuery, isMobile],
  );

  const handleMarkAsRead = useCallback(async (notificationId) => {
    try {
      const token = getToken();
      await fetch(`${API}/notifications/${notificationId}/read`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId ? { ...notif, read: true } : notif,
        ),
      );
    } catch (error) {
      console.error("Mark notification read failed:", error.message);
    }
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    const token = getToken();
    fetch(`${API}/notifications/read-all`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }).catch((error) => console.error("Mark all read failed:", error.message));

    setNotifications((prev) => prev.map((notif) => ({ ...notif, read: true })));
  }, []);

  const userInitials = useMemo(() => {
    if (!user) return "ST";
    return `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() || "ST";
  }, [user]);

  const displayName = useMemo(() => {
    if (!user) return "Sunergy";
    return user?.firstName || "Sunergy";
  }, [user]);

  const fullName = useMemo(() => {
    if (!user) return "Sunergy Tech";
    return `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Sunergy Tech";
  }, [user]);

  const userRole = useMemo(() => {
    if (!user?.role) return "Head Office";
    const roleMap = {
      Head_office: "Head Office",
      ZSM: "Zonal Manager",
      ASM: "Area Manager",
      TEAM: "Field Executive",
    };
    return roleMap[user.role] || user.role;
  }, [user]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const getAppBarWidth = useMemo(() => {
    if (isMobile) return "100%";
    return drawerOpen
      ? `calc(100% - ${sidebarWidth}px)`
      : `calc(100% - ${collapsedWidth}px)`;
  }, [isMobile, drawerOpen, sidebarWidth, collapsedWidth]);

  const MobileSearchDrawer = (
    <SwipeableDrawer
      anchor="top"
      open={mobileSearchOpen}
      onClose={() => setMobileSearchOpen(false)}
      onOpen={() => setMobileSearchOpen(true)}
      sx={{
        "& .MuiDrawer-paper": {
          top: 0,
          width: "100%",
          height: "auto",
          backgroundColor: PALETTE.surface,
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20,
          boxShadow: SHADOWS.dropdown,
        },
      }}
    >
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <Tooltip title="Back" arrow>
            <IconButton onClick={() => setMobileSearchOpen(false)} sx={{ color: PALETTE.textSecondary }}>
              <ArrowBackIcon />
            </IconButton>
          </Tooltip>
          <Typography variant="h6" fontWeight={700} color={PALETTE.textPrimary}>
            Search
          </Typography>
        </Box>
        <Paper
          component="form"
          onSubmit={handleSearch}
          elevation={0}
          sx={{
            display: "flex",
            alignItems: "center",
            px: 1.5,
            py: 0.75,
            bgcolor: PALETTE.surfaceSubtle,
            borderRadius: "999px",
            border: `1px solid ${PALETTE.borderStrong}`,
          }}
        >
          <SearchIcon sx={{ color: PALETTE.textSubtle, mr: 1 }} />
          <InputBase
            placeholder="Search leads, customers, reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            fullWidth
            sx={{ fontSize: "0.92rem", color: PALETTE.textPrimary }}
          />
          {searchQuery && (
            <Tooltip title="Clear Search" arrow>
              <IconButton size="small" onClick={() => setSearchQuery("")}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Paper>

        <Box sx={{ mt: 2.5 }}>
          <Typography variant="caption" color={PALETTE.textMuted} fontWeight={600} sx={{ px: 1 }}>
            Recent Searches
          </Typography>
          {["John Doe", "Loan Application", "Bangalore Leads"].map((item, index) => (
            <MenuItem
              key={index}
              onClick={() => {
                setSearchQuery(item);
                handleSearch({ preventDefault: () => {} });
              }}
              sx={{ borderRadius: 2, my: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 32, color: PALETTE.textSubtle }}>
                <SearchIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={item}
                primaryTypographyProps={{ fontSize: "0.9rem", color: PALETTE.textSecondary }}
              />
            </MenuItem>
          ))}
        </Box>
      </Box>
    </SwipeableDrawer>
  );

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: PALETTE.surface,
          borderBottom: `1px solid ${PALETTE.border}`,
          width: getAppBarWidth,
          ml: isMobile ? 0 : drawerOpen ? `${sidebarWidth}px` : `${collapsedWidth}px`,
          zIndex: (theme) => theme.zIndex.drawer + 1,
          transition: "width 0.24s ease-in-out, margin-left 0.24s ease-in-out",
        }}
      >
        <Toolbar
          sx={{
            justifyContent: "space-between",
            minHeight: {
              xs: `${LAYOUT.topbarHeightMobile}px !important`,
              sm: `${LAYOUT.topbarHeightDesktop}px !important`,
            },
            px: { xs: 1.5, sm: 2.5, md: 3.5 },
          }}
        >
          {/* Left Section */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 } }}>
            {(isMobile || isTablet) && (
              <Tooltip title="Menu" arrow>
                <IconButton
                  onClick={toggleDrawer}
                  sx={{
                    color: PALETTE.primary,
                    bgcolor: PALETTE.primarySoft,
                    borderRadius: "10px",
                    width: 38,
                    height: 38,
                    "&:hover": { bgcolor: "#CDE0F7" },
                  }}
                >
                  <MenuIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            {/* Pill Search Bar */}
            {!isMobile && (
              <Box
                component="form"
                onSubmit={handleSearch}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  bgcolor: PALETTE.surface,
                  borderRadius: "999px",
                  px: 2,
                  py: 0.6,
                  width: { sm: 260, md: 320 },
                  border: `1px solid ${PALETTE.borderStrong}`,
                  transition: "all 0.2s ease",
                  "&:hover": {
                    borderColor: PALETTE.primaryLight,
                    bgcolor: PALETTE.surfaceSubtle,
                  },
                  "&:focus-within": {
                    borderColor: PALETTE.primary,
                    boxShadow: `0 0 0 3px ${alpha(PALETTE.primary, 0.14)}`,
                  },
                }}
              >
                <SearchIcon sx={{ color: PALETTE.textSubtle, mr: 1.25, fontSize: 19 }} />
                <InputBase
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{
                    flex: 1,
                    fontSize: "0.9rem",
                    color: PALETTE.textPrimary,
                    "& input::placeholder": {
                      color: PALETTE.textSubtle,
                      opacity: 1,
                    },
                  }}
                />
              </Box>
            )}
          </Box>

          {/* Right Section */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 1.5 } }}>
            {isMobile && (
              <Tooltip title="Search" arrow>
                <IconButton
                  sx={{
                    color: PALETTE.textSecondary,
                    bgcolor: PALETTE.surfaceSubtle,
                    border: `1px solid ${PALETTE.border}`,
                    width: 38,
                    height: 38,
                    "&:hover": { bgcolor: PALETTE.primaryTint },
                  }}
                  onClick={() => setMobileSearchOpen(true)}
                >
                  <SearchIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="Notifications" arrow>
              <IconButton
                onClick={handleNotificationMenu}
                sx={{
                  color: PALETTE.primary,
                  bgcolor: PALETTE.primarySoft,
                  width: { xs: 38, sm: 40 },
                  height: { xs: 38, sm: 40 },
                  transition: "all 0.2s ease",
                  "&:hover": { bgcolor: "#CDE0F7" },
                }}
              >
                <Badge badgeContent={unreadCount} color="error" overlap="circular">
                  <NotificationsIcon sx={{ fontSize: 20 }} />
                </Badge>
              </IconButton>
            </Tooltip>

            {/* User Profile */}
            <Tooltip title="Profile" arrow>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.25,
                  cursor: "pointer",
                  px: 0.75,
                  py: 0.5,
                  borderRadius: "999px",
                  transition: "background-color 0.2s ease",
                  "&:hover": { bgcolor: PALETTE.surfaceSubtle },
                }}
                onClick={handleProfileMenu}
              >
                <Avatar
                  src={user?.avatar}
                  sx={{
                    bgcolor: user?.avatar ? "transparent" : "#E3EAF5",
                    width: { xs: 34, sm: 38 },
                    height: { xs: 34, sm: 38 },
                    fontSize: { xs: "0.8rem", sm: "0.85rem" },
                    fontWeight: 700,
                    color: "#2C3A4F",
                  }}
                >
                  {!user?.avatar && userInitials}
                </Avatar>
                {!isMobile && (
                  <Box sx={{ pr: 0.5 }}>
                    <Typography
                      fontSize="0.88rem"
                      fontWeight={600}
                      color={PALETTE.textPrimary}
                      sx={{ lineHeight: 1.2 }}
                    >
                      {displayName}
                    </Typography>
                    <Typography
                      fontSize="0.72rem"
                      color={PALETTE.textMuted}
                      sx={{ lineHeight: 1.2 }}
                    >
                      {userRole}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Profile Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 270 },
            maxWidth: { xs: "100%", sm: 270 },
            mt: 1,
            borderRadius: { xs: 0, sm: "16px" },
            border: `1px solid ${PALETTE.border}`,
            boxShadow: SHADOWS.dropdown,
          },
        }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <Box sx={{ p: 2, borderBottom: `1px solid ${PALETTE.border}` }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Avatar
              src={user?.avatar}
              sx={{
                bgcolor: user?.avatar ? "transparent" : PALETTE.primarySoft,
                color: PALETTE.primaryDark,
                width: 44,
                height: 44,
                fontSize: "0.95rem",
                fontWeight: 700,
              }}
            >
              {!user?.avatar && userInitials}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} fontSize="0.92rem" color={PALETTE.textPrimary} noWrap>
                {fullName}
              </Typography>
              <Typography fontSize="0.76rem" color={PALETTE.textMuted}>
                {userRole}
              </Typography>
              {user?.email && (
                <Typography fontSize="0.72rem" color={PALETTE.textSubtle} noWrap>
                  {user.email}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        <Box sx={{ p: 0.75 }}>
          <MenuItem
            onClick={handleLogout}
            sx={{
              color: PALETTE.logoutFg,
              borderRadius: "10px",
              "&:hover": { bgcolor: PALETTE.logoutBg },
            }}
            disabled={loggingOut}
          >
            <ListItemIcon sx={{ color: "inherit", minWidth: 34 }}>
              {loggingOut ? <CircularProgress size={18} color="inherit" /> : <LogoutIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText
              primary={loggingOut ? "Logging out..." : "Logout"}
              primaryTypographyProps={{ fontSize: "0.88rem", fontWeight: 600 }}
            />
          </MenuItem>
        </Box>
      </Menu>

      {/* Notifications Menu */}
      <Menu
        anchorEl={notificationAnchor}
        open={Boolean(notificationAnchor)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            width: { xs: "calc(100vw - 24px)", sm: 360 },
            maxWidth: 360,
            mt: 1,
            borderRadius: "18px",
            border: `1px solid ${PALETTE.border}`,
            boxShadow: SHADOWS.dropdown,
            overflow: "hidden",
          },
        }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <Box sx={{ px: 2, py: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Box>
            <Typography fontWeight={700} fontSize="0.95rem" color={PALETTE.textPrimary}>
              Notifications
            </Typography>
            <Typography fontSize="0.75rem" color={PALETTE.textMuted}>
              {unreadCount > 0 ? `${unreadCount} unread updates` : "All caught up"}
            </Typography>
          </Box>
          {unreadCount > 0 && (
            <Button
              size="small"
              onClick={handleMarkAllAsRead}
              sx={{ color: PALETTE.primary, fontWeight: 600, fontSize: "0.78rem" }}
            >
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />
        <Box sx={{ maxHeight: 340, overflowY: "auto" }}>
          {notifications.length === 0 ? (
            <Box sx={{ px: 2, py: 4, textAlign: "center" }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  bgcolor: PALETTE.primaryTint,
                  color: PALETTE.primaryLight,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  mx: "auto",
                  mb: 1.25,
                }}
              >
                <NotificationsIcon fontSize="small" />
              </Box>
              <Typography fontSize="0.88rem" fontWeight={600} color={PALETTE.textPrimary}>
                No notifications yet
              </Typography>
              <Typography fontSize="0.76rem" color={PALETTE.textMuted}>
                New alerts will appear here.
              </Typography>
            </Box>
          ) : (
            notifications.map((notification) => (
              <MenuItem
                key={notification.id}
                onClick={() => handleMarkAsRead(notification.id)}
                sx={{
                  alignItems: "flex-start",
                  gap: 1.25,
                  px: 2,
                  py: 1.5,
                  whiteSpace: "normal",
                  bgcolor: notification.read ? PALETTE.surface : PALETTE.primaryTint,
                  borderLeft: notification.read
                    ? "3px solid transparent"
                    : `3px solid ${PALETTE.primary}`,
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 0,
                    mt: 0.35,
                    color: notification.read ? PALETTE.textSubtle : PALETTE.primary,
                  }}
                >
                  <NotificationsIcon fontSize="small" />
                </ListItemIcon>
                <Box sx={{ minWidth: 0 }}>
                  <Typography fontSize="0.85rem" fontWeight={600} color={PALETTE.textPrimary} sx={{ mb: 0.25 }}>
                    {notification.title}
                  </Typography>
                  <Typography fontSize="0.78rem" color={PALETTE.textSecondary} sx={{ lineHeight: 1.45 }}>
                    {notification.message}
                  </Typography>
                  <Typography fontSize="0.7rem" color={PALETTE.textSubtle} sx={{ mt: 0.5 }}>
                    {notification.time}
                  </Typography>
                </Box>
              </MenuItem>
            ))
          )}
        </Box>
        <Divider />
        <Box sx={{ p: 1.25 }}>
          <Button
            fullWidth
            variant="contained"
            onClick={handleNotificationCenter}
            sx={{
              bgcolor: PALETTE.primary,
              color: "#FFFFFF",
              borderRadius: "12px",
              fontWeight: 600,
              "&:hover": { bgcolor: PALETTE.primaryHover },
            }}
          >
            View All Notifications
          </Button>
        </Box>
      </Menu>

      {MobileSearchDrawer}
    </>
  );
};

export default Topbar;
