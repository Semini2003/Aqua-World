import { useState } from 'react';
import useAdminData from './useAdminData';
import { money, formatDate, labelFor } from './adminApi';

// yyyy-MM-dd in the browser's own time zone (toISOString would shift the day)
function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function shiftDate(value, days) {
  const [year, month, day] = value.split('-').map(Number);
  return toInputDate(new Date(year, month - 1, day + days));
}

function prettyDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-LK', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(report) {
  const rows = [
    ['AquaWorld daily sales report'],
    ['Date', report.date],
    [],
    ['Orders placed', report.totalOrders],
    ['Cancelled orders', report.cancelledOrders],
    ['Sales (Rs)', report.sales],
    ['Fish total (Rs)', report.itemsTotal],
    ['Delivery fees (Rs)', report.deliveryFees],
    ['Paid (Rs)', report.paidAmount],
    ['Not yet paid (Rs)', report.unpaidAmount],
    ['Fish sold', report.fishSold],
    ['New customers', report.newCustomers],
    [],
    ['Fish sold'],
    ['Fish', 'Quantity', 'Revenue (Rs)'],
    ...report.itemsSold.map((i) => [i.productName, i.quantity, i.revenue]),
    [],
    ['Orders'],
    ['Order', 'Time', 'Customer', 'Province', 'Total (Rs)', 'Payment method', 'Payment status', 'Order status'],
    ...report.orders.map((o) => [
      o.id, formatDate(o.createdAt), o.customerName, o.province,
      o.total, o.paymentMethod, o.paymentStatus, o.orderStatus,
    ]),
  ];

  const text = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  // The BOM makes Excel open it with the right encoding
  const blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `aquaworld-daily-report-${report.date}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function changeNote(current, previous) {
  const now = Number(current);
  const before = Number(previous);
  if (before === 0 && now === 0) return 'Same as the day before';
  if (before === 0) return 'Nothing the day before';
  const percent = Math.round(((now - before) / before) * 100);
  if (percent === 0) return 'Same as the day before';
  return `${percent > 0 ? '+' : ''}${percent}% vs the day before`;
}

function ReportsTab({ api }) {
  const today = toInputDate(new Date());
  const [date, setDate] = useState(today);
  const { data: report, loading, error, reload } = useAdminData(
    api,
    `/reports/daily?date=${date}`
  );

  const goTo = (value) => {
    if (value && value <= today) setDate(value);
  };

  const statusEntries = report ? Object.entries(report.statusCounts) : [];

  return (
    <div className="adm-report">
      <div className="adm-toolbar adm-no-print">
        <button className="adm-btn adm-btn-light" onClick={() => goTo(shiftDate(date, -1))}>
          ◀ Previous day
        </button>
        <input
          className="adm-input"
          type="date"
          value={date}
          max={today}
          onChange={(event) => goTo(event.target.value)}
        />
        <button
          className="adm-btn adm-btn-light"
          onClick={() => goTo(shiftDate(date, 1))}
          disabled={date >= today}
        >
          Next day ▶
        </button>
        <button className="adm-btn adm-btn-light" onClick={() => setDate(today)} disabled={date === today}>
          Today
        </button>
        <span className="adm-toolbar-spacer" />
        <button className="adm-btn adm-btn-light" onClick={reload} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
        <button className="adm-btn adm-btn-light" onClick={() => report && downloadCsv(report)} disabled={!report}>
          Download CSV
        </button>
        <button className="adm-btn" onClick={() => window.print()} disabled={!report}>
          Print / Save as PDF
        </button>
      </div>

      {error && (
        <div className="adm-state adm-state-error">
          <p>{error}</p>
          <button className="adm-btn" onClick={reload}>Try again</button>
        </div>
      )}

      {!report && !error && <p className="adm-state">Loading report...</p>}

      {report && !error && (
        <>
          <div className="adm-report-head">
            <h2>AquaWorld — Daily sales report</h2>
            <p>{prettyDate(report.date)}</p>
            <p className="adm-muted">Generated {formatDate(report.generatedAt)}</p>
          </div>

          <div className="adm-cards">
            <div className="adm-stat">
              <span className="adm-stat-label">Orders placed</span>
              <strong className="adm-stat-value">{report.totalOrders}</strong>
              <span className="adm-stat-note">{report.cancelledOrders} cancelled</span>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">Sales</span>
              <strong className="adm-stat-value">{money(report.sales)}</strong>
              <span className="adm-stat-note">{changeNote(report.sales, report.previousDaySales)}</span>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">Fish sold</span>
              <strong className="adm-stat-value">{report.fishSold}</strong>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">New customers</span>
              <strong className="adm-stat-value">{report.newCustomers}</strong>
            </div>
          </div>

          <div className="adm-grid-2">
            <section className="adm-panel">
              <h3>Money</h3>
              <div className="adm-totals adm-totals-wide">
                <span>Fish total</span><span>{money(report.itemsTotal)}</span>
                <span>Delivery fees</span><span>{money(report.deliveryFees)}</span>
                <strong>Sales</strong><strong>{money(report.sales)}</strong>
                <span>Paid</span><span>{money(report.paidAmount)}</span>
                <span>Not yet paid</span><span>{money(report.unpaidAmount)}</span>
              </div>
              <p className="adm-muted adm-note">Cancelled orders are not counted in sales.</p>
            </section>

            <section className="adm-panel">
              <h3>Orders by status</h3>
              <ul className="adm-list">
                {statusEntries.map(([status, count]) => (
                  <li key={status}>
                    <span className={`adm-badge adm-badge-${status.toLowerCase()}`}>{labelFor(status)}</span>
                    <strong>{count}</strong>
                  </li>
                ))}
              </ul>
              {report.pendingOrdersNow > 0 && (
                <p className="adm-muted adm-note adm-no-print">
                  {report.pendingOrdersNow} order{report.pendingOrdersNow === 1 ? ' is' : 's are'} still
                  pending in total — check the Orders tab.
                </p>
              )}
            </section>
          </div>

          <div className="adm-grid-2">
            <section className="adm-panel">
              <h3>Payment method</h3>
              {report.byPaymentMethod.length === 0 ? (
                <p className="adm-empty">No sales this day.</p>
              ) : (
                <ul className="adm-list">
                  {report.byPaymentMethod.map((row) => (
                    <li key={row.method}>
                      <span>{row.method} · {row.orders} order{row.orders === 1 ? '' : 's'}</span>
                      <strong>{money(row.amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="adm-panel">
              <h3>By province</h3>
              {report.byProvince.length === 0 ? (
                <p className="adm-empty">No sales this day.</p>
              ) : (
                <ul className="adm-list">
                  {report.byProvince.map((row) => (
                    <li key={row.province}>
                      <span>{row.province} · {row.orders} order{row.orders === 1 ? '' : 's'}</span>
                      <strong>{money(row.amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="adm-panel adm-section">
            <h3>Fish sold</h3>
            {report.itemsSold.length === 0 ? (
              <p className="adm-empty">No fish sold this day.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table adm-table-small">
                  <thead>
                    <tr><th>Fish</th><th>Quantity</th><th>Revenue</th></tr>
                  </thead>
                  <tbody>
                    {report.itemsSold.map((item) => (
                      <tr key={item.productId}>
                        <td>{item.productName}</td>
                        <td>{item.quantity}</td>
                        <td>{money(item.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="adm-panel adm-section">
            <h3>Orders of the day</h3>
            {report.orders.length === 0 ? (
              <p className="adm-empty">No orders were placed on this day.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table adm-table-small">
                  <thead>
                    <tr>
                      <th>Order</th><th>Time</th><th>Customer</th><th>Province</th>
                      <th>Total</th><th>Payment</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.orders.map((order) => (
                      <tr key={order.id}>
                        <td>#{order.id}</td>
                        <td>{new Date(order.createdAt).toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td>{order.customerName}</td>
                        <td>{order.province}</td>
                        <td>{money(order.total)}</td>
                        <td>
                          {order.paymentMethod || '-'}{' '}
                          <span className={`adm-badge adm-badge-pay-${order.paymentStatus.toLowerCase()}`}>
                            {labelFor(order.paymentStatus)}
                          </span>
                        </td>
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

          {report.lowStock.length > 0 && (
            <section className="adm-panel adm-section">
              <h3>Low stock right now</h3>
              <ul className="adm-list">
                {report.lowStock.map((item) => (
                  <li key={item.id}>
                    <span>{item.name}</span>
                    <span className={`adm-pill ${item.stockQuantity === 0 ? 'adm-pill-red' : 'adm-pill-amber'}`}>
                      {item.stockQuantity === 0 ? 'Out of stock' : `${item.stockQuantity} left`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default ReportsTab;
