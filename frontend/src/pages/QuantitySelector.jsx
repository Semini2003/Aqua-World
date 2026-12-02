
import { useState } from 'react';
import './QuantitySelector.css';

function QuantitySelector({ product, onClose, onConfirm }) {
  const [quantity, setQuantity] = useState(1);

  const stock = Number(product.stockQuantity) || 0;
  const totalPrice = Number(product.price) * quantity;

  const decreaseQuantity = () => {
    setQuantity((current) => Math.max(1, current - 1));
  };

  const increaseQuantity = () => {
    setQuantity((current) => Math.min(stock, current + 1));
  };

  return (
    <div className="quantity-overlay" onClick={onClose}>
      <div
        className="quantity-popup"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="quantity-close" onClick={onClose}>
          ×
        </button>

        <img src={product.image} alt={product.name} />

        <h2>{product.name}</h2>

        <p className="quantity-price">
          Rs. {Number(product.price).toLocaleString()} per fish
        </p>

        <p className="quantity-stock">
          Available Stock: {stock}
        </p>

        <h3>Select Quantity</h3>

        <div className="quantity-controls">
          <button
            onClick={decreaseQuantity}
            disabled={quantity <= 1}
          >
            −
          </button>

          <span>{quantity}</span>

          <button
            onClick={increaseQuantity}
            disabled={quantity >= stock}
          >
            +
          </button>
        </div>

        <div className="quantity-total">
          <span>Total Price</span>
          <strong>Rs. {totalPrice.toLocaleString()}</strong>
        </div>

        <button
          className="quantity-add-button"
          onClick={() => onConfirm(quantity)}
          disabled={stock <= 0}
        >
          Add {quantity} {quantity === 1 ? 'Item' : 'Items'} to Cart
        </button>
      </div>
    </div>
  );
}

export default QuantitySelector;
