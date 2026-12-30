// components/MainLayout.jsx
import React, { useState, useEffect, useCallback } from "react";
import { Box, useTheme, useMediaQuery, Fab, Tooltip, alpha } from "@mui/material";
import { Menu as MenuIcon } from "@mui/icons-material";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { PALETTE, LAYOUT, SHADOWS } from "../theme/designTokens";
import "../MainLayout.css";

const MainLayout = ({ children }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("sidebarCollapsed");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!isMobile && !isTablet) {
      localStorage.setItem("sidebarCollapsed", JSON.stringify(isCollapsed));
    }
  }, [isCollapsed, isMobile, isTablet]);

  useEffect(() => {
    if (!isMobile) {
      setMobileOpen(false);
    }
  }, [isMobile]);

  const effectiveCollapsed = isCollapsed && !isMobile && !isTablet;
  const activeSidebarWidth = isMobile
    ? 0
    : effectiveCollapsed
      ? LAYOUT.sidebarCollapsedWidth
      : LAYOUT.sidebarWidth;

  const toggleDrawer = useCallback(() => {
    if (isMobile) {
      setMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  }, [isMobile]);

  const handleDrawerClose = useCallback(() => {
    if (isMobile) {
      setMobileOpen(false);
    }
  }, [isMobile]);

  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: PALETTE.canvas,
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Topbar Component */}
      <Topbar
        toggleDrawer={toggleDrawer}
        isMobile={isMobile}
        isTablet={isTablet}
        drawerOpen={!effectiveCollapsed}
        sidebarWidth={LAYOUT.sidebarWidth}
        collapsedWidth={LAYOUT.sidebarCollapsedWidth}
      />

      {/* Sidebar Component */}
      <Sidebar
        open={isMobile ? mobileOpen : true}
        isCollapsed={effectiveCollapsed}
        onToggleCollapse={handleToggleCollapse}
        toggleDrawer={toggleDrawer}
        onClose={handleDrawerClose}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          transition: theme.transitions.create(["margin", "width"], {
            easing: theme.transitions.easing.easeInOut,
            duration: 240,
          }),
          marginLeft: 0,
          width: isMobile ? "100%" : `calc(100% - ${activeSidebarWidth}px)`,
          pt: {
            xs: `${LAYOUT.topbarHeightMobile}px`,
            sm: `${LAYOUT.topbarHeightDesktop}px`,
          },
          position: "relative",
          overflowY: "auto",
          overflowX: "hidden",
          height: "100vh",
          bgcolor: PALETTE.canvas,
          display: "flex",
          justifyContent: "center",
        }}
      >
        {/* Content Wrapper */}
        <Box
          className="main-content-wrapper"
          sx={{
            width: "100%",
            maxWidth: {
              xs: "100%",
              xl: "1600px",
            },
            margin: "0 auto",
            px: {
              xs: 1.5,
              sm: 2.5,
              md: 3.5,
            },
            py: {
              xs: 2,
              sm: 2.5,
              md: 3,
            },
            boxSizing: "border-box",
          }}
        >
          {children}
        </Box>
      </Box>

      {/* Mobile FAB for quick navigation when drawer is closed */}
      {isMobile && !mobileOpen && (
        <Tooltip title="Open Menu" arrow>
          <Fab
            color="primary"
            aria-label="menu"
            onClick={toggleDrawer}
            sx={{
              position: "fixed",
              bottom: 76,
              right: 16,
              zIndex: 1100,
              display: { xs: "flex", sm: "none" },
              bgcolor: PALETTE.primary,
              color: "#FFFFFF",
              "&:hover": {
                bgcolor: PALETTE.primaryHover,
              },
              boxShadow: `0 6px 18px ${alpha(PALETTE.primary, 0.35)}`,
            }}
          >
            <MenuIcon />
          </Fab>
        </Tooltip>
      )}

      {/* Overlay for mobile when drawer is open */}
      {isMobile && mobileOpen && (
        <Box
          sx={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1199,
            backgroundColor: "rgba(20, 28, 43, 0.35)",
            backdropFilter: "blur(3px)",
            transition: "all 0.25s ease",
            boxShadow: SHADOWS.none,
          }}
          onClick={handleDrawerClose}
        />
      )}
    </Box>
  );
};

export default MainLayout;
