
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import "./App.css";

export default function Checkout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const product = location.state?.product;
  const cartItems = location.state?.cartItems || [];

  const items = product
    ? [{ ...product, quantity: 1 }]
    : cartItems;

  const total = items.reduce(
    (sum, item) =>
      sum + Number(item.price) * item.quantity,
    0
  );

  if (loading) {
    return <div className="checkout-page">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="checkout-page">
        <div className="checkout-card">
          <h1>Please Sign In</h1>
          <button
            className="bag-checkout"
            onClick={() => navigate("/login")}
          >
            SIGN IN
          </button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-card">
          <h1>Your bag is empty.</h1>
          <button
            className="bag-checkout"
            onClick={() => navigate("/")}
          >
            EXPLORE FRAGRANCES
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-card">
        <span className="eyebrow">THE ZAYVORA EXPERIENCE</span>

        <h1>Order Summary</h1>

        <p>Signed in as: {user.email}</p>

        {items.map((item) => (
          <div className="checkout-item" key={item.id}>
            <img src={item.image} alt={item.name} />

            <div>
              <h3>{item.name}</h3>
              <p>Quantity: {item.quantity}</p>
              <strong>
                ${(Number(item.price) * item.quantity).toFixed(2)}
              </strong>
            </div>
          </div>
        ))}

        <div className="checkout-total">
          <span>SUBTOTAL</span>
          <strong>${total.toFixed(2)}</strong>
        </div>

        <p className="checkout-note">
          Your order summary is ready. Payment and order placement
          will be connected in the next step.
        </p>

        <button
          className="bag-checkout"
          onClick={() => navigate("/")}
        >
          CONTINUE SHOPPING
        </button>
      </div>
    </div>
  );
}
