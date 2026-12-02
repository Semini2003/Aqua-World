
import './OrderSuccess.css';

function OrderSuccess({ orderId, onClose }) {
  return (
    <div className="success-overlay">
      <div className="success-popup">

        <div className="success-icon">
          ✓
        </div>

        <p className="success-tag">AQUAWORLD</p>

        <h2>Order Placed Successfully!</h2>

        <p className="success-message">
          Thank you for choosing AquaWorld.
          Your order has been received successfully.
        </p>

        <div className="success-order-id">
          <span>ORDER ID</span>
          <strong>#{orderId}</strong>
        </div>

        <p className="success-status">
          Your order is currently being processed.
        </p>

        <button onClick={onClose}>
          Continue Shopping →
        </button>

      </div>
    </div>
  );
}

export default OrderSuccess;
