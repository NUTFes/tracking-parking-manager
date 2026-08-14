import { GoogleLogin } from "@react-oauth/google";
import { Alert, Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { useAuth } from "./AuthContext";

export function LoginForm() {
  const { error, login } = useAuth();

  return (
    <Box sx={{ maxWidth: 360, mx: "auto", mt: 12, px: 2 }}>
      <Typography variant="h5" align="center" sx={{ fontWeight: 700, mb: 3 }}>
        Tracking-Parking 駐車場管理者
      </Typography>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary" align="center">
              実行委員のGoogleアカウントでサインインしてください
            </Typography>
            <GoogleLogin onSuccess={login} onError={() => {}} />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
