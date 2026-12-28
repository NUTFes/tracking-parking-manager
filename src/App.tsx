import { Box, CircularProgress } from "@mui/material";
import { Dashboard } from "./Dashboard";
import { LoginForm } from "./auth/LoginForm";
import { useAuth } from "./auth/AuthContext";

function App() {
  const { user, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  return user ? <Dashboard /> : <LoginForm />;
}

export default App;
