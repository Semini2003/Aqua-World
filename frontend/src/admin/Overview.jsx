import useAdminData from './useAdminData';
import { money, formatDate, labelFor } from './adminApi';

function Overview({ api, onOpenTab }) {
  const { data, loading, error, reload } = useAdminData(api, '/stats');

  if (loading && !data) return <p className="adm-state">Loading overview...</p>;
  if (error) {
    return (
      <div className="adm-state adm-state-error">
        <p>{error}</p>
        <button className="adm-btn" onClick={reload}>Try again</button>
      </div>
    );
  }

  const statusEntries = Object.entries(data.statusCounts || {});
  const maxCount = Math.max(1, ...statusEntries.map(([, count]) => count));

  const cards = [
    { label: 'Total orders', value: data.totalOrders, tab: 'orders' },
    { label: 'Orders today', value: data.ordersToday, tab: 'orders' },
    { label: 'Pending orders', value: data.pendingOrders, tab: 'orders', highlight: data.pendingOrders > 0 },
    { label: 'Revenue', value: money(data.revenue), note: 'Cancelled orders excluded' },
    { label: 'Customers', value: data.customers, tab: 'customers' },
    { label: 'Active products', value: data.activeProducts, tab: 'products' },
  ];

  return (
    <div className="adm-overview">
      <div className="adm-cards">
        {cards.map((card) => (
          <button
            key={card.label}
            type="button"
            className={`adm-stat ${card.highlight ? 'adm-stat-alert' : ''}`}
            onClick={() => card.tab && onOpenTab(card.tab)}
            disabled={!card.tab}
          >
            <span className="adm-stat-label">{card.label}</span>
            <strong className="adm-stat-value">{card.value}</strong>
            {card.note && <span className="adm-stat-note">{card.note}</span>}
          </button>
        ))}
      </div>

      <div className="adm-grid-2">
        <section className="adm-panel">
          <h3>Orders by status</h3>
          {statusEntries.map(([status, count]) => (
            <div className="adm-bar-row" key={status}>
              <span className="adm-bar-label">{labelFor(status)}</span>
              <div className="adm-bar-track">
                <div
                  className={`adm-bar-fill adm-bar-${status.toLowerCase()}`}
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
              <span className="adm-bar-count">{count}</span>
            </div>
          ))}
        </section>

        <section className="adm-panel">
          <h3>Low stock</h3>
          <p className="adm-muted">Active fish with {data.lowStockLimit} or fewer left.</p>
          {data.lowStock.length === 0 ? (
            <p className="adm-empty">All active fish are well stocked.</p>
          ) : (
            <ul className="adm-list">
              {data.lowStock.map((item) => (
                <li key={item.id}>
                  <span>{item.name}</span>
                  <span className={`adm-pill ${item.stockQuantity === 0 ? 'adm-pill-red' : 'adm-pill-amber'}`}>
                    {item.stockQuantity === 0 ? 'Out of stock' : `${item.stockQuantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h3>Recent orders</h3>
          <button className="adm-link" onClick={() => onOpenTab('orders')}>View all</button>
        </div>
        {data.recentOrders.length === 0 ? (
          <p className="adm-empty">No orders yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.customerName}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{money(order.total)}</td>
                    <td>
                      <span className={`adm-badge adm-badge-${order.orderStatus.toLowerCase()}`}>
                        {labelFor(order.orderStatus)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Overview;
