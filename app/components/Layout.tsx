"use client";

import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { ROUTES } from '@/lib/routes';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/user", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = res.ok ? await res.json() : null;
        if (!cancelled) {
          setIsAuthenticated(Boolean(data?.user?.email));
        }
      } catch {
        if (!cancelled) {
          setIsAuthenticated(false);
        }
      }
    }

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = async () => {
    try {
      // Clear localStorage completely
      localStorage.removeItem("user");
      localStorage.removeItem("chatUserId");
      localStorage.clear();
      
      // Clear session storage
      sessionStorage.clear();
      
      // Call the logout API to clear server-side session and cookies
      await fetch("/api/auth/logout", { 
        method: "POST",
        credentials: 'include' // Ensure cookies are sent
      });
      
      // Force a hard redirect to login page to clear any cached state
      window.location.href = ROUTES.LOGIN;
    } catch (err) {
      console.error("Logout error:", err);
      // Clear state even if there's an error
      localStorage.clear();
      sessionStorage.clear();
      
      // Force redirect
      window.location.href = ROUTES.LOGIN;
    }
  };

  return (
    <>
      {/* Unified Header handles both authenticated and unauthenticated states */}
      <Header />

      <div className="min-h-[calc(100vh-20px)] bg-[#191919] relative header-spacing">
        {children}

        {/* Logout Button - only show for authenticated users */}
        {isAuthenticated && (
          <button
            onClick={handleLogout}
            className="fixed bottom-8 right-8 px-6 py-3 bg-gradient-to-r from-[#7E0093] to-[#1AADCF] text-white rounded-[10px] font-medium text-[15px] hover:opacity-90 transition-opacity z-40"
          >
            Logout
          </button>
        )}
      </div>

      <Footer />
    </>
  );
};

export default Layout;
