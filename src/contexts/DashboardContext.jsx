// contexts/DashboardContext.js
import React, { createContext, useState, useContext, useCallback, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { buildCacheKey, getCachedData, invalidateCacheByUrl } from "../utils/apiCache";

const DashboardContext = createContext({});

export const useDashboard = () => useContext(DashboardContext);

export const DashboardProvider = ({ children }) => {
  const { fetchAPI, user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const getDashboardEndpoint = useCallback((role) => {
    switch (role) {
      case "Head_office":
      case "ZSM":
        return "/lead/HeadOfficeDashboard";
      case "ASM":
        return "/lead/AsmDashboard";
      case "TEAM":
        return "/lead/TeamDashboard";
      default:
        return null;
    }
  }, []);

  // Hydrate immediately from persisted session cache when user loads
  useEffect(() => {
    const endpoint = getDashboardEndpoint(user?.role);
    if (!endpoint) {
      setDashboardData(null);
      return;
    }
    const cached = getCachedData(buildCacheKey(endpoint));
    if (cached?.success && cached?.result) {
      setDashboardData(cached.result);
    }
  }, [user?.role, getDashboardEndpoint]);

  /** 🔹 Fetch dashboard data based on user role */
  const fetchDashboardData = useCallback(async (forceRefresh = false) => {
    try {
      const endpoint = getDashboardEndpoint(user?.role);
      if (!endpoint) {
        throw new Error("Invalid user role");
      }

      // Return cached data if not forcing refresh and cached copy is valid
      if (!forceRefresh) {
        const cached = getCachedData(buildCacheKey(endpoint));
        if (cached?.success && cached?.result) {
          setDashboardData(cached.result);
          return { success: true, data: cached.result };
        }
        if (dashboardData) {
          return { success: true, data: dashboardData };
        }
      }

      setLoading(true);
      setError(null);

      // Fetch dashboard data (fetchAPI handles TTL cache + dedupe + forceRefresh)
      const response = await fetchAPI(endpoint, {
        method: "GET",
        forceRefresh,
      });

      if (response?.success) {
        const dashboardResult = response.result;
        setDashboardData(dashboardResult);
        setLastUpdated(new Date());
        return { success: true, data: dashboardResult };
      } else {
        throw new Error(response?.message || "Failed to fetch dashboard data");
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [fetchAPI, user?.role, dashboardData, getDashboardEndpoint]);

  /** 🔹 Refresh dashboard data */
  const refreshDashboard = async () => {
    const endpoint = getDashboardEndpoint(user?.role);
    if (endpoint) invalidateCacheByUrl(endpoint);
    return await fetchDashboardData(true);
  };

  /** 🔹 Clear dashboard data */
  const clearDashboardData = () => {
    const endpoint = getDashboardEndpoint(user?.role);
    if (endpoint) invalidateCacheByUrl(endpoint);
    setDashboardData(null);
    setError(null);
    setLastUpdated(null);
  };

  /** 🔹 Format date/time */
  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  /** 🔹 Get user role display name */
  const getRoleDisplayName = () => {
    switch (user?.role) {
      case "Head_office": return "Head Office";
      case "ZSM": return "Zonal Manager";
      case "ASM": return "Area Manager";
      case "TEAM": return "Field Executive";
      default: return "User";
    }
  };

  return (
    <DashboardContext.Provider
      value={{
        dashboardData,
        loading,
        error,
        lastUpdated,
        fetchDashboardData,
        refreshDashboard,
        clearDashboardData,
        formatDateTime,
        getRoleDisplayName,
        setError
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};