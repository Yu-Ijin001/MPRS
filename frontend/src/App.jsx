import React, { useState, useCallback, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ResortDataProvider, useResortData } from './context/ResortDataContext.jsx';
import { ToastContainer } from './components/common/ToastContainer.jsx';
import { DigitalReceiptModal } from './components/common/DigitalReceiptModal.jsx';
import { AuthModal } from './components/common/AuthModal.jsx';
import {
  FAQsModal,
  TermsModal,
  StatusTrackerModal,
  GalleryLightboxModal,
  LogoutConfirmModal
} from './components/common/InfoModals.jsx';
import { ChatbotWidget } from './components/common/ChatbotWidget.jsx';
import { CustomerNavbar } from './components/customer/CustomerNavbar.jsx';
import { CustomerFooter } from './components/customer/CustomerFooter.jsx';
import { HomeView } from './components/customer/views/HomeView.jsx';
import { BookingWizard } from './components/customer/booking-wizard/BookingWizard.jsx';
import { MyReservationsView } from './components/customer/views/MyReservationsView.jsx';
import { CustomerPaymentsView } from './components/customer/views/CustomerPaymentsView.jsx';
import { CustomerProfileView } from './components/customer/views/CustomerProfileView.jsx';
import { AdminSidebar } from './components/admin/AdminSidebar.jsx';
import { ReservationDetailModal } from './components/admin/modals/ReservationDetailModal.jsx';
import { WalkInBookingModal } from './components/admin/modals/WalkInBookingModal.jsx';
import { DashboardView } from './components/admin/views/DashboardView.jsx';
import { ReservationsView } from './components/admin/views/ReservationsView.jsx';
import { CalendarView } from './components/admin/views/CalendarView.jsx';
import { CustomersView } from './components/admin/views/CustomersView.jsx';
import { PaymentsAndReceiptsView } from './components/admin/views/PaymentsAndReceiptsView.jsx';
import { NotificationsAndReportsView } from './components/admin/views/NotificationsAndReportsView.jsx';
import { FacilitiesAndSettingsView } from './components/admin/views/FacilitiesAndSettingsView.jsx';

