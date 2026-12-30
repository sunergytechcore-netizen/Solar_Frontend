import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Chip,
  Button,
  Divider,
  IconButton,
  Skeleton,
  alpha,
} from "@mui/material";
import {
  Notifications as NotificationsIcon,
  MarkEmailRead as MarkEmailReadIcon,
  FiberManualRecord as FiberManualRecordIcon,
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import { invalidateCacheByUrl } from "../utils/apiCache";

const PRIMARY = "#4F7CC3";

export default function Notifications() {
  const { fetchAPI } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        setLoading(true);
        const payload = await fetchAPI("/notifications?limit=50");
        const data = payload?.data || payload?.result || {};
        const list = data?.notifications || [];
        setNotifications(
          list.map((item) => ({
            id: item._id || item.id,
            title: item.title,
            message: item.message,
            time: item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN") : "Just now",
            category: item.type ? item.type.replace(/_/g, " ") : "General",
            read: Boolean(item.read),
          }))
        );
      } catch (error) {
        console.error("Notifications load failed:", error.message);
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, [fetchAPI]);

  const handleMarkAllRead = () => {
    fetchAPI("/notifications/read-all", { method: "PATCH" })
      .then(() => invalidateCacheByUrl("/notifications"))
      .catch((error) => console.error("Mark all notifications failed:", error.message));

    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const handleMarkRead = (id) => {
    fetchAPI(`/notifications/${id}/read`, { method: "PATCH" })
      .then(() => invalidateCacheByUrl("/notifications"))
      .catch((error) => console.error("Mark notification failed:", error.message));

    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 4,
          border: "1px solid #e2e8f0",
          background:
            "linear-gradient(135deg, rgba(79,124,195,0.08) 0%, rgba(255,255,255,1) 55%)",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
        >
          <Box>
            <Typography sx={{ fontSize: { xs: "1.2rem", md: "1.5rem" }, fontWeight: 800, color: "#0f172a" }}>
              Notifications
            </Typography>
            <Typography sx={{ mt: 0.6, color: "#64748b", fontSize: "0.92rem" }}>
              Track alerts, reminders, lead updates, and important admin activity in one place.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              icon={<NotificationsIcon />}
              label={`${unreadCount} unread`}
              sx={{
                bgcolor: alpha(PRIMARY, 0.1),
                color: PRIMARY,
                border: `1px solid ${alpha(PRIMARY, 0.18)}`,
                fontWeight: 700,
              }}
            />
            <Button
              variant="contained"
              startIcon={<MarkEmailReadIcon />}
              onClick={handleMarkAllRead}
              sx={{
                bgcolor: PRIMARY,
                borderRadius: 2.5,
                fontWeight: 700,
                "&:hover": { bgcolor: "#3E68AD" },
              }}
            >
              Mark All Read
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 4,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
      >
        {loading ? (
          Array.from({ length: 5 }).map((_, idx) => (
            <React.Fragment key={idx}>
              <Box sx={{ px: { xs: 2, md: 3 }, py: 2.2, display: "flex", alignItems: "flex-start", gap: 2 }}>
                <Skeleton variant="rounded" width={44} height={44} sx={{ borderRadius: "14px", flexShrink: 0 }} />
                <Box sx={{ flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                    <Skeleton variant="text" width="38%" height={22} />
                    <Skeleton variant="text" width={110} height={16} />
                  </Stack>
                  <Skeleton variant="text" width="85%" height={18} />
                  <Skeleton variant="text" width="55%" height={18} />
                </Box>
              </Box>
              {idx < 4 && <Divider />}
            </React.Fragment>
          ))
        ) : notifications.length === 0 ? (
          <Box sx={{ px: 3, py: 6, textAlign: "center" }}>
            <NotificationsIcon sx={{ fontSize: 36, color: "#94A2B5", mb: 1 }} />
            <Typography sx={{ fontWeight: 600, color: "#141C2B" }}>No notifications yet</Typography>
            <Typography sx={{ fontSize: "0.85rem", color: "#6C7A8E" }}>New updates and alerts will appear here.</Typography>
          </Box>
        ) : (
        notifications.map((item, index) => (
          <React.Fragment key={item.id}>
            <Box
              sx={{
                px: { xs: 2, md: 3 },
                py: 2.2,
                display: "flex",
                alignItems: "flex-start",
                gap: 2,
                bgcolor: item.read ? "#ffffff" : alpha(PRIMARY, 0.04),
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: "14px",
                  bgcolor: item.read ? "#f8fafc" : alpha(PRIMARY, 0.12),
                  color: item.read ? "#64748b" : PRIMARY,
                  border: `1px solid ${item.read ? "#e2e8f0" : alpha(PRIMARY, 0.16)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <NotificationsIcon />
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  justifyContent="space-between"
                  sx={{ mb: 0.6 }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    <Typography sx={{ fontSize: "0.98rem", fontWeight: 800, color: "#0f172a" }}>
                      {item.title}
                    </Typography>
                    <Chip
                      size="small"
                      label={item.category}
                      sx={{
                        height: 22,
                        bgcolor: "#f8fafc",
                        color: "#475569",
                        border: "1px solid #e2e8f0",
                        fontWeight: 700,
                      }}
                    />
                    {!item.read && (
                      <FiberManualRecordIcon sx={{ fontSize: 10, color: PRIMARY }} />
                    )}
                  </Stack>

                  <Typography sx={{ fontSize: "0.78rem", color: "#94a3b8", flexShrink: 0 }}>
                    {item.time}
                  </Typography>
                </Stack>

                <Typography sx={{ color: "#475569", lineHeight: 1.6, fontSize: "0.9rem" }}>
                  {item.message}
                </Typography>
              </Box>

              {!item.read && (
                <IconButton
                  onClick={() => handleMarkRead(item.id)}
                  sx={{
                    color: PRIMARY,
                    border: `1px solid ${alpha(PRIMARY, 0.18)}`,
                    bgcolor: alpha(PRIMARY, 0.06),
                    "&:hover": { bgcolor: alpha(PRIMARY, 0.12) },
                  }}
                >
                  <MarkEmailReadIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
            {index < notifications.length - 1 && <Divider />}
          </React.Fragment>
        ))
        )}
      </Paper>
    </Box>
  );
}
