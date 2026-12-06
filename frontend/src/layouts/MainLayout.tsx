import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { MobileNav } from '../components/MobileNav';

export const MainLayout: React.FC = () => {
  return (
    <div className="h-screen w-full max-w-full overflow-hidden bg-[#101411] text-[#F5F7F5] flex flex-col font-sans">
      <Navbar />
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
};

