import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/auth/Login";
import Kasir from "./pages/employee/Kasir";
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import StockManagement from "./pages/owner/StockManagement";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import TransactionHistory from "./pages/employee/TransactionHistory";
import Closing from "./pages/employee/Closing";
import ClosingApproval from "./pages/owner/ClosingApproval";
import Transactions from "./pages/owner/Transactions";
import ProductManagement from "./pages/owner/ProductManagement";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/kasir"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="employee">
                <Kasir />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="owner">
                <OwnerDashboard />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner/stocks"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="owner">
                <StockManagement />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />

        <Route
          path="/kasir/history"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="employee">
                <TransactionHistory />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/kasir/closing"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="employee">
                <Closing />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner/closing-approval"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="owner">
                <ClosingApproval />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

          <Route
          path="/owner/transactions"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="owner">
                <Transactions />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner/products"
          element={
            <ProtectedRoute>
              <RoleRoute allowRole="owner">
                <ProductManagement />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;