function MainPortalContent({ portal, setPortal, onShowToast }) {
  const { currentUser, isAdmin, openAuthModal, logoutModalOpen, cancelLogout, logout } = useAuth();
  const { reservations } = useResortData();

  // Customer tab: 'home' | 'book' | 'reservations' | 'payments' | 'profile'
  const [customerTab, setCustomerTab] = useState('home');

  // Admin section: 'dashboard' | 'reservations' | 'calendar' | 'customers' | 'payments' | 'receipts' | 'notifications' | 'reports' | 'facilities' | 'settings'
  const [adminSection, setAdminSection] = useState('dashboard');

  // Shared modals
  const [receiptReservation, setReceiptReservation] = useState(null);
  const [detailReservation, setDetailReservation] = useState(null);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInInitialDate, setWalkInInitialDate] = useState('');
  const [faqsOpen, setFaqsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [statusTrackerOpen, setStatusTrackerOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [lightbox, setLightbox] = useState({ isOpen: false, images: [], index: 0 });

  useEffect(() => {
    if (isAdmin && portal !== 'admin') {
      setPortal('admin');
    }
  }, [isAdmin]);

  const handleOpenLightbox = useCallback((images, index = 0) => {
    setLightbox({ isOpen: true, images, index });
  }, []);

  const handleSwitchToAdmin = useCallback(() => {
    if (!isAdmin) {
      openAuthModal('login');
      return;
    }
    setPortal('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isAdmin, openAuthModal, setPortal]);

  const handleOpenWalkIn = useCallback((dateStr = '') => {
    setWalkInInitialDate(dateStr || '');
    setWalkInOpen(true);
  }, []);

  return (
    <>
      {portal === 'admin' && isAdmin ? (
        <div className="admin-layout" style={{ display: 'flex', minHeight: '100vh' }}>
          <AdminSidebar
            activeSection={adminSection}
            onSelectSection={(sec) => {
              setAdminSection(sec);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSwitchToCustomer={() => {
              setPortal('customer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <main className="admin-main" style={{ flex: 1, padding: '24px 28px', background: '#f1f5f9', overflowY: 'auto' }}>
            {adminSection === 'dashboard' && (
              <DashboardView
                onSelectSection={setAdminSection}
                onOpenWalkIn={handleOpenWalkIn}
                onSelectReservation={setDetailReservation}
              />
            )}
            {adminSection === 'reservations' && (
              <ReservationsView
                onSelectReservation={setDetailReservation}
                onOpenWalkIn={() => handleOpenWalkIn('')}
              />
            )}
            {adminSection === 'calendar' && (
              <CalendarView
                onOpenWalkIn={handleOpenWalkIn}
                onSelectReservation={setDetailReservation}
              />
            )}
            {adminSection === 'customers' && (
              <CustomersView onViewReceipt={setReceiptReservation} />
            )}
            {adminSection === 'payments' && (
              <PaymentsAndReceiptsView mode="payments" onViewReceipt={setReceiptReservation} />
            )}
            {adminSection === 'receipts' && (
              <PaymentsAndReceiptsView mode="receipts" onViewReceipt={setReceiptReservation} />
            )}
            {adminSection === 'notifications' && (
              <NotificationsAndReportsView mode="notifications" />
            )}
            {adminSection === 'reports' && (
              <NotificationsAndReportsView mode="reports" />
            )}
            {adminSection === 'facilities' && (
              <FacilitiesAndSettingsView mode="facilities" />
            )}
            {adminSection === 'settings' && (
              <FacilitiesAndSettingsView mode="settings" />
            )}
          </main>
        </div>
      ) : (
        <div className="customer-portal-wrapper">
          <CustomerNavbar
            activeTab={customerTab}
            onNavigate={(t) => {
              setCustomerTab(t);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSwitchToAdmin={handleSwitchToAdmin}
            onOpenStatusTracker={() => setStatusTrackerOpen(true)}
          />

          <main className="container" style={{ paddingTop: 28, paddingBottom: 40, minHeight: '72vh' }}>
            {customerTab === 'home' && (
              <HomeView
                onStartBooking={() => {
                  setCustomerTab('book');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNavigate={(t) => {
                  setCustomerTab(t);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenLightbox={handleOpenLightbox}
                onOpenStatusTracker={() => setStatusTrackerOpen(true)}
              />
            )}

            {customerTab === 'book' && (
              <BookingWizard
                onViewReceipt={setReceiptReservation}
                onGoToMyReservations={() => setCustomerTab('reservations')}
                onShowToast={onShowToast}
                onOpenTerms={() => setTermsOpen(true)}
              />
            )}

            {customerTab === 'reservations' && (
              <MyReservationsView
                onStartBooking={() => setCustomerTab('book')}
                onViewReceipt={setReceiptReservation}
                onShowToast={onShowToast}
              />
            )}

            {customerTab === 'payments' && (
              <CustomerPaymentsView
                onStartBooking={() => setCustomerTab('book')}
                onViewReceipt={setReceiptReservation}
              />
            )}

            {customerTab === 'profile' && (
              <CustomerProfileView onShowToast={onShowToast} />
            )}
          </main>

          <CustomerFooter
            onNavigate={(t) => {
              setCustomerTab(t);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenFAQs={() => setFaqsOpen(true)}
            onOpenTerms={() => setTermsOpen(true)}
            onOpenStatusTracker={() => setStatusTrackerOpen(true)}
            onOpenChatbot={() => setChatbotOpen(true)}
          />
        </div>
      )}

      {/* Global Modals */}
      <AuthModal />
      <DigitalReceiptModal
        reservation={receiptReservation}
        onClose={() => setReceiptReservation(null)}
      />
      <ReservationDetailModal
        reservation={detailReservation}
        onClose={() => setDetailReservation(null)}
        onViewReceipt={(r) => {
          setDetailReservation(null);
          setReceiptReservation(r);
        }}
        onOpenLightbox={handleOpenLightbox}
      />
      <WalkInBookingModal
        isOpen={walkInOpen}
        initialDate={walkInInitialDate}
        onClose={() => setWalkInOpen(false)}
        onShowToast={onShowToast}
      />
      <FAQsModal
        isOpen={faqsOpen}
        onClose={() => setFaqsOpen(false)}
        onBookNow={() => {
          setPortal('customer');
          setCustomerTab('book');
        }}
      />
      <TermsModal
        isOpen={termsOpen}
        onClose={() => setTermsOpen(false)}
      />
      <StatusTrackerModal
        isOpen={statusTrackerOpen}
        onClose={() => setStatusTrackerOpen(false)}
        reservations={reservations}
        onViewReceipt={setReceiptReservation}
      />
      <GalleryLightboxModal
        lightbox={lightbox}
        onClose={() => setLightbox({ isOpen: false, images: [], index: 0 })}
        onNavigate={(nextIdx) => setLightbox((prev) => ({ ...prev, index: nextIdx }))}
      />
      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        user={currentUser}
        onCancel={cancelLogout}
        onConfirm={logout}
      />

      {/* Floating Concierge & Live Admin Chat Widget */}
      <ChatbotWidget
        isOpen={chatbotOpen}
        onToggle={setChatbotOpen}
        onNavigateCustomerTab={(tab) => {
          setPortal('customer');
          setCustomerTab(tab);
        }}
        onOpenStatusTracker={() => setStatusTrackerOpen(true)}
        portal={portal}
      />
    </>
  );
}

export function App() {
  const [toasts, setToasts] = useState([]);
  const [portal, setPortal] = useState('customer');

  const showToast = useCallback((message, icon = '✅') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, icon }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <AuthProvider onShowToast={showToast} onPortalChange={setPortal}>
      <ResortDataProvider onShowToast={showToast}>
        <MainPortalContent portal={portal} setPortal={setPortal} onShowToast={showToast} />
        <ToastContainer toasts={toasts} />
      </ResortDataProvider>
    </AuthProvider>
  );
}

window.App = App;
export default App;
