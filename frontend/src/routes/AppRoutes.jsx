import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout'
import PublicLayout from '../layouts/PublicLayout'
import ProtectedRoute from '../components/ProtectedRoute'

const LandingPage = lazy(() => import('../pages/LandingPage'))
const LoginPage = lazy(() => import('../pages/AuthPages').then(module => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('../pages/AuthPages').then(module => ({ default: module.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('../pages/AuthPages').then(module => ({ default: module.ForgotPasswordPage })))
const ProfilePage = lazy(() => import('../pages/AuthPages').then(module => ({ default: module.ProfilePage })))
const CustomerDashboard = lazy(() => import('../pages/Dashboards').then(module => ({ default: module.CustomerDashboard })))
const SellerDashboard = lazy(() => import('../pages/Dashboards').then(module => ({ default: module.SellerDashboard })))
const InspectorDashboard = lazy(() => import('../pages/Dashboards').then(module => ({ default: module.InspectorDashboard })))
const AdminDashboard = lazy(() => import('../pages/Dashboards').then(module => ({ default: module.AdminDashboard })))
const AIVerificationPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.AIVerificationPage })))
const AppealsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.AppealsPage })))
const AuditLogsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.AuditLogsPage })))
const InspectionPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.InspectionPage })))
const NotificationsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.NotificationsPage })))
const OrdersPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.OrdersPage })))
const ProductsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.ProductsPage })))
const ReportsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.ReportsPage })))
const ReturnsPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.ReturnsPage })))
const UserManagementPage = lazy(() => import('../pages/OperationsPages').then(module => ({ default: module.UserManagementPage })))

const loading = (
  <div className="flex min-h-64 items-center justify-center text-sm font-medium text-slate-500">
    Loading FairReturn...
  </div>
)


export default function AppRoutes() {
  return (
    <Suspense fallback={loading}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']} />}><Route index element={<CustomerDashboard />} /></Route>
            <Route path="/seller" element={<ProtectedRoute allowedRoles={['seller']} />}><Route index element={<SellerDashboard />} /></Route>
            <Route path="/inspector" element={<ProtectedRoute allowedRoles={['inspector']} />}><Route index element={<InspectorDashboard />} /></Route>
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} />}><Route index element={<AdminDashboard />} /></Route>
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']} />}><Route index element={<UserManagementPage />} /></Route>
            <Route path="/products" element={<ProtectedRoute allowedRoles={['customer', 'seller', 'admin']} />}><Route index element={<ProductsPage />} /></Route>
            <Route path="/orders" element={<ProtectedRoute allowedRoles={['customer', 'seller', 'admin']} />}><Route index element={<OrdersPage />} /></Route>
            <Route path="/returns" element={<ProtectedRoute allowedRoles={['customer', 'seller', 'inspector', 'admin']} />}><Route index element={<ReturnsPage />} /></Route>
            <Route path="/verification" element={<ProtectedRoute allowedRoles={['seller', 'inspector', 'admin']} />}><Route index element={<AIVerificationPage />} /></Route>
            <Route path="/ai-verification" element={<ProtectedRoute allowedRoles={['seller', 'inspector', 'admin']} />}><Route index element={<AIVerificationPage />} /></Route>
            <Route path="/inspection" element={<ProtectedRoute allowedRoles={['inspector', 'admin']} />}><Route index element={<InspectionPage />} /></Route>
            <Route path="/appeals" element={<ProtectedRoute allowedRoles={['customer', 'seller', 'admin']} />}><Route index element={<AppealsPage />} /></Route>
            <Route path="/notifications" element={<ProtectedRoute allowedRoles={['customer', 'seller', 'inspector', 'admin']} />}><Route index element={<NotificationsPage />} /></Route>
            <Route path="/audit" element={<ProtectedRoute allowedRoles={['admin']} />}><Route index element={<AuditLogsPage />} /></Route>
            <Route path="/reports" element={<ProtectedRoute allowedRoles={['seller', 'admin']} />}><Route index element={<ReportsPage />} /></Route>
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
