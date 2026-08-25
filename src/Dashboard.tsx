import { Alert, Box, CircularProgress, Container, Stack, Typography } from "@mui/material";
import { api } from "./api/client";
import { AuthControl } from "./components/AuthControl";
import { CampusMap } from "./components/CampusMap";
import { ParkingLotTile } from "./components/ParkingLotTile";
import { usePolling } from "./hooks/usePolling";

const POLL_INTERVAL_MS = 5000;

export function Dashboard() {
  const parkingLots = usePolling(api.listParkingLots, POLL_INTERVAL_MS);

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <Container maxWidth="md" sx={{ pt: { xs: 3, sm: 6 }, pb: { xs: 2, sm: 3 }, flexShrink: 0 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ justifyContent: "space-between", alignItems: { sm: "flex-start" }, mb: { xs: 2, sm: 3 } }}
        >
          <Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
              Tracking-Parking 駐車場管理者
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              5秒ごとに自動更新されます
            </Typography>
          </Box>
          <AuthControl />
        </Stack>

        <CampusMap parkingLots={parkingLots.data ?? []} />
      </Container>

      <Box sx={{ flex: 1, overflowY: "auto" }}>
        <Container maxWidth="md" sx={{ pb: { xs: 3, sm: 6 } }}>
          {parkingLots.error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {parkingLots.error}
            </Alert>
          )}

          {parkingLots.loading && !parkingLots.data ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
              {parkingLots.data?.map((lot) => (
                <ParkingLotTile key={lot.id} lot={lot} onAdjusted={parkingLots.refresh} />
              ))}
              {parkingLots.data?.length === 0 && (
                <Typography color="text.secondary">登録済みの駐車場がありません</Typography>
              )}
            </Stack>
          )}
        </Container>
      </Box>
    </Box>
  );
}
