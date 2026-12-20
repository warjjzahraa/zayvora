
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { supabase } from "./lib/supabaseClient";
import "./App.css";

const pakistanCities = [
  "Abbottabad", "Ahmadpur East", "Arifwala", "Attock", "Badin",
  "Bahawalnagar", "Bahawalpur", "Bannu", "Batkhela", "Bhakkar",
  "Bhalwal", "Burewala", "Chakwal", "Charsadda", "Chiniot",
  "Dadu", "Daska", "Dera Ghazi Khan", "Dera Ismail Khan",
  "Faisalabad", "Ghotki", "Gilgit", "Gojra", "Gujranwala",
  "Gujrat", "Gwadar", "Hafizabad", "Haripur", "Hyderabad",
  "Islamabad", "Jacobabad", "Jaranwala", "Jhang", "Jhelum",
  "Kamoke", "Karachi", "Kasur", "Khanewal", "Khanpur",
  "Khushab", "Khuzdar", "Kohat", "Kot Addu", "Lahore",
  "Larkana", "Layyah", "Lodhran", "Mandi Bahauddin",
  "Mansehra", "Mardan", "Mian Channu", "Mianwali", "Mirpur",
  "Mirpur Khas", "Multan", "Muzaffargarh", "Nankana Sahib",
  "Nawabshah", "Nowshera", "Okara", "Pakpattan", "Peshawar",
  "Quetta", "Rahim Yar Khan", "Rawalpindi", "Sadiqabad",
  "Sahiwal", "Sargodha", "Sheikhupura", "Shikarpur",
  "Sialkot", "Sukkur", "Swabi", "Swat", "Tando Adam",
  "Tando Allahyar", "Taxila", "Thatta", "Turbat", "Vehari",
  "Wah Cantt", "Zhob",
];

