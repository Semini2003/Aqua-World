
import { useState } from 'react';
import './Checkout.css';

function Checkout({
  cartItems,
  onBack,
  onPlaceOrder,
  currentUser,
  isPlacingOrder,
  checkoutError
}) {
  const [formData, setFormData] = useState({
    fullName: currentUser?.fullName || '',
    email: currentUser?.email || '',
    phone: '',
    deliveryAddress: '',
    city: '',
    province: 'Western Province',
    paymentMethod: 'CARD'
  });

  const total = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onPlaceOrder(formData);
  };

  return (
    <div className="checkout-page">

      <button className="checkout-back-button" onClick={onBack}>
        ← Back to Cart
      </button>

      <div className="checkout-heading">
        <p>COMPLETE YOUR PURCHASE</p>
        <h1>Checkout</h1>
        <span>Please enter your delivery details below.</span>
      </div>

      <div className="checkout-container">

        <form className="checkout-form" onSubmit={handleSubmit}>

          <h2>Delivery Information</h2>

          <div className="checkout-input-group">
            <label>Full Name</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="checkout-input-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="checkout-input-group">
            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              pattern="[0-9]{10}"
              title="Enter a 10-digit phone number"
              required
            />
          </div>

          <div className="checkout-input-group">
            <label>Delivery Address</label>
            <textarea
              name="deliveryAddress"
              value={formData.deliveryAddress}
              onChange={handleChange}
              placeholder="Enter your complete delivery address"
              rows="4"
              required
            />
          </div>

          <div className="checkout-input-group">
            <label>City</label>
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={handleChange}
              placeholder="Enter your city"
              required
            />
          </div>

          <div className="checkout-input-group">
            <label>Province</label>
            <input
              type="text"
              name="province"
              value={formData.province}
              onChange={handleChange}
              placeholder="Enter your province"
              required
            />
          </div>

          {/* PAYMENT METHOD */}

          <div className="payment-method-section">
            <h2>Payment Method</h2>
            <p className="payment-subtitle">
              Choose how you would like to pay.
            </p>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="CARD"
                checked={formData.paymentMethod === 'CARD'}
                onChange={handleChange}
              />
              <span>
                <strong>Card Payment</strong>
                <small>Pay using your debit or credit card.</small>
              </span>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                checked={formData.paymentMethod === 'COD'}
                onChange={handleChange}
              />
              <span>
                <strong>Cash on Delivery</strong>
                <small>Pay when your fish is delivered.</small>
              </span>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="PRE_ORDER"
                checked={formData.paymentMethod === 'PRE_ORDER'}
                onChange={handleChange}
              />
              <span>
                <strong>Free Pre-order</strong>
                <small>
                  Reserve your fish now. No advance payment required.
                </small>
              </span>
            </label>
          </div>

          {checkoutError && (
            <p className="checkout-error">{checkoutError}</p>
          )}

          <button
            type="submit"
            className="place-order-button"
            disabled={isPlacingOrder}
          >
            {isPlacingOrder ? 'Placing Order...' : 'Place Order →'}
          </button>

        </form>

        <div className="order-summary">

          <h2>Order Summary</h2>

          {cartItems.map((item) => (
            <div className="summary-item" key={item.id}>
              <img src={item.image} alt={item.name} />

              <div>
                <h4>{item.name}</h4>
                <p>Quantity: {item.quantity}</p>
                <strong>
                  Rs. {(Number(item.price) * item.quantity).toLocaleString()}
                </strong>
              </div>
            </div>
          ))}

          <div className="summary-total">
            <span>Total Amount</span>
            <h2>Rs. {total.toLocaleString()}</h2>
          </div>

        </div>

      </div>
    </div>
  );
}

export default Checkout;
