import { Button, Stack, Typography } from "@mui/material";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../auth/AuthContext";

export function AuthControl() {
  const { user, login, logout } = useAuth();

  if (user) {
    return (
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Typography variant="body2" color="text.secondary">
          {user.email}
        </Typography>
        <Button size="small" onClick={logout}>
          サインアウト
        </Button>
      </Stack>
    );
  }

  return <GoogleLogin size="medium" onSuccess={login} onError={() => {}} />;
}
