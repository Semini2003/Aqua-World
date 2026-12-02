
import './Cart.css';

function Cart({ cartItems, onBack, onRemove, onCheckout }) {
  const total = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  return (
    <div className="cart-page">
      <button className="cart-back-button" onClick={onBack}>
        ← Continue Shopping
      </button>

      <h1>My Shopping Cart</h1>
      <p className="cart-subtitle">Your selected AquaWorld fish</p>

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty 🐠</h2>
          <p>Add some beautiful fish to your cart!</p>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cartItems.map((item) => (
              <div className="cart-item" key={item.id}>
                <img src={item.image} alt={item.name} />

                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>Rs. {Number(item.price).toLocaleString()}</p>
                  <p>Quantity: {item.quantity}</p>
                </div>

                <button
                  className="remove-cart-button"
                  onClick={() => onRemove(item.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="cart-total">
            <h2>Total: Rs. {total.toLocaleString()}</h2>

            <button
              className="checkout-button"
              onClick={onCheckout}
            >
              Proceed to Checkout →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Cart;
