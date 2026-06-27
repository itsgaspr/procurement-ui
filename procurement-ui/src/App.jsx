import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RoleProvider } from "./context/RoleContext";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import AddQuotation from "./pages/AddQuotation";
import CompareQuotations from "./pages/CompareQoutations";
import DashboardAlerts from "./pages/DashboardAlerts";
import ListOrders from "./pages/ListOrders";
import NewOrder from "./pages/NewOrder";
import OrderDetail from "./pages/OrderDetail";
import QuotationList from "./pages/QuotationList";
import WarehouseItemDetail from "./pages/WarehouseItemDetail";
import WarehouseReceive from "./pages/WarehouseReceive";

export default function App() {
  return (
    <RoleProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/procurement/orders" replace />} />

            <Route path="procurement/orders" element={<ListOrders />} />
            <Route
              path="procurement/orders/new"
              element={
                <ProtectedRoute action="createOrder">
                  <NewOrder />
                </ProtectedRoute>
              }
            />
            <Route
              path="procurement/orders/:id/edit"
              element={
                <ProtectedRoute action="editOrder">
                  <NewOrder />
                </ProtectedRoute>
              }
            />
            <Route path="procurement/orders/:id" element={<OrderDetail />} />
            <Route path="procurement/orders/:id/quotations" element={<QuotationList />} />
            <Route
              path="procurement/orders/:id/quotations/new"
              element={
                <ProtectedRoute action="addQuotation">
                  <AddQuotation />
                </ProtectedRoute>
              }
            />
            <Route
              path="procurement/orders/:id/quotations/select"
              element={
                <ProtectedRoute action="compareQuotations">
                  <CompareQuotations />
                </ProtectedRoute>
              }
            />

            <Route
              path="warehouse"
              element={
                <ProtectedRoute action="warehouseView">
                  <DashboardAlerts />
                </ProtectedRoute>
              }
            />
            <Route
              path="warehouse/receive"
              element={
                <ProtectedRoute action="warehouseReceive">
                  <WarehouseReceive />
                </ProtectedRoute>
              }
            />
            <Route
              path="warehouse/items/:id"
              element={
                <ProtectedRoute action="warehouseView">
                  <WarehouseItemDetail />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </RoleProvider>
  );
}
