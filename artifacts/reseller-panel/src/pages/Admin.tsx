import { useState, useEffect } from "react";
import { AdminLogin } from "./admin/AdminLogin";
import { AdminDashboard } from "./admin/AdminDashboard";

interface AdminInfo {
  id: number;
  username: string;
  name: string;
}

export function Admin() {
  const [token, setToken] = useState<string | null>(null);
  const [adminInfo, setAdminInfo] = useState<AdminInfo | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const savedToken = sessionStorage.getItem("admin_token");
    const savedInfo  = sessionStorage.getItem("admin_info");
    if (savedToken && savedInfo) {
      try {
        setToken(savedToken);
        setAdminInfo(JSON.parse(savedInfo));
      } catch {}
    }
    setIsChecking(false);
  }, []);

  const handleLogin = (newToken: string, admin: AdminInfo) => {
    setToken(newToken);
    setAdminInfo(admin);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_info");
    setToken(null);
    setAdminInfo(null);
  };

  if (isChecking) return null;

  return token && adminInfo ? (
    <AdminDashboard token={token} adminInfo={adminInfo} onLogout={handleLogout} />
  ) : (
    <AdminLogin onLogin={handleLogin} />
  );
}
