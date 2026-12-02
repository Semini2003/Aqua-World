import { useCallback, useEffect, useRef, useState } from 'react';
import './AdminDashboard.css';

import { adminFetch } from './adminApi';
import Overview from './Overview';
import OrdersTab from './OrdersTab';
import ProductsTab from './ProductsTab';
import CustomersTab from './CustomersTab';
import DeliveryTab from './DeliveryTab';
import ReportsTab from './ReportsTab';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'orders', label: 'Orders', icon: '🧾' },
  { id: 'products', label: 'Fish & Stock', icon: '🐠' },
  { id: 'customers', label: 'Customers', icon: '👥' },
  { id: 'delivery', label: 'Delivery', icon: '🚚' },
  { id: 'reports', label: 'Daily Report', icon: '📈' },
];

function AdminDashboard({ currentUser, onExit, onLogout }) {
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const token = currentUser?.token;

  // Keep the latest logout handler without making `api` change every render
  const logoutRef = useRef(onLogout);
  useEffect(() => {
    logoutRef.current = onLogout;
  }, [onLogout]);

  // Every tab sends its requests through this function.
  // If the server says the admin token is no longer valid, log out.
  const api = useCallback(
    async (path, options) => {
      try {
        return await adminFetch(token, path, options);
      } catch (error) {
        if (error.auth) {
          logoutRef.current();
        }
        throw error;
      }
    },
    [token]
  );

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLogout = async () => {
    try {
      await adminFetch(token, '/logout', { method: 'POST' });
    } catch {
      // logging out locally is enough if this fails
    }
    onLogout();
  };

  if (!token) {
    return (
      <div className="adm-shell adm-shell-center">
        <div className="adm-panel adm-login-needed">
          <h2>Please log in again</h2>
          <p className="adm-muted">Your admin session was not found.</p>
          <button className="adm-btn" onClick={onLogout}>Back to login</button>
        </div>
      </div>
    );
  }

  const currentTab = TABS.find((item) => item.id === tab);

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          Aqua<span>World</span>
          <small>Admin</small>
        </div>

        <nav className="adm-nav">
          {TABS.map((item) => (
            <button
              key={item.id}
              className={`adm-nav-item ${tab === item.id ? 'adm-nav-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          <button className="adm-nav-item" onClick={onExit}>
            <span aria-hidden="true">🏠</span>
            Back to shop
          </button>
          <button className="adm-nav-item" onClick={handleLogout}>
            <span aria-hidden="true">🚪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="adm-main">
        <header className="adm-header">
          <h1>{currentTab.label}</h1>
          <span className="adm-admin-name">
            Signed in as <strong>{currentUser.fullName}</strong>
          </span>
        </header>

        {tab === 'overview' && <Overview api={api} onOpenTab={setTab} />}
        {tab === 'orders' && <OrdersTab api={api} notify={notify} />}
        {tab === 'products' && <ProductsTab api={api} notify={notify} />}
        {tab === 'customers' && <CustomersTab api={api} notify={notify} />}
        {tab === 'delivery' && <DeliveryTab api={api} notify={notify} />}
        {tab === 'reports' && <ReportsTab api={api} />}
      </main>

      {toast && (
        <div key={toast.id} className={`adm-toast adm-toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
