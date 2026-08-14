import { Alert, Box, Card, CardContent, Chip, IconButton, LinearProgress, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import type { ParkingLot } from "../api/types";
import { useParkingLotAdjust } from "../hooks/useParkingLotAdjust";
import { useParkingLotAvailability } from "../hooks/useParkingLotAvailability";

type Props = {
  lot: ParkingLot;
  onAdjusted: () => void;
};

const adjustButtonSx = {
  width: 48,
  height: 48,
  border: 1,
  borderColor: "divider",
  bgcolor: "action.hover",
} as const;

export function ParkingLotTile({ lot, onAdjusted }: Props) {
  const { hasCapacity, ratio, color, isFull, overCount } = useParkingLotAvailability(lot);
  const { canAdjust, pending, error, adjust } = useParkingLotAdjust(lot.id, onAdjusted);

  return (
    <Card
      variant="outlined"
      onDoubleClick={canAdjust && !pending ? () => adjust(1) : undefined}
      sx={{
        width: { xs: "100%", sm: 260 },
        borderRadius: 3,
        cursor: canAdjust ? "pointer" : "default",
        userSelect: canAdjust ? "none" : "auto",
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 600, lineHeight: 1.4 }}>
            {lot.name}
          </Typography>
          {canAdjust && (
            <Stack direction="row" spacing={1} onDoubleClick={(e) => e.stopPropagation()}>
              <IconButton
                disabled={pending}
                onClick={() => adjust(-1)}
                aria-label={`${lot.name}を1台減らす`}
                sx={adjustButtonSx}
              >
                <RemoveIcon />
              </IconButton>
              <IconButton
                disabled={pending}
                onClick={() => adjust(1)}
                aria-label={`${lot.name}を1台増やす`}
                sx={adjustButtonSx}
              >
                <AddIcon />
              </IconButton>
            </Stack>
          )}
        </Stack>

        {hasCapacity ? (
          <>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75, mt: 1.5, flexWrap: "wrap" }}>
              <Typography variant="h3" color={`${color}.main`} sx={{ fontWeight: 700 }}>
                {lot.current_count}
              </Typography>
              <Typography variant="h5" color="text.secondary" sx={{ fontWeight: 600 }}>
                / {lot.capacity}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                台
              </Typography>
              {isFull && (
                <Chip
                  label={overCount > 0 ? `満車＋${overCount}` : "満車"}
                  color="error"
                  variant="outlined"
                  size="small"
                />
              )}
            </Box>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, ratio * 100)}
              color={color}
              aria-label={`${lot.name}の駐車状況`}
              sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
            />
            {lot.has_device && (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                システム集計: {lot.system_count} 台
              </Typography>
            )}
          </>
        ) : (
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 1.5 }}>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              {lot.current_count}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              台 駐車中
            </Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 1.5 }}>
            {error}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
