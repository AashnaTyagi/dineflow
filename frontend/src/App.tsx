import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { CashierPage } from './pages/cashier/CashierPage';
import { KitchenPage } from './pages/kitchen/KitchenPage';
import { ManagerPage } from './pages/manager/ManagerPage';
import { FeedbackPage } from './pages/owner/FeedbackPage';
import { InventoryPage } from './pages/owner/InventoryPage';
import { MenuManagePage } from './pages/owner/MenuManagePage';
import { OwnerPage } from './pages/owner/OwnerPage';
import { ReportsPage } from './pages/owner/ReportsPage';
import { ReservationsPage } from './pages/owner/ReservationsPage';
import { LandingPage } from './pages/public/LandingPage';
import { QrMenuPage } from './pages/public/QrMenuPage';
import { ReservePage } from './pages/public/ReservePage';
import { WaiterPage } from './pages/waiter/WaiterPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3200,
              style: {
                borderRadius: '12px',
                background: '#022C22',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 500,
              },
            }}
          />
          <Routes>
            {/* Public pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/register" element={<Navigate to="/signup" replace />} />
            <Route path="/menu/:tableId" element={<QrMenuPage />} />
            <Route path="/reserve/:restaurantSlug" element={<ReservePage />} />

            {/* Owner routes */}
            <Route path="/owner" element={<ProtectedRoute allowedRoles={['owner']}><OwnerPage /></ProtectedRoute>} />
            <Route path="/owner/inventory" element={<ProtectedRoute allowedRoles={['owner', 'manager']}><InventoryPage /></ProtectedRoute>} />
            <Route path="/owner/menu" element={<ProtectedRoute allowedRoles={['owner', 'manager']}><MenuManagePage /></ProtectedRoute>} />
            <Route path="/owner/reservations" element={<ProtectedRoute allowedRoles={['owner', 'manager', 'waiter']}><ReservationsPage /></ProtectedRoute>} />
            <Route path="/owner/feedback" element={<ProtectedRoute allowedRoles={['owner', 'manager']}><FeedbackPage /></ProtectedRoute>} />
            <Route path="/owner/reports" element={<ProtectedRoute allowedRoles={['owner', 'manager']}><ReportsPage /></ProtectedRoute>} />

            {/* Role dashboards */}
            <Route path="/manager" element={<ProtectedRoute allowedRoles={['manager', 'owner']}><ManagerPage /></ProtectedRoute>} />
            <Route path="/waiter" element={<ProtectedRoute allowedRoles={['waiter', 'manager', 'owner']}><WaiterPage /></ProtectedRoute>} />
            <Route path="/kitchen" element={<ProtectedRoute allowedRoles={['chef', 'manager', 'owner']}><KitchenPage /></ProtectedRoute>} />
            <Route path="/cashier" element={<ProtectedRoute allowedRoles={['cashier', 'manager', 'owner']}><CashierPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
