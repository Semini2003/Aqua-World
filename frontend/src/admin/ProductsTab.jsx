import { useEffect, useMemo, useState } from 'react';
import useAdminData from './useAdminData';
import { money, labelFor } from './adminApi';

const LOW_STOCK = 5;

const EMPTY_FORM = {
  name: '',
  categoryId: '',
  price: '',
  productType: 'QUANTITY',
  stockQuantity: '0',
  size: '',
  waterTemp: '',
  phLevel: '',
  careLevel: 'EASY',
  description: '',
  isActive: true,
};

function toForm(product) {
  return {
    name: product.name || '',
    categoryId: String(product.categoryId ?? ''),
    price: String(product.price ?? ''),
    productType: product.productType || 'QUANTITY',
    stockQuantity: String(product.stockQuantity ?? 0),
    size: product.size || '',
    waterTemp: product.waterTemp || '',
    phLevel: product.phLevel || '',
    careLevel: product.careLevel || 'EASY',
    description: product.description || '',
    isActive: product.isActive !== false,
  };
}

function StockCell({ product, onSave }) {
  const [value, setValue] = useState(String(product.stockQuantity));
  const [saving, setSaving] = useState(false);

  // keep the box in step if the product is reloaded
  useEffect(() => {
    setValue(String(product.stockQuantity));
  }, [product.stockQuantity]);

  const changed = value !== String(product.stockQuantity);
  const valid = value !== '' && Number.isInteger(Number(value)) && Number(value) >= 0;

  const save = async () => {
    setSaving(true);
    await onSave(product, Number(value));
    setSaving(false);
  };

  return (
    <div className="adm-stock">
      <input
        className={`adm-input adm-input-small ${product.stockQuantity <= LOW_STOCK ? 'adm-input-warn' : ''}`}
        type="number"
        min="0"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && changed && valid && save()}
      />
      {changed && (
        <button className="adm-btn adm-btn-small" onClick={save} disabled={!valid || saving}>
          {saving ? '...' : 'Save'}
        </button>
      )}
    </div>
  );
}

