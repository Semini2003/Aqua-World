
import { useEffect, useState } from 'react';
import './MyOrders.css';

function MyOrders({ currentUser, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUser?.userId) {
      setError('Please login to view your orders.');
      setLoading(false);
      return;
    }

    const loadOrders = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `http://localhost:8080/api/orders/user/${currentUser.userId}`
        );

        if (!response.ok) {
          throw new Error('Failed to load orders.');
        }

        const data = await response.json();

        const ordersWithItems = await Promise.all(
          data.map(async (order) => {
            const itemsResponse = await fetch(
              `http://localhost:8080/api/orders/${order.id}/items`
            );

            if (!itemsResponse.ok) {
              throw new Error('Failed to load order items.');
            }

            const items = await itemsResponse.json();

            return {
              ...order,
              items
            };
          })
        );

        setOrders(ordersWithItems);
      } catch (err) {
        setError('Unable to load your orders. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [currentUser?.userId]);

  return (
    <div className="my-orders-page">

      <button className="orders-back-button" onClick={onBack}>
        ← Back to Shopping
      </button>

      <h1>My Orders</h1>

      <p className="orders-subtitle">
        View your AquaWorld order history.
      </p>

      {loading && <p>Loading your orders...</p>}

      {error && <p className="orders-error">{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <p className="no-orders">
          You haven't placed any orders yet.
        </p>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="orders-list">

          {orders.map((order) => (
            <div className="order-card" key={order.id}>

              <div className="order-card-header">
                <h3>Order #{order.id}</h3>
                <span>{order.orderStatus || order.status}</span>
              </div>

              <p>
                <strong>Date:</strong>{' '}
                {new Date(order.createdAt).toLocaleString()}
              </p>

              <p>
                <strong>Delivery Address:</strong>{' '}
                {order.deliveryAddress}
              </p>

              <p>
                <strong>Province:</strong> {order.province}
              </p>

              <p>
                <strong>Payment Method:</strong> {order.paymentMethod}
              </p>

              <p>
                <strong>Payment Status:</strong> {order.paymentStatus}
              </p>

              <div className="order-items-section">

                <h4>Ordered Fish</h4>

                {order.items.map((item, index) => (
                  <div className="order-item" key={index}>

                    <div className="order-item-details">
                      <strong>{item.productName}</strong>

                      <p>Quantity: {item.quantity}</p>

                      <p>
                        Unit Price: Rs.{' '}
                        {Number(item.unitPrice).toFixed(2)}
                      </p>
                    </div>

                    <strong>
                      Rs. {Number(item.subtotal).toFixed(2)}
                    </strong>

                  </div>
                ))}

              </div>

              <div className="order-total">
                Total: Rs.{' '}
                {Number(order.total ?? order.totalAmount).toFixed(2)}
              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default MyOrders;
