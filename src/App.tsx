import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/Login'
import OAuth2Callback from './pages/OAuth2Callback'
import ActivatePage from './pages/Activate'
import ResetPasswordPage from './pages/ResetPassword'
import DashboardPage from './pages/Dashboard'
import LeaveRequestsPage from './pages/LeaveRequests'
import CreateLeaveRequestPage from './pages/CreateLeaveRequestPage'
import ProfilePage from './pages/Profile'
import AdminUsersPage from './pages/AdminUsers'
import ManagerDashboard from './pages/ManagerDashboard'
import DepartmentsPage from './pages/hr/DepartmentsPage'
import LeaveTypesPage from './pages/hr/LeaveTypesPage'
import PublicHolidaysPage from './pages/hr/PublicHolidaysPage'
import AccountingReportPage from './pages/reports/AccountingReportPage'
import SprintOverlapPage from './pages/reports/SprintOverlapPage'
import SprintManagementPage from './pages/manager/SprintManagementPage'
import MainLayout from './components/layout/MainLayout'
import ProtectedRoute from './routes/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/oauth2/callback" element={<OAuth2Callback />} />
        <Route path="/activate/:inviteToken" element={<ActivatePage />} />
        <Route path="/activate" element={<ActivatePage />} />
        <Route path="/activate-account" element={<ActivatePage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/leave-requests" element={<LeaveRequestsPage />} />
          <Route path="/my-leaves" element={<LeaveRequestsPage />} /> {/* Email link alias */}
          <Route path="/create-leave-request" element={<CreateLeaveRequestPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={["HR"]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager/dashboard"
            element={
              <ProtectedRoute allowedRoles={['MANAGER', 'HR', 'CEO']}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager/sprints"
            element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <SprintManagementPage />
              </ProtectedRoute>
            }
          />
          {/* HR Routes */}
          <Route
            path="/hr/departments"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <DepartmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/leave-types"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <LeaveTypesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/public-holidays"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <PublicHolidaysPage />
              </ProtectedRoute>
            }
          />
          {/* Report Routes */}
          <Route
            path="/reports/accounting"
            element={
              <ProtectedRoute allowedRoles={['ACCOUNTING']}>
                <AccountingReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/sprint-overlap"
            element={
              <ProtectedRoute allowedRoles={['HR', 'MANAGER', 'CEO']}>
                <SprintOverlapPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
