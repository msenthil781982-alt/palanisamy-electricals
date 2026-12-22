import React, { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import api from '../services/api';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get('/stock/alerts');
      setAlertCount(res.data?.data?.totalAlerts || 0);
    } catch {
      // Non-blocking badge refresh
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const handler = () => fetchAlerts();
    window.addEventListener('pe:inventory-changed', handler);
    return () => window.removeEventListener('pe:inventory-changed', handler);
  }, [fetchAlerts]);

  return (
    <div className="min-h-screen flex circuit-grid">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        alertCount={alertCount}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMenuClick={() => setSidebarOpen(true)} alertCount={alertCount} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet context={{ refreshAlerts: fetchAlerts }} />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;

