
import './ProductDetails.css';

function ProductDetails({ product, onBack, onAddToCart }) {
  if (!product) {
    return (
      <div className="product-not-found">
        <h2>Product Not Found</h2>
        <button onClick={onBack}>Back to Home</button>
      </div>
    );
  }

  const careLevels = {
    EASY: 'Easy',
    MEDIUM: 'Moderate',
    HARD: 'Advanced',
  };

  return (
    <div className="product-details-page">

      <button className="back-button" onClick={onBack}>
        ← Back to Home
      </button>

      <div className="details-container">

        <div className="details-image">
          <img src={product.image} alt={product.name} />
          <span className="details-category">
            {product.category}
          </span>
        </div>

        <div className="details-info">

          <p className="details-tag">AQUAWORLD PREMIUM COLLECTION</p>

          <h1>{product.name}</h1>

          <p className="details-description">
            {product.description}
          </p>

          <h2 className="details-price">
            Rs. {Number(product.price).toLocaleString()}
          </h2>

          <div className="details-specifications">

            <div>
              <span>🐠 Fish Size</span>
              <strong>{product.size}</strong>
            </div>

            <div>
              <span>💧 Care Level</span>
              <strong>
                {careLevels[product.careLevel] || product.careLevel}
              </strong>
            </div>

            <div>
              <span>🌡️ Water Temperature</span>
              <strong>{product.waterTemp || 'Not specified'}</strong>
            </div>

            <div>
              <span>⚗️ pH Level</span>
              <strong>{product.phLevel || 'Not specified'}</strong>
            </div>

            <div>
              <span>📦 Available Stock</span>
              <strong>{product.stockQuantity}</strong>
            </div>

          </div>

          <button
            className="details-cart-button"
            onClick={() => onAddToCart(product)}
            disabled={product.stockQuantity <= 0}
          >
            {product.stockQuantity > 0
              ? '+ Add to Cart'
              : 'Out of Stock'}
          </button>

        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
