import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Panel from "./pages/Panel.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Sell from "./pages/Sell.jsx";
import TodaySales from "./pages/TodaySales.jsx";
import Products from "./pages/Products.jsx";
import Return from "./pages/Return.jsx";
import Customers from "./pages/Customers.jsx";
import Debts from "./pages/Debts.jsx";
import Profit from "./pages/Profit.jsx";
import Arenda from "./pages/Arenda.jsx";
import AiAnalyst from "./pages/AiAnalyst.jsx";
import BranchControl from "./pages/BranchControl.jsx";
import Settings from "./pages/Settings.jsx";
import SuperAdmin from "./pages/SuperAdmin.jsx";

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot">Yuklanmoqda…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role === "superadmin" && user.role !== "superadmin") return <Navigate to="/panel" replace />;
  if (role !== "superadmin" && user.role === "superadmin") return <Navigate to="/superadmin" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/superadmin"
        element={
          <Protected role="superadmin">
            <SuperAdmin />
          </Protected>
        }
      />
      <Route
        path="/panel"
        element={
          <Protected>
            <Panel />
          </Protected>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="sell" element={<Sell />} />
        <Route path="today" element={<TodaySales />} />
        <Route path="products" element={<Products />} />
        <Route path="return" element={<Return />} />
        <Route path="customers" element={<Customers />} />
        <Route path="debts" element={<Debts />} />
        <Route path="profit" element={<Profit />} />
        <Route path="arenda" element={<Arenda />} />
        <Route path="ai" element={<AiAnalyst />} />
        <Route path="branches" element={<BranchControl />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
