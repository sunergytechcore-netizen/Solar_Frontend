// src/components/PageSkeleton.jsx
// Crisp, modern, high-contrast shimmer skeleton loaders for Sunergy Tech.
import React from "react";
import {
  Box,
  Card,
  CardContent,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Stack,
  TableCell,
  TableRow,
} from "@mui/material";
import { PALETTE, SHADOWS } from "../theme/designTokens";

const SKEL_BASE = "#DCE5F0";
const SKEL_STRONG = "#CED9E8";

const shimmerSx = (strong = false) => ({
  bgcolor: strong ? SKEL_STRONG : SKEL_BASE,
  "&::after": {
    background:
      "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.78), transparent)",
  },
});

const cardSx = {
  borderRadius: "18px",
  border: `1px solid ${PALETTE.border}`,
  boxShadow: SHADOWS.card,
  bgcolor: PALETTE.surface,
};

const SkelBar = ({ width = "100%", height = 14, radius = 6, strong = false, sx = {} }) => (
  <Skeleton
    variant="rectangular"
    animation="wave"
    width={width}
    height={height}
    sx={{
      borderRadius: `${radius}px`,
      flexShrink: 0,
      ...shimmerSx(strong),
      ...sx,
    }}
  />
);

const SkelCircle = ({ size = 40, strong = false, sx = {} }) => (
  <Skeleton
    variant="circular"
    animation="wave"
    width={size}
    height={size}
    sx={{
      flexShrink: 0,
      ...shimmerSx(strong),
      ...sx,
    }}
  />
);

export const PageHeaderSkeleton = ({ hasActions = true }) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: { xs: "column", sm: "row" },
      justifyContent: "space-between",
      alignItems: { xs: "flex-start", sm: "center" },
      gap: 2,
      mb: 3,
      pt: 0.5,
    }}
  >
    <Box>
      <SkelBar width={220} height={28} radius={8} strong sx={{ mb: 1 }} />
      <SkelBar width={165} height={14} radius={6} />
    </Box>
    {hasActions && (
      <Stack direction="row" spacing={1.25} alignItems="center">
        <SkelBar width={120} height={38} radius={999} />
        <SkelCircle size={38} strong />
      </Stack>
    )}
  </Box>
);

export const StatsRowSkeleton = ({ count = 4, cols = { xs: 6, sm: 6, md: 4, lg: 3 } }) => (
  <Grid container spacing={2.5} sx={{ mb: 3 }}>
    {Array.from({ length: count }).map((_, idx) => (
      <Grid item {...cols} key={idx}>
        <Card sx={cardSx}>
          <CardContent sx={{ p: { xs: 2, sm: 2.5 }, "&:last-child": { pb: { xs: 2, sm: 2.5 } } }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2.25 }}>
              <Box sx={{ flex: 1 }}>
                <SkelBar width="42%" height={28} radius={7} strong sx={{ mb: 1 }} />
                <SkelBar width="64%" height={13} radius={5} />
              </Box>
              <SkelCircle size={46} />
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <SkelBar width={64} height={22} radius={999} />
              <SkelBar width={48} height={12} radius={5} />
            </Box>
          </CardContent>
        </Card>
      </Grid>
    ))}
  </Grid>
);

export const FilterBarSkeleton = () => (
  <Paper elevation={0} sx={{ ...cardSx, p: 2, mb: 3 }}>
    <Grid container spacing={2} alignItems="center">
      <Grid item xs={12} md={6}>
        <SkelBar height={40} radius={999} />
      </Grid>
      <Grid item xs={6} md={3}>
        <SkelBar height={40} radius={12} />
      </Grid>
      <Grid item xs={6} md={3}>
        <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center">
          <SkelBar width={76} height={36} radius={999} />
          <SkelCircle size={36} strong />
        </Stack>
      </Grid>
    </Grid>
  </Paper>
);