export default function Checkout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const product = location.state?.product;
  const cartItems = location.state?.cartItems || [];

  const items = product
    ? [{ ...product, quantity: 1 }]
    : cartItems;

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    discountCode: "",
  });

  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);

  const subtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.price) * Number(item.quantity || 1),
    0
  );

  const deliveryCharges = items.length > 0 ? 250 : 0;

  const isValidDiscount =
    form.discountCode.trim().toUpperCase() === "WAR10";

  const discountAmount = isValidDiscount
    ? Math.round(subtotal * 0.05)
    : 0;

  const total = subtotal + deliveryCharges - discountAmount;

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 11);

      setForm((prev) => ({
        ...prev,
        phone: digitsOnly,
      }));

      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");

    const customerName = form.name.trim();

    if (
      !customerName ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.postalCode.trim()
    ) {
      setError("Please complete all required delivery details.");
      return;
    }

    if (!/^03\d{9}$/.test(form.phone)) {
      setError(
        "Please enter a valid 11-digit Pakistani mobile number starting with 03."
      );
      return;
    }

    if (!items.length) {
      setError("Your bag is empty.");
      return;
    }

    if (
      form.discountCode.trim() !== "" &&
      !isValidDiscount
    ) {
      setError("Invalid discount code. Please use WAR10.");
      return;
    }

    setPlacingOrder(true);

    try {
      const orderItems = items.map((item) => ({
        slug: item.id,
        quantity: Number(item.quantity || 1),
      }));

      const { error: orderError } = await supabase.rpc(
        "place_zayvora_order",
        {
          p_customer_name: customerName,
          p_phone: form.phone.trim(),
          p_address: form.address.trim(),
          p_city: form.city.trim(),
          p_postal_code: form.postalCode.trim(),
          p_items: orderItems,
          p_discount_code: isValidDiscount ? "WAR10" : null,
        }
      );

      if (orderError) {
        throw orderError;
      }

      setOrderPlaced(true);

    } catch (err) {
      console.error("Order placement error:", err);

      setError(
        err.message || "Your order could not be placed. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  };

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
            onClick={() =>
              navigate("/login", {
                state: { from: "/checkout", product, cartItems },
              })
            }
          >
            SIGN IN
          </button>
        </div>
      </div>
    );
  }

  if (items.length === 0 && !orderPlaced) {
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

  if (orderPlaced) {
    return (
      <div className="checkout-page">
        <div className="checkout-card checkout-success">
          <span className="eyebrow">THE ZAYVORA EXPERIENCE</span>

          <h1>Thank You!</h1>

          <p>Your order has been placed successfully.</p>

          <p>Payment Method: Cash on Delivery</p>

          <p>
            Thank you for shopping with ZAYVORA.
            Our team will process your order shortly.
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

  return (
    <div className="checkout-page">
      <div className="checkout-card checkout-form-card">
        <span className="eyebrow">THE ZAYVORA EXPERIENCE</span>

        <h1>Checkout</h1>

        <p className="checkout-intro">
          Complete your delivery information to place your order.
        </p>

        <form onSubmit={handlePlaceOrder}>
          <section className="checkout-section">
            <h2>Delivery Information</h2>

            <label>Full Name *</label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              autoComplete="shipping name"
              required
            />

            <label>Email Address</label>

            <input
              type="email"
              value={user.email || ""}
              readOnly
            />

            <label>Phone Number *</label>

            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="03001234567"
              inputMode="numeric"
              maxLength={11}
              minLength={11}
              pattern="03[0-9]{9}"
              title="Enter an 11-digit Pakistani mobile number starting with 03."
              required
            />

            <p className="checkout-small-note">
              Enter exactly 11 digits, starting with 03.
            </p>

            <label>Complete Delivery Address *</label>

            <textarea
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="House number, street, area..."
              rows="3"
              required
            />

            <label>City *</label>

            <select
              name="city"
              value={form.city}
              onChange={handleChange}
              required
              className="checkout-city-select"
            >
              <option value="">Select your city</option>

              {pakistanCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <label>Postal Code *</label>

            <input
              type="text"
              name="postalCode"
              value={form.postalCode}
              onChange={handleChange}
              placeholder="Enter postal code"
              required
            />
          </section>

          <section className="checkout-section">
            <h2>Discount Code</h2>

            <div className="checkout-discount">
              <input
                type="text"
                name="discountCode"
                value={form.discountCode}
                onChange={handleChange}
                placeholder="Enter WAR10"
              />
            </div>

            {form.discountCode.trim() !== "" && (
              <p
                className={
                  isValidDiscount
                    ? "discount-success"
                    : "discount-error"
                }
              >
                {isValidDiscount
                  ? "Congratulations! 5% discount applied."
                  : "Invalid code. Try WAR10."}
              </p>
            )}

            <p className="checkout-small-note">
              Use WAR10 to get 5% off your order.
            </p>
          </section>

          <section className="checkout-section">
            <h2>Order Summary</h2>

            {items.map((item) => (
              <div className="checkout-item" key={item.id}>
                <img src={item.image} alt={item.name} />

                <div>
                  <h3>{item.name}</h3>

                  <p>Quantity: {item.quantity || 1}</p>

                  <strong>
                    Rs. {(
                      Number(item.price) *
                      Number(item.quantity || 1)
                    ).toLocaleString("en-PK")}
                  </strong>
                </div>
              </div>
            ))}

            <div className="checkout-price-row">
              <span>Subtotal</span>

              <strong>
                Rs. {subtotal.toLocaleString("en-PK")}
              </strong>
            </div>

            <div className="checkout-price-row">
              <span>Delivery Charges</span>

              <strong>
                Rs. {deliveryCharges.toLocaleString("en-PK")}
              </strong>
            </div>

            <div className="checkout-price-row">
              <span>Discount (5%)</span>

              <strong>
                - Rs. {discountAmount.toLocaleString("en-PK")}
              </strong>
            </div>

            <div className="checkout-total">
              <span>GRAND TOTAL</span>

              <strong>
                Rs. {total.toLocaleString("en-PK")}
              </strong>
            </div>
          </section>

          <section className="checkout-section">
            <h2>Payment Method</h2>

            <div className="checkout-payment">
              <strong>Cash on Delivery</strong>

              <p>Pay when your order is delivered.</p>
            </div>
          </section>

          {error && (
            <p className="checkout-error">{error}</p>
          )}

          <button
            type="submit"
            className="bag-checkout"
            disabled={placingOrder}
          >
            {placingOrder ? "PLACING ORDER..." : "PLACE ORDER"}
          </button>
        </form>
      </div>
    </div>
  );
}
