
import { useState, useEffect } from 'react';
import './App.css';

import goldfishImg from './assets/fish/goldfish.jpg';
import discusImg from './assets/fish/discus.jpg';
import bettaImg from './assets/fish/betta.jpg';
import guppyImg from './assets/fish/guppy.jpg';

import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import QuantitySelector from './pages/QuantitySelector';
import Checkout from './pages/Checkout';
import Register from './pages/Register';
import Login from './pages/Login';
import MyOrders from './pages/MyOrders';
import AdminDashboard from './admin/AdminDashboard';

import OrderSuccess from './components/OrderSuccess';

function App() {
  const [cartItems, setCartItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantityProduct, setQuantityProduct] = useState(null);

  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showMyOrders, setShowMyOrders] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);

  // Welcome popup state
  const [welcomeMessage, setWelcomeMessage] = useState('');

  // Checkout states
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Order success popup states
  const [showOrderSuccess, setShowOrderSuccess] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState(null);

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Load products from backend
  useEffect(() => {
    fetch('http://localhost:8080/api/products')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load products');
        }
        return response.json();
      })
      .then((data) => {
        const imageByCategory = {
          1: goldfishImg,
          2: discusImg,
          3: bettaImg,
          4: guppyImg,
        };

        const categoryNames = {
          1: 'Goldfish',
          2: 'Discus',
          3: 'Betta',
          4: 'Guppy',
        };

        const formattedProducts = data
          .filter((product) => product.isActive)
          .map((product) => ({
            ...product,
            category: categoryNames[product.categoryId] || 'Fish',
            image: imageByCategory[product.categoryId] || goldfishImg,
            price: Number(product.price),
          }));

        setProducts(formattedProducts);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Product loading error:', error);
        setError('Unable to load products. Please try again.');
        setLoading(false);
      });
  }, []);

  // Automatically close welcome popup after 3 seconds
  useEffect(() => {
    if (!welcomeMessage) return;

    const timer = setTimeout(() => {
      setWelcomeMessage('');
    }, 3000);

    return () => clearTimeout(timer);
  }, [welcomeMessage]);

  const categories = [
    {
      name: 'Goldfish',
      description: 'Beautiful and colourful',
      image: goldfishImg,
    },
    {
      name: 'Discus',
      description: 'Premium aquarium fish',
      image: discusImg,
    },
    {
      name: 'Betta',
      description: 'Elegant and unique',
      image: bettaImg,
    },
    {
      name: 'Guppy',
      description: 'Small colourful beauties',
      image: guppyImg,
    },
  ];

  const getCareLevel = (level) => {
    const careLevels = {
      EASY: 'Easy',
      MEDIUM: 'Moderate',
      HARD: 'Advanced',
    };

    return careLevels[level] || level;
  };

  // Open quantity selection popup
  const openQuantitySelector = (product) => {
    const alreadyInCart = cartItems.find(
      (item) => item.id === product.id
    );

    const remainingStock =
      Number(product.stockQuantity) -
      (alreadyInCart ? alreadyInCart.quantity : 0);

    if (remainingStock <= 0) {
      alert('Sorry! No more stock available for this fish.');
      return;
    }

    setQuantityProduct({
      ...product,
      stockQuantity: remainingStock,
    });
  };

  // Add selected quantity to cart
  const handleAddToCart = (product, quantity) => {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
        return currentItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [
        ...currentItems,
        { ...product, quantity },
      ];
    });

    setQuantityProduct(null);
  };

  // Remove product from cart
  const handleRemoveFromCart = (productId) => {
    setCartItems((currentItems) =>
      currentItems.filter((item) => item.id !== productId)
    );
  };

  // Handle successful login
  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setShowLogin(false);
    setShowRegister(false);

    // Admins go straight to the admin dashboard
    if (user.role === 'ADMIN') {
      setShowAdmin(true);
    }

    // Show welcome popup
    setWelcomeMessage(user.fullName);
  };

  // Handle successful registration
  const handleRegisterSuccess = () => {
    setShowRegister(false);
    setShowLogin(true);
  };

  // Logout
  const handleLogout = () => {
    setCurrentUser(null);
    setShowLogin(false);
    setShowRegister(false);
    setShowMyOrders(false);
    setShowAdmin(false);
    setWelcomeMessage('');

    alert('You have logged out successfully!');
  };

  // Place order through backend
  const handlePlaceOrder = async (formData) => {
    if (!currentUser?.userId) {
      alert('Please login before placing an order.');
      setShowCheckout(false);
      setShowLogin(true);
      return;
    }

    if (cartItems.length === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }

    setIsPlacingOrder(true);
    setCheckoutError('');

    const orderData = {
      userId: currentUser.userId,
      deliveryAddress: `${formData.deliveryAddress}, ${formData.city}`,
      province: formData.province,
      paymentMethod: formData.paymentMethod,

      items: cartItems.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
      })),
    };

    try {
      const response = await fetch(
        'http://localhost:8080/api/checkout',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(orderData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to place your order.'
        );
      }

      // Update local stock after successful order
      setProducts((currentProducts) =>
        currentProducts.map((product) => {
          const orderedItem = cartItems.find(
            (item) => item.id === product.id
          );

          if (!orderedItem) {
            return product;
          }

          return {
            ...product,
            stockQuantity: Math.max(
              0,
              product.stockQuantity - orderedItem.quantity
            ),
          };
        })
      );

      // Clear cart and return to home page
      setCartItems([]);
      setShowCheckout(false);
      setCheckoutError('');

      // Show order success popup
      setCompletedOrderId(data.id);
      setShowOrderSuccess(true);

    } catch (error) {
      console.error('Checkout error:', error);
      setCheckoutError(error.message);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // Show Admin Dashboard (admins only)
  if (showAdmin && currentUser?.role === 'ADMIN') {
    return (
      <AdminDashboard
        currentUser={currentUser}
        onExit={() => setShowAdmin(false)}
        onLogout={handleLogout}
      />
    );
  }

  // Show Registration Page
  if (showRegister) {
    return (
      <Register
        onLogin={() => {
          setShowRegister(false);
          setShowLogin(true);
        }}
        onRegisterSuccess={handleRegisterSuccess}
      />
    );
  }

  // Show Login Page
  if (showLogin) {
    return (
      <Login
        onRegister={() => {
          setShowLogin(false);
          setShowRegister(true);
        }}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // Show My Orders Page
  if (showMyOrders) {
    return (
      <MyOrders
        currentUser={currentUser}
        onBack={() => setShowMyOrders(false)}
      />
    );
  }

  // Show Checkout Page
  if (showCheckout) {
    return (
      <Checkout
        cartItems={cartItems}
        currentUser={currentUser}
        isPlacingOrder={isPlacingOrder}
        checkoutError={checkoutError}
        onBack={() => {
          setShowCheckout(false);
          setCheckoutError('');
          setShowCart(true);
        }}
        onPlaceOrder={handlePlaceOrder}
      />
    );
  }

  // Show Shopping Cart
  if (showCart) {
    return (
      <Cart
        cartItems={cartItems}
        onBack={() => setShowCart(false)}
        onRemove={handleRemoveFromCart}
        onCheckout={() => {
          if (cartItems.length === 0) {
            alert('Your cart is empty!');
            return;
          }

          if (!currentUser) {
            alert('Please login before checkout.');
            setShowLogin(true);
            return;
          }

          setCheckoutError('');
          setShowCart(false);
          setShowCheckout(true);
        }}
      />
    );
  }

  // Show Product Details
  if (selectedProduct) {
    return (
      <>
        <ProductDetails
          product={selectedProduct}
          onBack={() => setSelectedProduct(null)}
          onAddToCart={() => openQuantitySelector(selectedProduct)}
        />

        {quantityProduct && (
          <QuantitySelector
            product={quantityProduct}
            onClose={() => setQuantityProduct(null)}
            onConfirm={(quantity) =>
              handleAddToCart(quantityProduct, quantity)
            }
          />
        )}
      </>
    );
  }

  // Main Home Page
  return (
    <div className="app">

      {/* FULL WEBSITE BACKGROUND VIDEO */}
      <video
        className="website-background-video"
        autoPlay
        muted
        loop
        playsInline
      >
        <source src="/videos/aquarium.mp4" type="video/mp4" />
      </video>

      {/* VIDEO OVERLAY */}
      <div className="website-background-overlay"></div>

      {/* Welcome Message Popup */}
      {welcomeMessage && (
        <div className="welcome-modal-overlay">
          <div className="welcome-modal">
            <button
              className="welcome-modal-close"
              onClick={() => setWelcomeMessage('')}
            >
              ×
            </button>

            <div className="welcome-modal-icon">🐠</div>

            <h2>Welcome Back!</h2>

            <h3>{welcomeMessage}</h3>

            <p>
              We're happy to see you again.
              Enjoy exploring the beautiful world of AquaWorld!
            </p>

            <div className="welcome-modal-line"></div>
          </div>
        </div>
      )}

      {/* Navigation Bar */}
      <header className="navbar">

        <div className="brand-area">
          <a href="#home" className="logo">
            Aqua<span>World</span>
          </a>

          {currentUser ? (
            <div className="brand-user-info">
              <p className="user-greeting">Hi,</p>

              <h3 className="user-name">
                {currentUser.fullName}
              </h3>

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <button onClick={() => setShowLogin(true)}>
                Login
              </button>

              <button onClick={() => setShowRegister(true)}>
                Register
              </button>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav>
          <a href="#home">Home</a>
          <a href="#categories">Categories</a>
          <a href="#products">Our Fish</a>
          <a href="#about">About Us</a>

          {currentUser && (
            <button
              className="my-orders-nav-button"
              onClick={() => setShowMyOrders(true)}
            >
              My Orders
            </button>
          )}

          {currentUser?.role === 'ADMIN' && (
            <button
              className="my-orders-nav-button"
              onClick={() => setShowAdmin(true)}
            >
              Admin Dashboard
            </button>
          )}
        </nav>

        {/* Cart */}
        <button
          className="cart-button"
          onClick={() => setShowCart(true)}
        >
          🛒 Cart ({cartCount})
        </button>

      </header>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="hero-tag">WELCOME TO AQUAWORLD</p>

          <h1>
            Bring Your Aquarium
            <br />
            <span>To Life.</span>
          </h1>

          <p className="hero-description">
            Discover beautiful ornamental fish and bring
            the beauty of underwater life into your home.
          </p>

          <a href="#products" className="shop-button">
            Explore Our Fish →
          </a>

          <div className="hero-features">
            <span>✓ Premium Fish</span>
            <span>✓ Healthy Collection</span>
            <span>✓ Safe Delivery</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="fish-circle">
            <img src={goldfishImg} alt="Beautiful Goldfish" />
          </div>

          <div className="bubble bubble-one"></div>
          <div className="bubble bubble-two"></div>
          <div className="bubble bubble-three"></div>

          <p>Explore the underwater beauty</p>
        </div>
      </section>

      {/* Categories */}
      <section className="categories section" id="categories">
        <div className="section-heading">
          <p>EXPLORE OUR COLLECTION</p>
          <h2>Shop By Category</h2>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <div className="category-card" key={category.name}>
              <img src={category.image} alt={category.name} />
              <h3>{category.name}</h3>
              <p>{category.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Products */}
      <section className="products section" id="products">
        <div className="section-heading">
          <p>HANDPICKED FOR YOU</p>
          <h2>Featured Fish</h2>
          <span>
            Discover our beautiful ornamental fish collection.
          </span>
        </div>

        <div className="product-grid">
          {loading && <p>Loading products...</p>}

          {!loading && error && <p>{error}</p>}

          {!loading && !error && products.length === 0 && (
            <p>No products available at the moment.</p>
          )}

          {!loading && !error && products.map((product) => (
            <div
              className="product-card"
              key={product.id}
              onClick={() => setSelectedProduct(product)}
              style={{ cursor: 'pointer' }}
            >
              <div className="product-image">
                <img src={product.image} alt={product.name} />
                <small>{product.category}</small>
              </div>

              <div className="product-info">
                <h3>{product.name}</h3>
                <p>{product.description}</p>

                <div className="product-details">
                  <span>
                    🐠 Size: <strong>{product.size}</strong>
                  </span>

                  <span>
                    💧 Care: <strong>{getCareLevel(product.careLevel)}</strong>
                  </span>
                </div>

                <div className="product-bottom">
                  <strong>
                    Rs. {product.price.toLocaleString()}
                  </strong>

                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      openQuantitySelector(product);
                    }}
                    disabled={product.stockQuantity <= 0}
                  >
                    {product.stockQuantity > 0
                      ? '+ Add to Cart'
                      : 'Out of Stock'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="about section" id="about">
        <p>ABOUT AQUAWORLD</p>
        <h2>Making Every Aquarium Special.</h2>

        <span>
          We bring you a beautiful collection of ornamental fish
          to make your aquarium more colourful and lively.
        </span>
      </section>

      {/* Footer */}
      <footer className="footer">
        <h2>
          Aqua<span>World</span>
        </h2>

        <p>Discover the beauty beneath the water.</p>

        <small>© 2026 AquaWorld. All rights reserved.</small>
      </footer>

      {/* Quantity Selection Popup */}
      {quantityProduct && (
        <QuantitySelector
          product={quantityProduct}
          onClose={() => setQuantityProduct(null)}
          onConfirm={(quantity) =>
            handleAddToCart(quantityProduct, quantity)
          }
        />
      )}

      {/* Order Success Popup */}
      {showOrderSuccess && (
        <OrderSuccess
          orderId={completedOrderId}
          onClose={() => setShowOrderSuccess(false)}
        />
      )}

    </div>
  );
}

export default App;
