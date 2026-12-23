import React, { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AIChatbot from './components/AIChatbot.jsx';

// Public Pages
import HomePage from './pages/public/HomePage.jsx';
import AboutPage from './pages/public/AboutPage.jsx';
import RoomsPage from './pages/public/RoomsPage.jsx';
import RoomDetailsPage from './pages/public/RoomDetailsPage.jsx';
import SearchPage from './pages/public/SearchPage.jsx';
import ContactPage from './pages/public/ContactPage.jsx';

// Auth Pages
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';

// Customer Pages
import ProfilePage from './pages/customer/ProfilePage.jsx';
import BookingPage from './pages/customer/BookingPage.jsx';
import PaymentPage from './pages/customer/PaymentPage.jsx';
import BookingConfirmationPage from './pages/customer/BookingConfirmationPage.jsx';
import MyBookingsPage from './pages/customer/MyBookingsPage.jsx';
import CancellationPage from './pages/customer/CancellationPage.jsx';
import FeedbackPage from './pages/customer/FeedbackPage.jsx';
import DoorSimulatorPage from './pages/customer/DoorSimulatorPage.jsx';

// Admin Dashboard
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminOverview from './pages/admin/AdminOverview.jsx';
import AdminRooms from './pages/admin/AdminRooms.jsx';
import AdminCustomers from './pages/admin/AdminCustomers.jsx';
import AdminBookings from './pages/admin/AdminBookings.jsx';
import AdminPayments from './pages/admin/AdminPayments.jsx';
import AdminCancellations from './pages/admin/AdminCancellations.jsx';
import AdminFeedback from './pages/admin/AdminFeedback.jsx';
import AdminLocks from './pages/admin/AdminLocks.jsx';
import AdminAccessLogs from './pages/admin/AdminAccessLogs.jsx';
import AdminNotifications from './pages/admin/AdminNotifications.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';

// Phase 2 & 3 Pages
import RoomServicePage from './pages/customer/RoomServicePage.jsx';
import StaffDiningOrders from './pages/shared/StaffDiningOrders.jsx';
import ReceptionistLayout from './pages/receptionist/ReceptionistLayout.jsx';
import ReceptionistOverview from './pages/receptionist/ReceptionistOverview.jsx';
import ReceptionistArrivals from './pages/receptionist/ReceptionistArrivals.jsx';
import ReceptionistGuests from './pages/receptionist/ReceptionistGuests.jsx';
import ReceptionistRooms from './pages/receptionist/ReceptionistRooms.jsx';
import ReceptionistPayments from './pages/receptionist/ReceptionistPayments.jsx';
import ReceptionistAssistance from './pages/receptionist/ReceptionistAssistance.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <AIChatbot />
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <HomePage />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <AboutPage />
            </PublicLayout>
          }
        />
        <Route
          path="/rooms"
          element={
            <PublicLayout>
              <RoomsPage />
            </PublicLayout>
          }
        />
        <Route
          path="/rooms/:id"
          element={
            <PublicLayout>
              <RoomDetailsPage />
            </PublicLayout>
          }
        />
        <Route
          path="/search"
          element={
            <PublicLayout>
              <SearchPage />
            </PublicLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <PublicLayout>
              <ContactPage />
            </PublicLayout>
          }
        />
        <Route
          path="/door-simulator"
          element={
            <PublicLayout>
              <DoorSimulatorPage />
            </PublicLayout>
          }
        />

        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicLayout>
              <LoginPage role="CUSTOMER" />
            </PublicLayout>
          }
        />
        <Route
          path="/admin/login"
          element={
            <PublicLayout>
              <LoginPage role="ADMIN" />
            </PublicLayout>
          }
        />
        <Route
          path="/receptionist/login"
          element={
            <PublicLayout>
              <LoginPage role="RECEPTIONIST" />
            </PublicLayout>
          }
        />
        <Route
          path="/register"
          element={
            <PublicLayout>
              <RegisterPage />
            </PublicLayout>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicLayout>
              <ForgotPasswordPage />
            </PublicLayout>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PublicLayout>
              <ResetPasswordPage />
            </PublicLayout>
          }
        />

        {/* Customer Protected Routes */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN', 'RECEPTIONIST']}>
              <PublicLayout>
                <ProfilePage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/book/:roomId"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
              <PublicLayout>
                <BookingPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/:bookingId"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
              <PublicLayout>
                <PaymentPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/booking-confirmation/:bookingId"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN', 'RECEPTIONIST']}>
              <PublicLayout>
                <BookingConfirmationPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
              <PublicLayout>
                <MyBookingsPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/cancel-booking/:bookingId"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
              <PublicLayout>
                <CancellationPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/feedback"
          element={
            <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
              <PublicLayout>
                <FeedbackPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />

        {/* Phase 3: In-Room Dining / Room Service */}
        <Route
          path="/room-service"
          element={
            <PublicLayout>
              <RoomServicePage />
            </PublicLayout>
          }
        />

        {/* Phase 2: Receptionist Portal (Protected) */}
        <Route
          path="/receptionist"
          element={
            <ProtectedRoute roles={['RECEPTIONIST', 'ADMIN']}>
              <ReceptionistLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ReceptionistOverview />} />
          <Route path="arrivals" element={<ReceptionistArrivals />} />
          <Route path="guests" element={<ReceptionistGuests />} />
          <Route path="rooms" element={<ReceptionistRooms />} />
          <Route path="payments" element={<ReceptionistPayments />} />
          <Route path="assistance" element={<ReceptionistAssistance />} />
          <Route path="dining-orders" element={<StaffDiningOrders />} />
        </Route>

        {/* Admin Dashboard (Protected) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="rooms" element={<AdminRooms />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="cancellations" element={<AdminCancellations />} />
          <Route path="locks" element={<AdminLocks />} />
          <Route path="access-logs" element={<AdminAccessLogs />} />
          <Route path="dining-orders" element={<StaffDiningOrders />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>

        {/* Fallback */}
        <Route
          path="*"
          element={
            <PublicLayout>
              <div className="min-h-[70vh] pt-32 text-center px-5 bg-royal-cream">
                <p className="eyebrow">404</p>
                <h1 className="text-4xl font-light text-royal-green mt-2">Page Not Found</h1>
                <div className="gold-divider-center my-5" />
                <a href="/" className="btn-gold">
                  Return to Grand Royal
                </a>
              </div>
            </PublicLayout>
          }
        />
      </Routes>
    </>
  );
}
