import React, { useState, useEffect } from 'react';
import { useLocation, Outlet } from 'react-router-dom';
import HeaderBar from './_components/layout/HeaderBar';
import BottomNav from './_components/layout/BottomNav';
import { AppProvider } from './_lib/context';

// Add global styles for the instructor layout
import './layout.css';

export default function InstructorLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu when location changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-primary-50">
        {/* Floating Header */}
        <HeaderBar onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} />
        
        {/* Main Content with padding for header and bottom nav */}
        <main className="flex-1 pt-header pb-bottom-nav md:pb-0">
          {/* Page content */}
          <div className="max-w-screen-lg mx-auto px-4 py-6">
            <Outlet />
          </div>
        </main>
        
        {/* Bottom Navigation */}
        <BottomNav />
      </div>
    </AppProvider>
  );
}
