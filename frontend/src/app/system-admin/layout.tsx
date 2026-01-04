import React, { useState, useEffect } from 'react';
import { useLocation, Outlet } from 'react-router-dom';
import HeaderBar from './_components/layout/HeaderBar';
import Sidebar from './_components/layout/Sidebar';

// Add global styles for the system admin layout
import './layout.css';

export default function SystemAdminLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu when location changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-primary-50">
      {/* Floating Header */}
      <HeaderBar onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} />
      
      <div className="flex flex-1 pt-header">
        {/* Sidebar */}
        <Sidebar 
          isMobileOpen={isMobileMenuOpen} 
          onMobileClose={() => setIsMobileMenuOpen(false)} 
        />
        
        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-screen-xl mx-auto px-4 py-6 md:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