function ProductForm({ initial, categories, saving, onSave, onClose }) {
  const [form, setForm] = useState(initial);
  const [formError, setFormError] = useState('');

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.name.trim()) return setFormError('Please enter a name.');
    if (!form.categoryId) return setFormError('Please choose a category.');
    if (!(Number(form.price) > 0)) return setFormError('Price must be more than 0.');

    const stock = Number(form.stockQuantity);
    if (form.stockQuantity === '' || !Number.isInteger(stock) || stock < 0) {
      return setFormError('Stock must be a whole number, 0 or more.');
    }

    onSave({
      categoryId: Number(form.categoryId),
      name: form.name.trim(),
      description: form.description,
      price: Number(form.price),
      productType: form.productType,
      stockQuantity: stock,
      size: form.size,
      waterTemp: form.waterTemp,
      phLevel: form.phLevel,
      careLevel: form.careLevel,
      isActive: form.isActive,
    });
  };

  return (
    <div className="adm-modal-backdrop" onMouseDown={onClose}>
      <form
        className="adm-modal"
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h3>{initial === EMPTY_FORM ? 'Add a fish' : 'Edit fish'}</h3>

        <div className="adm-form-grid">
          <label className="adm-field adm-span-2">
            <span>Name</span>
            <input className="adm-input" name="name" value={form.name} onChange={update} maxLength={150} />
          </label>

          <label className="adm-field">
            <span>Category</span>
            <select className="adm-input" name="categoryId" value={form.categoryId} onChange={update}>
              <option value="">Choose...</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>

          <label className="adm-field">
            <span>Sold as</span>
            <select className="adm-input" name="productType" value={form.productType} onChange={update}>
              <option value="QUANTITY">Quantity (sold in numbers)</option>
              <option value="UNIQUE">Unique (one specific fish)</option>
            </select>
          </label>

          <label className="adm-field">
            <span>Price (Rs.)</span>
            <input className="adm-input" name="price" type="number" min="0" step="0.01" value={form.price} onChange={update} />
          </label>

          <label className="adm-field">
            <span>Stock</span>
            <input className="adm-input" name="stockQuantity" type="number" min="0" step="1" value={form.stockQuantity} onChange={update} />
          </label>

          <label className="adm-field">
            <span>Size</span>
            <input className="adm-input" name="size" value={form.size} onChange={update} maxLength={50} placeholder="Small, Medium..." />
          </label>

          <label className="adm-field">
            <span>Care level</span>
            <select className="adm-input" name="careLevel" value={form.careLevel} onChange={update}>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Moderate</option>
              <option value="HARD">Advanced</option>
            </select>
          </label>

          <label className="adm-field">
            <span>Water temperature</span>
            <input className="adm-input" name="waterTemp" value={form.waterTemp} onChange={update} maxLength={50} placeholder="24-28 C" />
          </label>

          <label className="adm-field">
            <span>pH level</span>
            <input className="adm-input" name="phLevel" value={form.phLevel} onChange={update} maxLength={50} placeholder="6.5-7.5" />
          </label>

          <label className="adm-field adm-span-2">
            <span>Description</span>
            <textarea className="adm-input" name="description" rows={3} value={form.description} onChange={update} />
          </label>

          <label className="adm-check adm-span-2">
            <input type="checkbox" name="isActive" checked={form.isActive} onChange={update} />
            <span>Show this fish on the shop</span>
          </label>
        </div>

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

function ProductsTab({ api, notify }) {
  const { data: products, setData, loading, error, reload } = useAdminData(api, '/products');

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {product} = open
  const [saving, setSaving] = useState(false);

  // Category list comes from the public categories endpoint
  useEffect(() => {
    fetch('http://localhost:8080/api/categories')
      .then((response) => (response.ok ? response.json() : []))
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '-';

  const visibleProducts = useMemo(() => {
    if (!products) return [];
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        categoryName(p.categoryId).toLowerCase().includes(term)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, search, categories]);

  const replaceProduct = (updated) => {
    setData((current) => current.map((p) => (p.id === updated.id ? updated : p)));
  };

  const saveProduct = async (payload) => {
    setSaving(true);
    try {
      if (editing.product) {
        const updated = await api(`/products/${editing.product.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        replaceProduct(updated);
        notify(`${updated.name} was updated.`);
      } else {
        const created = await api('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setData((current) => [...current, created]);
        notify(`${created.name} was added.`);
      }
      setEditing(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveStock = async (product, stockQuantity) => {
    try {
      const updated = await api(`/products/${product.id}/stock`, {
        method: 'PUT',
        body: JSON.stringify({ stockQuantity }),
      });
      replaceProduct(updated);
      notify(`${updated.name}: stock is now ${updated.stockQuantity}.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleActive = async (product) => {
    try {
      const updated = await api(`/products/${product.id}/active`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      replaceProduct(updated);
      notify(`${updated.name} is now ${updated.isActive ? 'visible' : 'hidden'} on the shop.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading && !products) return <p className="adm-state">Loading products...</p>;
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
          placeholder="Search by name or category"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button className="adm-btn" onClick={() => setEditing({ product: null })}>
          + Add fish
        </button>
      </div>

      {visibleProducts.length === 0 ? (
        <p className="adm-empty adm-panel">No products found.</p>
      ) : (
        <div className="adm-panel adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Fish</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Care</th>
                <th>Shop</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((product) => (
                <tr key={product.id} className={product.isActive ? '' : 'adm-row-muted'}>
                  <td>
                    <strong>{product.name}</strong>
                    <div className="adm-muted">
                      {product.productType === 'UNIQUE' ? 'Unique fish' : 'Sold by quantity'}
                      {product.size ? ` · ${product.size}` : ''}
                    </div>
                  </td>
                  <td>{categoryName(product.categoryId)}</td>
                  <td>{money(product.price)}</td>
                  <td><StockCell product={product} onSave={saveStock} /></td>
                  <td>{labelFor(product.careLevel)}</td>
                  <td>
                    <button
                      className={`adm-toggle ${product.isActive ? 'adm-toggle-on' : ''}`}
                      onClick={() => toggleActive(product)}
                      title={product.isActive ? 'Click to hide from the shop' : 'Click to show on the shop'}
                    >
                      {product.isActive ? 'Visible' : 'Hidden'}
                    </button>
                  </td>
                  <td>
                    <button className="adm-btn adm-btn-light adm-btn-small" onClick={() => setEditing({ product })}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          initial={editing.product ? toForm(editing.product) : EMPTY_FORM}
          categories={categories}
          saving={saving}
          onSave={saveProduct}
          onClose={() => !saving && setEditing(null)}
        />
      )}
    </div>
  );
}

export default ProductsTab;