export const TableRowsSkeleton = ({ rows = 6, columns = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <TableRow key={rIdx}>
        {Array.from({ length: columns }).map((__, cIdx) => (
          <TableCell key={cIdx} sx={{ py: 1.85 }}>
            {cIdx === 0 ? (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <SkelCircle size={36} />
                <Box sx={{ flex: 1, minWidth: 100 }}>
                  <SkelBar width="72%" height={14} strong sx={{ mb: 0.75 }} />
                  <SkelBar width="50%" height={11} />
                </Box>
              </Stack>
            ) : cIdx === columns - 1 ? (
              <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                <SkelCircle size={30} />
                <SkelCircle size={30} />
              </Stack>
            ) : (
              <SkelBar width={cIdx % 2 === 0 ? "68%" : "82%"} height={14} radius={6} />
            )}
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

export const TableCardSkeleton = ({ rows = 6, columns = 5 }) => (
  <Paper elevation={0} sx={{ ...cardSx, overflow: "hidden" }}>
    <Box
      sx={{
        px: 2.5,
        py: 2,
        borderBottom: `1px solid ${PALETTE.border}`,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <SkelBar width={150} height={20} strong />
      <SkelBar width={96} height={30} radius={999} />
    </Box>
    <Box sx={{ px: 2.5, py: 1.5, bgcolor: PALETTE.surfaceSubtle, borderBottom: `1px solid ${PALETTE.borderLight}` }}>
      <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 2 }}>
        {Array.from({ length: columns }).map((_, idx) => (
          <SkelBar key={idx} width={idx === 0 ? "55%" : "60%"} height={11} radius={4} />
        ))}
      </Box>
    </Box>
    <Box>
      {Array.from({ length: rows }).map((_, idx) => (
        <Box
          key={idx}
          sx={{
            display: "grid",
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: 2,
            alignItems: "center",
            px: 2.5,
            py: 1.85,
            borderBottom: idx < rows - 1 ? `1px solid ${PALETTE.borderLight}` : "none",
          }}
        >
          {Array.from({ length: columns }).map((__, cIdx) =>
            cIdx === 0 ? (
              <Stack direction="row" spacing={1.25} alignItems="center" key={cIdx}>
                <SkelCircle size={36} />
                <Box sx={{ flex: 1 }}>
                  <SkelBar width="74%" height={13} strong sx={{ mb: 0.6 }} />
                  <SkelBar width="48%" height={10} />
                </Box>
              </Stack>
            ) : cIdx === columns - 1 ? (
              <Stack direction="row" spacing={0.75} justifyContent="flex-end" key={cIdx}>
                <SkelBar width={68} height={28} radius={999} />
              </Stack>
            ) : (
              <SkelBar key={cIdx} width={cIdx % 2 === 0 ? "62%" : "78%"} height={13} radius={6} />
            )
          )}
        </Box>
      ))}
    </Box>
  </Paper>
);

export const CardGridSkeleton = ({ count = 6, cols = { xs: 12, sm: 6, lg: 4 } }) => (
  <Grid container spacing={2.5}>
    {Array.from({ length: count }).map((_, idx) => (
      <Grid item {...cols} key={idx}>
        <Card sx={cardSx}>
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            {/* Top row: avatar + name/role + status pill */}
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
              <SkelCircle size={44} strong />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <SkelBar width="68%" height={16} strong sx={{ mb: 0.75 }} />
                <SkelBar width="42%" height={12} />
              </Box>
              <SkelBar width={68} height={24} radius={999} />
            </Stack>

            {/* Metric row */}
            <Grid container spacing={1.25} sx={{ mb: 2 }}>
              <Grid item xs={6}>
                <Box sx={{ p: 1.25, borderRadius: "10px", bgcolor: PALETTE.surfaceSubtle, border: `1px solid ${PALETTE.borderLight}` }}>
                  <SkelBar width="50%" height={10} sx={{ mb: 0.6 }} />
                  <SkelBar width="72%" height={14} strong />
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box sx={{ p: 1.25, borderRadius: "10px", bgcolor: PALETTE.surfaceSubtle, border: `1px solid ${PALETTE.borderLight}` }}>
                  <SkelBar width="50%" height={10} sx={{ mb: 0.6 }} />
                  <SkelBar width="72%" height={14} strong />
                </Box>
              </Grid>
            </Grid>

            <Divider sx={{ mb: 1.5 }} />

            {/* Footer action row */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <SkelBar width={96} height={12} />
              <SkelBar width={82} height={28} radius={999} />
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    ))}
  </Grid>
);

export const FormCardSkeleton = () => (
  <Paper elevation={0} sx={{ ...cardSx, p: { xs: 2.5, sm: 3.5 } }}>
    <SkelBar width={190} height={22} strong sx={{ mb: 3 }} />
    <Grid container spacing={2.5}>
      {Array.from({ length: 6 }).map((_, idx) => (
        <Grid item xs={12} sm={6} key={idx}>
          <SkelBar width={88} height={12} sx={{ mb: 0.75 }} />
          <SkelBar height={42} radius={12} />
        </Grid>
      ))}
      <Grid item xs={12}>
        <SkelBar width={110} height={12} sx={{ mb: 0.75 }} />
        <SkelBar height={96} radius={12} />
      </Grid>
    </Grid>
    <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 3 }}>
      <SkelBar width={96} height={40} radius={999} />
      <SkelBar width={132} height={40} radius={999} strong />
    </Stack>
  </Paper>
);

/**
 * Full-page skeleton loader matching Sunergy Tech's design system.
 * Variants: "dashboard" | "table" | "cards" | "funnel" | "form" | "reports" | "attendance" | "notifications"
 */
export const PageSkeleton = ({ variant = "table" }) => {
  if (variant === "dashboard") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton />
        <StatsRowSkeleton count={8} />
        <CardGridSkeleton count={3} cols={{ xs: 12, md: 6, lg: 4 }} />
      </Box>
    );
  }

  if (variant === "funnel") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton />
        <StatsRowSkeleton count={4} />
        <Grid container spacing={2.5}>
          <Grid item xs={12} lg={4}>
            <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
              <SkelBar width={130} height={18} strong sx={{ mb: 2 }} />
              <Stack spacing={1.25}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkelBar key={i} height={56} radius={14} />
                ))}
              </Stack>
            </Paper>
          </Grid>
          <Grid item xs={12} lg={8}>
            <TableCardSkeleton rows={5} columns={4} />
          </Grid>
        </Grid>
      </Box>
    );
  }

  if (variant === "form") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton hasActions={false} />
        <FormCardSkeleton />
      </Box>
    );
  }

  if (variant === "cards" || variant === "attendance") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton />
        <StatsRowSkeleton count={4} />
        <FilterBarSkeleton />
        <CardGridSkeleton count={6} cols={{ xs: 12, sm: 6, lg: 4 }} />
      </Box>
    );
  }

  if (variant === "notifications") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton />
        <Paper elevation={0} sx={{ ...cardSx, overflow: "hidden" }}>
          {Array.from({ length: 5 }).map((_, idx) => (
            <React.Fragment key={idx}>
              <Box sx={{ p: 2.5, display: "flex", gap: 2, alignItems: "flex-start" }}>
                <SkelBar width={44} height={44} radius={14} strong />
                <Box sx={{ flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                    <SkelBar width="36%" height={16} strong />
                    <SkelBar width={96} height={12} />
                  </Stack>
                  <SkelBar width="84%" height={13} sx={{ mb: 0.75 }} />
                  <SkelBar width="54%" height={13} />
                </Box>
              </Box>
              {idx < 4 && <Divider />}
            </React.Fragment>
          ))}
        </Paper>
      </Box>
    );
  }

  if (variant === "reports") {
    return (
      <Box sx={{ width: "100%" }}>
        <PageHeaderSkeleton />
        <FilterBarSkeleton />
        <StatsRowSkeleton count={4} />
        <Grid container spacing={2.5}>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
              <SkelBar width={150} height={18} strong sx={{ mb: 2 }} />
              <SkelBar height={240} radius={14} />
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ ...cardSx, p: 2.5 }}>
              <SkelBar width={150} height={18} strong sx={{ mb: 2 }} />
              <SkelBar height={240} radius={14} />
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <PageHeaderSkeleton />
      <StatsRowSkeleton count={4} />
      <FilterBarSkeleton />
      <TableCardSkeleton rows={6} columns={5} />
    </Box>
  );
};

export default PageSkeleton;
