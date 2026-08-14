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

export function ParkingLotTile({ lot, onAdjusted }: Props) {
  const { hasCapacity, available, ratio, color, isFull } = useParkingLotAvailability(lot);
  const { canAdjust, pending, error, adjust } = useParkingLotAdjust(lot.id, onAdjusted);

  return (
    <Card variant="outlined" sx={{ width: { xs: "100%", sm: 220 }, borderRadius: 3 }}>
      <CardContent>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 600, lineHeight: 1.4 }}>
            {lot.name}
          </Typography>
          {canAdjust && (
            <Stack direction="row" spacing={0.5}>
              <IconButton size="small" disabled={pending} onClick={() => adjust(-1)} aria-label={`${lot.name}を1台減らす`}>
                <RemoveIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" disabled={pending} onClick={() => adjust(1)} aria-label={`${lot.name}を1台増やす`}>
                <AddIcon fontSize="small" />
              </IconButton>
            </Stack>
          )}
        </Stack>

        {hasCapacity ? (
          <>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 1.5 }}>
              <Typography variant="h3" color={`${color}.main`} sx={{ fontWeight: 700 }}>
                {available}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                台 空き
              </Typography>
              {isFull && <Chip label="満車" color="error" variant="outlined" size="small" />}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              定員 {lot.capacity} 台中
            </Typography>
            <LinearProgress
              variant="determinate"
              value={ratio * 100}
              color={color}
              aria-label={`${lot.name}の空き状況`}
              sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
            />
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
