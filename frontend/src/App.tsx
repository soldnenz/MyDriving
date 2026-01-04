import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import ruRU from 'antd/locale/ru_RU'
import kkKZ from 'antd/locale/kk_KZ'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { HomePage } from './pages/HomePage'
import { AuthPage } from './pages/AuthPage'
import { CriticalErrorPage } from './pages/CriticalErrorPage'
import { LanguageProvider, useLanguage } from './contexts/LanguageContext'
import { AlertProvider } from './contexts/AlertContext'
import { lazy, Suspense } from 'react'
import { Loader } from './components/ui/Loader'

// Lazy load the cursant app components
const CursantLayout = lazy(() => import('./app/cursant/layout'))
const CursantHomePage = lazy(() => import('./app/cursant/page'))
const CursantBookPage = lazy(() => import('./app/cursant/book/page'))
const CursantHistoryPage = lazy(() => import('./app/cursant/history/page'))
const CursantProfilePage = lazy(() => import('./app/cursant/profile/page'))
const PaymentPage = lazy(() => import('./app/cursant/payment/page'))

// Lazy load the instructor app components
const InstructorLayout = lazy(() => import('./app/instructor/layout'))
const InstructorHomePage = lazy(() => import('./app/instructor/page'))
const InstructorSchedulePage = lazy(() => import('./app/instructor/schedule/page'))
const InstructorRequestsPage = lazy(() => import('./app/instructor/requests/page'))
const InstructorSessionsPage = lazy(() => import('./app/instructor/sessions/page'))
const InstructorAvailabilityPage = lazy(() => import('./app/instructor/availability/page'))
const InstructorPricingPage = lazy(() => import('./app/instructor/pricing/page'))
const InstructorProfilePage = lazy(() => import('./app/instructor/profile/page'))

// Lazy load the system admin app components
const SystemAdminLayout = lazy(() => import('./app/system-admin/layout'))
const SystemAdminDashboardPage = lazy(() => import('./app/system-admin/page'))
const SystemAdminSchoolsPage = lazy(() => import('./app/system-admin/schools/page'))
const SystemAdminCitiesPage = lazy(() => import('./app/system-admin/cities/page'))
const SystemAdminLocationsPage = lazy(() => import('./app/system-admin/locations/page'))
const SystemAdminAdminsPage = lazy(() => import('./app/system-admin/admins/page'))
const SystemAdminProfilePage = lazy(() => import('./app/system-admin/profile/page'))

function AppContent() {
  const { currentLanguage } = useLanguage()
  const antdLocale = currentLanguage === 'kz' ? kkKZ : ruRU

  console.log('[App] Render - currentLanguage:', currentLanguage, 'antdLocale:', currentLanguage === 'kz' ? 'kkKZ' : 'ruRU')

  return (
    <ConfigProvider 
      locale={antdLocale}
      theme={{
        token: {
          colorPrimary: '#3B82F6',
          borderRadius: 8,
          fontFamily: "'Inter', system-ui, sans-serif",
        },
      }}
    >
      <Router>
        <div className="min-h-screen flex flex-col bg-white">
          {/* Show Header only on main pages (not in app sections) */}
          <Routes>
            <Route path="/cursant/*" element={null} />
            <Route path="/instructor/*" element={null} />
            <Route path="/system-admin/*" element={null} />
            <Route path="*" element={<Header />} />
          </Routes>

          <main className="flex-1">
            <Routes>
              {/* Main routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/error" element={<CriticalErrorPage />} />
              
              {/* Cursant app routes */}
              <Route 
                path="/cursant/*" 
                element={
                  <Suspense fallback={<Loader fullScreen showText />}>
                    <CursantLayout />
                  </Suspense>
                }
              >
                <Route index element={<CursantHomePage />} />
                <Route path="book" element={<CursantBookPage />} />
                <Route path="payment" element={<PaymentPage />} />
                <Route path="history" element={<CursantHistoryPage />} />
                <Route path="profile" element={<CursantProfilePage />} />
              </Route>
              
              {/* Instructor app routes */}
              <Route 
                path="/instructor/*" 
                element={
                  <Suspense fallback={<Loader fullScreen showText />}>
                    <InstructorLayout />
                  </Suspense>
                }
              >
                <Route index element={<InstructorHomePage />} />
                <Route path="schedule" element={<InstructorSchedulePage />} />
                <Route path="requests" element={<InstructorRequestsPage />} />
                <Route path="sessions" element={<InstructorSessionsPage />} />
                <Route path="availability" element={<InstructorAvailabilityPage />} />
                <Route path="pricing" element={<InstructorPricingPage />} />
                <Route path="profile" element={<InstructorProfilePage />} />
              </Route>
              
              {/* System Admin app routes */}
              <Route 
                path="/system-admin/*" 
                element={
                  <Suspense fallback={<Loader fullScreen showText />}>
                    <SystemAdminLayout />
                  </Suspense>
                }
              >
                <Route index element={<SystemAdminDashboardPage />} />
                <Route path="schools" element={<SystemAdminSchoolsPage />} />
                <Route path="cities" element={<SystemAdminCitiesPage />} />
                <Route path="locations" element={<SystemAdminLocationsPage />} />
                <Route path="admins" element={<SystemAdminAdminsPage />} />
                <Route path="profile" element={<SystemAdminProfilePage />} />
              </Route>
              
              {/* Redirects for convenience */}
              <Route path="/app" element={<Navigate to="/cursant" replace />} />
              <Route path="/instructor-app" element={<Navigate to="/instructor" replace />} />
            </Routes>
          </main>
          
          {/* Show Footer only on main pages (not in app sections) */}
          <Routes>
            <Route path="/cursant/*" element={null} />
            <Route path="/instructor/*" element={null} />
            <Route path="/system-admin/*" element={null} />
            <Route path="*" element={<Footer />} />
          </Routes>
        </div>
      </Router>
    </ConfigProvider>
  )
}

function App() {
  return (
    <LanguageProvider>
      <AlertProvider>
        <AppContent />
      </AlertProvider>
    </LanguageProvider>
  )
}

export default App