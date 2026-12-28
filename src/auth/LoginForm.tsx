import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import type { CredentialResponse } from "@react-oauth/google";
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import { useAuth } from "./AuthContext";
import { keycloakLogin } from "./keycloak";
import type { KeycloakLogin } from "./keycloak";

function KeycloakSignIn({ keycloak }: { keycloak: KeycloakLogin }) {
  return (
    <>
      <Button variant="contained" onClick={() => keycloak.login()}>
        サインイン
      </Button>
      {/* Signed in to Keycloak, but with an account this app refuses: signing
          in again would only come back with the same one. */}
      {keycloak.isLoggedIn() && (
        <Button size="small" onClick={() => keycloak.logout()}>
          別のアカウントを使う
        </Button>
      )}
    </>
  );
}

export function LoginForm() {
  const { error, login } = useAuth();
  // Separate from AuthContext's `error`: that one covers a credential Google
  // DID return (wrong email format, etc.); this covers the widget itself
  // never producing a credential at all (network issue, popup blocked...).
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleSuccess = (credential: CredentialResponse) => {
    setGoogleError(null);
    login(credential);
  };

  const handleError = () => {
    setGoogleError("Googleサインインに失敗しました");
  };

  const displayedError = googleError ?? error;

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
            {keycloakLogin ? (
              <KeycloakSignIn keycloak={keycloakLogin} />
            ) : (
              <GoogleLogin onSuccess={handleSuccess} onError={handleError} />
            )}
            {displayedError && <Alert severity="error">{displayedError}</Alert>}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
