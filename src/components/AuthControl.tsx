import { Button, Stack, Typography } from "@mui/material";
import { useAuth } from "../auth/AuthContext";

// Only ever rendered from Dashboard, which itself only mounts once signed in
// (see App.tsx's Gate) — so `user` is always set here.
export function AuthControl() {
  const { user, logout } = useAuth();
  if (!user) return null;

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
