import { Button, Stack, Typography } from "@mui/material";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../auth/AuthContext";

export function AuthControl() {
  const { user, error, login, logout } = useAuth();

  if (user) {
    return (
      <Stack spacing={0.5} sx={{ alignItems: { xs: "flex-start", sm: "flex-end" } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {user.email}
          </Typography>
          <Button size="small" onClick={logout}>
            サインアウト
          </Button>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: { xs: "left", sm: "right" } }}>
          カードの＋/－ボタンで台数を増減できます（ダブルタップでも＋1できます）
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={0.5} sx={{ alignItems: { xs: "flex-start", sm: "flex-end" } }}>
      <Typography variant="caption" color="text.secondary">
        駐車場管理者ログイン
      </Typography>
      <GoogleLogin size="medium" onSuccess={login} onError={() => {}} />
      {error && (
        <Typography variant="caption" color="error" sx={{ maxWidth: 260, textAlign: { xs: "left", sm: "right" } }}>
          {error}
        </Typography>
      )}
    </Stack>
  );
}
