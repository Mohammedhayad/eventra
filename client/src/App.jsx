import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from '@/layouts/AppLayout'
import LegacyShell from '@/layouts/LegacyShell'
import ProtectedRoute from '@/components/ProtectedRoute'
import AdminLayout from '@/components/AdminLayout'
import Discover from '@/pages/Discover'
import EventDetails from '@/pages/EventDetails'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Profile from '@/pages/Profile'
import StudentDashboard from '@/pages/StudentDashboard'
import MyRegistrations from '@/pages/MyRegistrations'
import QRPass from '@/pages/QRPass'
import AdminDashboard from '@/pages/AdminDashboard'
import AdminAnalytics from '@/pages/AdminAnalytics'
import AdminRegistrations from '@/pages/AdminRegistrations'
import AdminUsers from '@/pages/AdminUsers'
import EventForm from '@/pages/EventForm'
import EventCheckIn from '@/pages/EventCheckIn'
import OrganizerDashboard from '@/pages/OrganizerDashboard'
import NotFound from '@/pages/NotFound'
import ClubsPage from '@/pages/ClubsPage'
import ClubDetails from '@/pages/ClubDetails'
import './components/EventCard.css'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<AppLayout />}>
        <Route path="/" element={<Discover />} />
        <Route path="/events" element={<Discover />} />
        <Route path="/clubs" element={<ClubsPage />} />
        <Route path="/clubs/:clubId" element={<ClubDetails />} />

        <Route element={<LegacyShell />}>
          <Route path="/events/:id" element={<EventDetails />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/events/:eventId/checkin" element={<EventCheckIn />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/dashboard" element={<StudentDashboard />} />
            <Route path="/my-registrations" element={<MyRegistrations />} />
            <Route path="/registrations/:id" element={<QRPass />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/analytics" element={<AdminAnalytics />} />
              <Route path="/admin/registrations" element={<AdminRegistrations />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/checkin" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/events/new" element={<EventForm />} />
              <Route path="/admin/events/:id/edit" element={<EventForm />} />
            </Route>
            <Route path="/checkin" element={<Navigate to="/admin" replace />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
            <Route path="/organizer" element={<OrganizerDashboard />} />
            <Route path="/organizer/events/new" element={<EventForm />} />
            <Route path="/organizer/events/:id/edit" element={<EventForm />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App