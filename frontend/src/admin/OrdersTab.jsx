import { useMemo, useState } from 'react';
import useAdminData from './useAdminData';
import {
  money,
  formatDate,
  labelFor,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from './adminApi';

const FINAL_STATUSES = ['CANCELLED', 'DELIVERED'];

function OrdersTab({ api, notify }) {
  const { data: orders, setData, loading, error, reload } = useAdminData(api, '/orders');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const visibleOrders = useMemo(() => {
    if (!orders) return [];
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.orderStatus !== statusFilter) return false;
      if (!term) return true;

      return [`#${order.id}`, String(order.id), order.customerName, order.customerEmail, order.customerPhone]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(term));
    });
  }, [orders, statusFilter, search]);

  const replaceOrder = (updated) => {
    setData((current) => current.map((order) => (order.id === updated.id ? updated : order)));
  };

  const changeStatus = async (order, status) => {
    if (status === order.orderStatus) return;

    if (status === 'CANCELLED') {
      const ok = window.confirm(
        `Cancel order #${order.id}? The fish will go back into stock and this can't be undone.`
      );
      if (!ok) return;
    }

    setBusyId(order.id);
    try {
      const updated = await api(`/orders/${order.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      replaceOrder(updated);
      notify(`Order #${order.id} is now ${labelFor(status).toLowerCase()}.`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const changePayment = async (order, status) => {
    if (status === order.paymentStatus) return;

    setBusyId(order.id);
    try {
      const updated = await api(`/orders/${order.id}/payment-status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      replaceOrder(updated);
      notify(`Payment for order #${order.id} marked ${labelFor(status).toLowerCase()}.`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !orders) return <p className="adm-state">Loading orders...</p>;
  if (error) {
    return (
      <div className="adm-state adm-state-error">
        <p>{error}</p>
        <button className="adm-btn" onClick={reload}>Try again</button>
      </div>
    );
  }

  return (
    <div>
      <div className="adm-toolbar">
        <input
          className="adm-input adm-search"
          type="search"
          placeholder="Search by order number, name, email or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          className="adm-input"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="ALL">All statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>{labelFor(status)}</option>
          ))}
        </select>

        <button className="adm-btn adm-btn-light" onClick={reload} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {visibleOrders.length === 0 ? (
        <p className="adm-empty adm-panel">No orders match your filters.</p>
      ) : (
        <div className="adm-panel adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((order) => {
                const isOpen = openId === order.id;
                const isFinal = FINAL_STATUSES.includes(order.orderStatus);
                const isBusy = busyId === order.id;

                return [
                  <tr
                    key={order.id}
                    className={`adm-row-click ${isOpen ? 'adm-row-open' : ''}`}
                    onClick={() => setOpenId(isOpen ? null : order.id)}
                  >
                    <td><strong>#{order.id}</strong></td>
                    <td>{order.customerName}</td>
                    <td>{formatDate(order.createdAt)}</td>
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
                  </tr>,

                  isOpen && (
                    <tr key={`${order.id}-details`} className="adm-details-row">
                      <td colSpan={6}>
                        <div className="adm-details">
                          <div className="adm-details-info">
                            <h4>Delivery</h4>
                            <p>{order.customerName}</p>
                            {order.customerPhone && <p>{order.customerPhone}</p>}
                            {order.customerEmail && <p>{order.customerEmail}</p>}
                            <p className="adm-muted">{order.deliveryAddress}</p>
                            <p className="adm-muted">{order.province}</p>
                          </div>

                          <div className="adm-details-items">
                            <h4>Items</h4>
                            {order.items.length === 0 ? (
                              <p className="adm-muted">No items found for this order.</p>
                            ) : (
                              <table className="adm-table adm-table-small">
                                <thead>
                                  <tr>
                                    <th>Fish</th>
                                    <th>Qty</th>
                                    <th>Unit price</th>
                                    <th>Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {order.items.map((item, index) => (
                                    <tr key={`${item.productId}-${index}`}>
                                      <td>{item.productName}</td>
                                      <td>{item.quantity}</td>
                                      <td>{money(item.unitPrice)}</td>
                                      <td>{money(item.subtotal)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}

                            <div className="adm-totals">
                              <span>Subtotal</span><span>{money(order.subtotal)}</span>
                              <span>Delivery</span><span>{money(order.deliveryFee)}</span>
                              <strong>Total</strong><strong>{money(order.total)}</strong>
                            </div>
                          </div>

                          <div className="adm-details-actions">
                            <h4>Update</h4>

                            <label className="adm-field">
                              <span>Order status</span>
                              <select
                                className="adm-input"
                                value={order.orderStatus}
                                disabled={isBusy || isFinal}
                                onChange={(event) => changeStatus(order, event.target.value)}
                              >
                                {ORDER_STATUSES.map((status) => (
                                  <option key={status} value={status}>{labelFor(status)}</option>
                                ))}
                              </select>
                            </label>
                            {isFinal && (
                              <p className="adm-muted">
                                A {order.orderStatus.toLowerCase()} order can't be changed.
                              </p>
                            )}

                            <label className="adm-field">
                              <span>Payment status</span>
                              <select
                                className="adm-input"
                                value={order.paymentStatus}
                                disabled={isBusy || order.orderStatus === 'CANCELLED'}
                                onChange={(event) => changePayment(order, event.target.value)}
                              >
                                {PAYMENT_STATUSES.map((status) => (
                                  <option key={status} value={status}>{labelFor(status)}</option>
                                ))}
                              </select>
                            </label>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default OrdersTab;
