import { useState } from 'react';
import useAdminData from './useAdminData';
import { money } from './adminApi';

function ZoneRow({ zone, onSave }) {
  const [fee, setFee] = useState(String(zone.deliveryFee));
  const [active, setActive] = useState(zone.isActive !== false);
  const [saving, setSaving] = useState(false);

  const feeNumber = Number(fee);
  const validFee = fee !== '' && feeNumber >= 0;
  const changed =
    feeNumber !== Number(zone.deliveryFee) || active !== (zone.isActive !== false);

  const save = async () => {
    setSaving(true);
    await onSave(zone, { deliveryFee: feeNumber, isActive: active });
    setSaving(false);
  };

  return (
    <tr className={active ? '' : 'adm-row-muted'}>
      <td><strong>{zone.province}</strong></td>
      <td>{money(zone.deliveryFee)}</td>
      <td>
        <input
          className="adm-input adm-input-small"
          type="number"
          min="0"
          step="0.01"
          value={fee}
          onChange={(event) => setFee(event.target.value)}
        />
      </td>
      <td>
        <label className="adm-check">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          <span>{active ? 'Delivering' : 'Paused'}</span>
        </label>
      </td>
      <td>
        <button
          className="adm-btn adm-btn-small"
          onClick={save}
          disabled={!changed || !validFee || saving}
        >
          {saving ? '...' : 'Save'}
        </button>
      </td>
    </tr>
  );
}

function DeliveryTab({ api, notify }) {
  const { data: zones, setData, loading, error, reload } = useAdminData(api, '/delivery-zones');

  const saveZone = async (zone, changes) => {
    try {
      const updated = await api(`/delivery-zones/${zone.id}`, {
        method: 'PUT',
        body: JSON.stringify(changes),
      });
      setData((current) => current.map((z) => (z.id === updated.id ? updated : z)));
      notify(`${updated.province} delivery fee is now ${money(updated.deliveryFee)}.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading && !zones) return <p className="adm-state">Loading delivery zones...</p>;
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
      <p className="adm-muted adm-intro">
        Delivery fee for each province. Change the fee, then press Save on that row.
      </p>

      {zones.length === 0 ? (
        <p className="adm-empty adm-panel">No delivery zones found.</p>
      ) : (
        <div className="adm-panel adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Province</th>
                <th>Current fee</th>
                <th>New fee (Rs.)</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {zones.map((zone) => (
                <ZoneRow
                  key={`${zone.id}-${zone.deliveryFee}-${zone.isActive}`}
                  zone={zone}
                  onSave={saveZone}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default DeliveryTab;
