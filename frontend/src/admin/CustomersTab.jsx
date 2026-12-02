import { useMemo, useState } from 'react';
import useAdminData from './useAdminData';
import { money, formatDate, labelFor } from './adminApi';

const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_OK = /^[0-9+()\- ]{7,20}$/;

function EditCustomerForm({ customer, saving, onSave, onClose }) {
  const [form, setForm] = useState({
    fullName: customer.fullName || '',
    email: customer.email || '',
    phone: customer.phone || '',
  });
  const [formError, setFormError] = useState('');

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = (event) => {
    event.preventDefault();
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName) return setFormError('Name is required.');
    if (!EMAIL_OK.test(email)) return setFormError('Please enter a valid email address.');
    if (phone && !PHONE_OK.test(phone)) {
      return setFormError('Phone number can only have digits, spaces, + ( ) and -.');
    }
    setFormError('');
    onSave({ fullName, email, phone });
  };

  return (
    <div className="adm-modal-backdrop" onMouseDown={onClose}>
      <form
        className="adm-modal adm-modal-narrow"
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h3>Edit customer</h3>

        <label className="adm-field">
          <span>Full name</span>
          <input className="adm-input" name="fullName" value={form.fullName} onChange={update} maxLength={100} />
        </label>
        <label className="adm-field">
          <span>Email</span>
          <input className="adm-input" name="email" type="email" value={form.email} onChange={update} maxLength={150} />
        </label>
        <label className="adm-field">
          <span>Phone</span>
          <input className="adm-input" name="phone" value={form.phone} onChange={update} maxLength={20} />
        </label>

        {formError && <p className="adm-form-error">{formError}</p>}

        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-light" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="adm-btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CustomerDetails({ api, customerId, onClose }) {
  const { data, loading, error } = useAdminData(api, `/customers/${customerId}`);

  return (
    <div className="adm-modal-backdrop" onMouseDown={onClose}>
      <div className="adm-modal adm-modal-wide" onMouseDown={(event) => event.stopPropagation()}>
        {loading && !data && <p className="adm-state">Loading customer...</p>}
        {error && <p className="adm-form-error">{error}</p>}

        {data && (
          <>
            <h3>{data.customer.fullName}</h3>
            <div className="adm-details-info">
              <p>{data.customer.email}</p>
              <p>{data.customer.phone || 'No phone number'}</p>
              <p className="adm-muted">
                Joined {formatDate(data.customer.joinedAt)} · {data.customer.ordersCount} orders ·{' '}
                {money(data.customer.totalSpent)} spent
              </p>
            </div>

            <h4 className="adm-sub">Saved addresses</h4>
            {data.addresses.length === 0 ? (
              <p className="adm-muted">No saved addresses.</p>
            ) : (
              <ul className="adm-list">
                {data.addresses.map((address) => (
                  <li key={address.id}>
                    <span>
                      {address.fullName}, {address.addressLine}, {address.city}
                      {address.postalCode ? ` ${address.postalCode}` : ''}
                    </span>
                    <span className="adm-muted">{address.province}</span>
                  </li>
                ))}
              </ul>
            )}

            <h4 className="adm-sub">Orders</h4>
            {data.orders.length === 0 ? (
              <p className="adm-muted">This customer has not ordered yet.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table adm-table-small">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders.map((order) => (
                      <tr key={order.id}>
                        <td>#{order.id}</td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>{order.items.map((item) => `${item.productName} x${item.quantity}`).join(', ')}</td>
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
          </>
        )}

        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-light" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function CustomersTab({ api, notify }) {
  const { data: customers, setData, loading, error, reload } = useAdminData(api, '/customers');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const visibleCustomers = useMemo(() => {
    if (!customers) return [];
    const term = search.trim().toLowerCase();
    if (!term) return customers;

    return customers.filter((customer) =>
      [customer.fullName, customer.email, customer.phone]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(term))
    );
  }, [customers, search]);

  const saveCustomer = async (payload) => {
    setSaving(true);
    try {
      const updated = await api(`/customers/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setData((current) => current.map((c) => (c.id === updated.id ? updated : c)));
      notify(`${updated.fullName} was updated.`);
      setEditing(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = async (customer) => {
    const ok = window.confirm(
      `Delete ${customer.fullName}? Their account and saved addresses will be removed. This can't be undone.`
    );
    if (!ok) return;

    try {
      await api(`/customers/${customer.id}`, { method: 'DELETE' });
      setData((current) => current.filter((c) => c.id !== customer.id));
      notify(`${customer.fullName} was deleted.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading && !customers) return <p className="adm-state">Loading customers...</p>;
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
          placeholder="Search by name, email or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <span className="adm-muted">{visibleCustomers.length} customers</span>
      </div>

      {visibleCustomers.length === 0 ? (
        <p className="adm-empty adm-panel">No customers found.</p>
      ) : (
        <div className="adm-panel adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Joined</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th>Last order</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td><strong>{customer.fullName}</strong></td>
                  <td>{customer.email}</td>
                  <td>{customer.phone || '-'}</td>
                  <td>{formatDate(customer.joinedAt)}</td>
                  <td>{customer.ordersCount}</td>
                  <td>{money(customer.totalSpent)}</td>
                  <td>{formatDate(customer.lastOrderAt)}</td>
                  <td className="adm-actions">
                    <button className="adm-btn adm-btn-light adm-btn-small" onClick={() => setViewingId(customer.id)}>
                      View
                    </button>
                    <button className="adm-btn adm-btn-light adm-btn-small" onClick={() => setEditing(customer)}>
                      Edit
                    </button>
                    <button
                      className="adm-btn adm-btn-danger adm-btn-small"
                      onClick={() => deleteCustomer(customer)}
                      disabled={customer.ordersCount > 0}
                      title={customer.ordersCount > 0
                        ? 'Customers with orders are kept for your sales records'
                        : 'Delete this customer'}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditCustomerForm
          customer={editing}
          saving={saving}
          onSave={saveCustomer}
          onClose={() => !saving && setEditing(null)}
        />
      )}

      {viewingId && (
        <CustomerDetails api={api} customerId={viewingId} onClose={() => setViewingId(null)} />
      )}
    </div>
  );
}

export default CustomersTab;
