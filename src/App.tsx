import { Dashboard } from "./Dashboard";
import { LoginForm } from "./auth/LoginForm";
import { useAuth } from "./auth/AuthContext";

function App() {
  const { user } = useAuth();
  return user ? <Dashboard /> : <LoginForm />;
}

export default App;
