
import { useEffect, useRef, useState } from "react";
import "./App.css";

import AdminGate from "./admin/AdminGate";
import { Routes, Route, useNavigate } from "react-router-dom";

import { getProducts } from "./lib/productService";
import { supabase } from "./lib/supabaseClient";

import { AuthProvider, useAuth } from "./auth/AuthContext";
import Login from "./auth/Login";
import Signup from "./auth/Signup";
import Checkout from "./Checkout";
import ForgotPassword from "./auth/ForgotPassword";
import ResetPassword from "./auth/ResetPassword";
import UserDashboard from "./pages/UserDashboard";

// ==========================================
// CATEGORY HELPER
// ==========================================

function getCategoryKey(category) {
  const value = String(category || "").toLowerCase().trim();

  if (value.includes("unisex")) return "unisex";

  if (
    value.includes("women") ||
    value.includes("female") ||
    value.includes("her")
  ) {
    return "women";
  }

  if (
    value.includes("men") ||
    value.includes("male") ||
    value.includes("him")
  ) {
    return "men";
  }

  return value;
}

// ==========================================
// PRODUCT CAROUSEL
// ==========================================

function ProductCarousel({
  title,
  subtitle,
  products,
  theme,
  onAdd,
  onViewProduct,
  onBuyNow,
}) {
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const track = trackRef.current;

    if (!track || paused || products.length < 2) return;

    let animationFrame;
    let previousTime = 0;
    let position = track.scrollLeft;

    const speed = 180;

    const animate = (time) => {
      if (!previousTime) previousTime = time;

      const delta = Math.min(time - previousTime, 50);
      previousTime = time;

      const maxScroll = track.scrollWidth - track.clientWidth;

      if (maxScroll > 0) {
        position += (speed * delta) / 1000;

        if (position >= maxScroll) {
          position = 0;
        }

        track.scrollLeft = position;
      }

      animationFrame = requestAnimationFrame(animate);
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [paused, products]);

  return (
    <section className={`perfume-section ${theme}`} id={theme}>
      <div className="section-heading container">
        <div>
          <span className="eyebrow">{subtitle}</span>
          <h2>{title}</h2>
        </div>
      </div>

      {products.length === 0 ? (
        <p className="no-category-results container">
          No fragrances found in this collection.
        </p>
      ) : (
        <div
          className="carousel-track container"
          ref={trackRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setPaused(false);
            }
          }}
        >
          {products.map((perfume) => (
            <article className="product-card" key={perfume.id}>
              <div className="product-image">
                <img
                  src={perfume.image}
                  alt={perfume.name}
                  onError={(event) => {
                    event.currentTarget.style.opacity = "0.3";
                  }}
                />

                <div className="product-actions">
                  <button
                    type="button"
                    className="quick-add"
                    onClick={() => onAdd(perfume)}
                  >
                    ADD TO BAG
                  </button>

                  <button
                    type="button"
                    className="buy-now-btn"
                    onClick={() => onBuyNow(perfume)}
                  >
                    BUY NOW
                  </button>
                </div>
              </div>

              <div className="product-info">
                <span className="product-collection">
                  {theme === "men-theme"
                    ? "FOR HIM"
                    : theme === "women-theme"
                    ? "FOR HER"
                    : "UNISEX"}
                </span>

                <div className="product-title-row">
                  <h3>{perfume.name}</h3>
                  <span>${Number(perfume.price).toFixed(2)}</span>
                </div>

                <p>{perfume.notes}</p>

                <button
                  type="button"
                  className="view-product-btn"
                  onClick={() => onViewProduct(perfume)}
                >
                  VIEW PRODUCT <span></span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// ==========================================
// SHOPPING BAG
// ==========================================

function ShoppingBag({
  cartItems,
  bagOpen,
  setBagOpen,
  updateQuantity,
  removeFromBag,
  cartCount,
  subtotal,
  onCheckout,
}) {
  if (!bagOpen) return null;

  return (
    <div
      className="bag-overlay"
      onClick={() => setBagOpen(false)}
    >
      <aside
        className="bag-drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="bag-header">
          <div>
            <span className="eyebrow">YOUR SELECTION</span>
            <h2>Shopping Bag ({cartCount})</h2>
          </div>

          <button
            type="button"
            className="bag-close"
            onClick={() => setBagOpen(false)}
            aria-label="Close shopping bag"
          >
            ×
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="bag-empty">
            <h3>Your bag is waiting.</h3>
            <p>Discover your signature fragrance.</p>

            <button
              type="button"
              onClick={() => setBagOpen(false)}
            >
              CONTINUE EXPLORING
            </button>
          </div>
        ) : (
          <>
            <div className="bag-products">
              {cartItems.map((item) => (
                <div className="bag-product" key={item.id}>
                  <img src={item.image} alt={item.name} />

                  <div className="bag-product-info">
                    <h3>{item.name}</h3>

                    <p>
                      {item.category ||
                        item.collection ||
                        "FRAGRANCE"}
                    </p>

                    <strong>
                      ${Number(item.price).toFixed(2)}
                    </strong>

                    <div className="bag-quantity">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="bag-remove"
                    onClick={() => removeFromBag(item.id)}
                  >
                    REMOVE
                  </button>
                </div>
              ))}
            </div>

            <div className="bag-footer">
              <div className="bag-subtotal">
                <span>SUBTOTAL</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>

              <button
                type="button"
                className="bag-checkout"
                onClick={onCheckout}
              >
                PROCEED TO CHECKOUT
              </button>

              <p>Shipping calculated at checkout.</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

// ==========================================
// ACCOUNT MENU
// ==========================================

function AccountMenu({ user, onLogout, onDashboard }) {
  const [accountOpen, setAccountOpen] = useState(false);

  const initial = (
    user.user_metadata?.full_name ||
    user.email ||
    "U"
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="account-wrapper">
      <button
        type="button"
        className="account-icon"
        aria-label="Open account menu"
        aria-expanded={accountOpen}
        onClick={() => setAccountOpen((open) => !open)}
      >
        {initial}
      </button>

      {accountOpen && (
        <>
          <div
            className="account-outside"
            onClick={() => setAccountOpen(false)}
          />

          <div className="account-dropdown">
            <span className="eyebrow">YOUR ACCOUNT</span>

            <p>{user.email}</p>

            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                onDashboard();
              }}
            >
              MY DASHBOARD
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                onLogout();
              }}
            >
              LOG OUT
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ==========================================
// MAIN WEBSITE
// ==========================================

function Website() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [cartItems, setCartItems] = useState([]);
  const [bagOpen, setBagOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  // ========================================
  // LOAD PRODUCTS FROM SUPABASE
  // ========================================

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      try {
        const data = await getProducts();

        if (!active) return;

        const formattedProducts = data.map((product) => ({
          ...product,
          id: product.id,
          name: product.name || "Unnamed Fragrance",
          category: product.category || product.collection || "",
          collection: product.collection || product.category || "",
          price: Number(product.price) || 0,
          notes: Array.isArray(product.notes)
            ? product.notes.join(" · ")
            : product.notes || "",
          image: product.image || "",
        }));

        setProducts(formattedProducts);
        setProductsError("");
      } catch (error) {
        console.error("Supabase products error:", error);

        if (active) {
          setProductsError(
            "Unable to load fragrances. Please refresh the page."
          );
        }
      } finally {
        if (active) {
          setProductsLoading(false);
        }
      }
    };

    loadProducts();

    const channel = supabase
      .channel("zayvora-products-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        () => {
          loadProducts();
        }
      )
      .subscribe();

    const handleFocus = () => loadProducts();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadProducts();
      }
    };

    window.addEventListener("focus", handleFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      active = false;

      window.removeEventListener("focus", handleFocus);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

      supabase.removeChannel(channel);
    };
  }, []);

  // ========================================
  // ADD PRODUCT TO BAG
  // ========================================

  const addToBag = (product) => {
    if (!product) return;

    setCartItems((items) => {
      const existing = items.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return items.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...items,
        {
          ...product,
          quantity: 1,
        },
      ];
    });

    setBagOpen(true);
  };

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  const updateQuantity = (id, change) => {
    setCartItems((items) =>
      items
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: item.quantity + change,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  // ========================================
  // REMOVE FROM BAG
  // ========================================

  const removeFromBag = (id) => {
    setCartItems((items) =>
      items.filter((item) => item.id !== id)
    );
  };

  // ========================================
  // CART TOTALS
  // ========================================

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );

  // ========================================
  // BUY NOW
  // ========================================

  const handleBuyNow = (product) => {
    if (!product || authLoading) return;

    if (!user) {
      navigate("/login", {
        state: {
          from: "/checkout",
          product,
        },
      });

      return;
    }

    navigate("/checkout", {
      state: {
        product,
      },
    });
  };

  // ========================================
  // CHECKOUT
  // ========================================

  const handleCheckout = () => {
    if (authLoading) return;

    setBagOpen(false);

    if (!user) {
      navigate("/login", {
        state: {
          from: "/checkout",
          cartItems,
        },
      });

      return;
    }

    navigate("/checkout", {
      state: {
        cartItems,
      },
    });
  };

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error.message);
      window.alert("Unable to logout. Please try again.");
      return;
    }

    setCartItems([]);
    setBagOpen(false);
    setSelectedProduct(null);
    navigate("/");
  };

  // ========================================
  // SEARCH FILTER
  // ========================================

  const filterPerfumes = (items) => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return items;

    return items.filter((perfume) => {
      const searchableText = [
        perfume.name,
        perfume.notes,
        perfume.collection,
        perfume.category,
        perfume.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  };

  // ========================================
  // PRODUCT CATEGORIES
  // ========================================

  const menProducts = products.filter(
    (product) => getCategoryKey(product.collection) === "men"
  );

  const womenProducts = products.filter(
    (product) => getCategoryKey(product.collection) === "women"
  );

  const unisexProducts = products.filter(
    (product) => getCategoryKey(product.collection) === "unisex"
  );

  const men = filterPerfumes(menProducts);
  const women = filterPerfumes(womenProducts);
  const unisex = filterPerfumes(unisexProducts);

  const searchResults = filterPerfumes(products);

  // ========================================
  // SEARCH SUBMIT
  // ========================================

  const handleSearchSubmit = (event) => {
    event.preventDefault();
  };

  // ========================================
  // CLOSE PRODUCT MODAL WITH ESCAPE
  // ========================================

  useEffect(() => {
    if (!selectedProduct) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedProduct(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedProduct]);

  // ========================================
  // WEBSITE UI
  // ========================================

  return (
    <div className="zayvora">

      {/* ANNOUNCEMENT BAR */}

      <div className="announcement-bar">
        COMPLIMENTARY SHIPPING ON ORDERS OVER $150
        <span>DISCOVER YOUR SIGNATURE SCENT</span>
      </div>

      {/* NAVBAR */}

      <header className="navbar">
        <a
          className="brand"
          href="/admin"
          aria-label="Open ZAYVORA admin panel"
        >
          ZAYVORA<span>.</span>
        </a>

        <nav className="main-nav">
          <a href="#home">Home</a>
          <a href="#men-theme">For Him</a>
          <a href="#women-theme">For Her</a>
          <a href="#unisex-theme">Unisex</a>
          <a href="#our-story">Our Story</a>
        </nav>

        <div className="nav-actions">

          {/* SEARCH */}

          <form
            className="search-box"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="search"
              placeholder="Search fragrances..."
              aria-label="Search fragrances"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />

            {searchTerm && (
              <button
                type="button"
                className="clear-search"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </form>

          {/* BAG */}

          <button
            type="button"
            className="cart-button"
            onClick={() => setBagOpen(true)}
          >
            BAG ({cartCount})
          </button>

          {/* ACCOUNT */}

          {authLoading ? (
            <span className="account-loading">...</span>
          ) : user ? (
            <AccountMenu
              user={user}
              onLogout={handleLogout}
              onDashboard={() => navigate("/dashboard")}
            />
          ) : (
            <button
              type="button"
              className="account-login-button"
              onClick={() => navigate("/login")}
            >
              LOGIN
            </button>
          )}
        </div>
      </header>

      {/* SEARCH RESULTS */}

      {searchTerm.trim() !== "" && (
        <section className="search-results-section">
          <div className="container">
            <span className="eyebrow">
              ZAYVORA COLLECTION
            </span>

            <h2>
              Search Results ({searchResults.length})
            </h2>

            {productsLoading ? (
              <p>Finding your fragrances...</p>
            ) : productsError ? (
              <p>{productsError}</p>
            ) : searchResults.length > 0 ? (
              <div className="search-results-grid">
                {searchResults.map((perfume) => (
                  <article
                    className="product-card"
                    key={perfume.id}
                  >
                    <div className="product-image">
                      <img
                        src={perfume.image}
                        alt={perfume.name}
                      />
                    </div>

                    <div className="product-info">
                      <span className="product-collection">
                        {getCategoryKey(perfume.collection) === "men"
                          ? "FOR HIM"
                          : getCategoryKey(perfume.collection) === "women"
                          ? "FOR HER"
                          : "UNISEX"}
                      </span>

                      <h3>{perfume.name}</h3>

                      <p>
                        ${Number(perfume.price).toFixed(2)}
                      </p>

                      <button
                        type="button"
                        className="view-product-btn"
                        onClick={() =>
                          setSelectedProduct(perfume)
                        }
                      >
                        VIEW PRODUCT
                      </button>

                      <button
                        type="button"
                        className="quick-add"
                        onClick={() => addToBag(perfume)}
                      >
                        ADD TO BAG
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p>
                No matching fragrance found. Try another name.
              </p>
            )}
          </div>
        </section>
      )}

      {/* NORMAL WEBSITE CONTENT */}

      {searchTerm.trim() === "" && (
        <main>

          {/* HERO */}

          <section className="hero" id="home">
            <img
              className="hero-background-image"
              src="/hero.jpg"
              alt="Luxury perfume bottle"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />

            <div className="hero-copy">
              <span className="eyebrow">
                THE ART OF LEAVING A TRACE
              </span>

              <h1>
                A scent that
                <br />
                <em>stays with you.</em>
              </h1>

              <p>
                Discover thoughtfully crafted fragrances that turn
                fleeting moments into lasting memories.
              </p>

              <a className="hero-button" href="#men-theme">
                DISCOVER THE COLLECTION <span></span>
              </a>

              <div className="hero-signature">
                <span></span>
                <span>SCENT IS A FORM OF MEMORY</span>
              </div>
            </div>
          </section>

          {/* BRAND INTRO */}

          <section className="brand-intro" id="our-story">
            <span className="eyebrow">MORE THAN A FRAGRANCE</span>

            <h2>
              Make the moment
              <br />
              <em>unforgettable.</em>
            </h2>

            <p>
              Refined compositions. Distinctive character. A fragrance
              that feels unmistakably yours.
            </p>
          </section>

          {/* PRODUCTS */}

          {productsLoading ? (
            <div className="no-results">
              <span className="eyebrow">
                THE ZAYVORA COLLECTION
              </span>

              <h2>Discovering your fragrances...</h2>
            </div>
          ) : productsError ? (
            <div className="no-results">
              <h2>Something went wrong.</h2>

              <p>{productsError}</p>

              <button
                type="button"
                className="hero-button"
                onClick={() => window.location.reload()}
              >
                TRY AGAIN
              </button>
            </div>
          ) : (
            <>
              <ProductCarousel
                title="The Gentlemen's Collection"
                subtitle="BOLD · REFINED · TIMELESS"
                products={men}
                theme="men-theme"
                onAdd={addToBag}
                onViewProduct={setSelectedProduct}
                onBuyNow={handleBuyNow}
              />

              <ProductCarousel
                title="The Feminine Collection"
                subtitle="SOFT · ELEGANT · CAPTIVATING"
                products={women}
                theme="women-theme"
                onAdd={addToBag}
                onViewProduct={setSelectedProduct}
                onBuyNow={handleBuyNow}
              />

              <ProductCarousel
                title="The Signature Collection"
                subtitle="UNIVERSAL · DISTINCTIVE · UNFORGETTABLE"
                products={unisex}
                theme="unisex-theme"
                onAdd={addToBag}
                onViewProduct={setSelectedProduct}
                onBuyNow={handleBuyNow}
              />
            </>
          )}

          {/* MYSTERY SECTION */}

          <section className="mystery-section">
            <div className="mystery-content">
              <span className="eyebrow">
                THE ZAYVORA EXPERIENCE
              </span>

              <h2>
                Leave a little
                <br />
                <em>mystery behind.</em>
              </h2>

              <p>
                Some moments fade. Some memories linger.
                Find the fragrance that tells your story,
                long after you have left the room.
              </p>

              <a
                className="mystery-button"
                href="#unisex-theme"
              >
                FIND YOUR SIGNATURE <span></span>
              </a>
            </div>

            <div
              className="mystery-decoration"
              aria-hidden="true"
            >
              <span className="mystery-orbit orbit-one" />
              <span className="mystery-orbit orbit-two" />
              <span className="mystery-monogram">Z</span>
              <span className="mystery-caption">
                SCENT · MEMORY · IDENTITY
              </span>
            </div>
          </section>

          {/* NEWSLETTER */}

          <section
            className="newsletter-section"
            id="newsletter"
          >
            <span className="eyebrow">
              A NOTE FROM ZAYVORA
            </span>

            <h2>A little beauty in your inbox.</h2>

            <p>
              Discover new fragrances, thoughtful rituals and stories
              from the world of scent.
            </p>

            <form
              className="newsletter-form"
              onSubmit={(event) => {
                event.preventDefault();

                window.alert(
                  "Thank you for your interest in ZAYVORA!"
                );

                event.currentTarget.reset();
              }}
            >
              <input
                type="email"
                placeholder="Your email address"
                aria-label="Your email address"
                required
              />

              <button type="submit">SUBSCRIBE</button>
            </form>

            <small>
              By subscribing, you agree to receive updates from ZAYVORA.
            </small>
          </section>

        </main>
      )}

      {/* PRODUCT DETAILS MODAL */}

      {selectedProduct && (
        <div
          className="product-modal-overlay"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProduct.name} product details`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="product-modal-close"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close product details"
            >
              ×
            </button>

            <div className="product-modal-image">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
              />
            </div>

            <div className="product-modal-info">
              <span className="eyebrow">
                THE ZAYVORA COLLECTION
              </span>

              <h2>{selectedProduct.name}</h2>

              <p className="modal-price">
                ${Number(selectedProduct.price).toFixed(2)}
              </p>

              <span className="modal-notes-label">
                FRAGRANCE NOTES
              </span>

              <p className="modal-notes">
                {selectedProduct.notes}
              </p>

              <p className="modal-description">
                A distinctive fragrance, thoughtfully chosen
                to become part of your signature.
              </p>

              <button
                type="button"
                className="modal-add-button"
                onClick={() => {
                  addToBag(selectedProduct);
                  setSelectedProduct(null);
                }}
              >
                ADD TO BAG — $
                {Number(selectedProduct.price).toFixed(2)}
              </button>

              <button
                type="button"
                className="modal-continue-button"
                onClick={() => setSelectedProduct(null)}
              >
                CONTINUE EXPLORING
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHOPPING BAG */}

      <ShoppingBag
        cartItems={cartItems}
        bagOpen={bagOpen}
        setBagOpen={setBagOpen}
        updateQuantity={updateQuantity}
        removeFromBag={removeFromBag}
        cartCount={cartCount}
        subtotal={subtotal}
        onCheckout={handleCheckout}
      />

      {/* FOOTER */}

      {searchTerm.trim() === "" && (
        <footer className="professional-footer">
          <div className="footer-main">

            <div className="footer-brand-column">
              <a className="brand footer-logo" href="#home">
                ZAYVORA<span>.</span>
              </a>

              <p className="footer-tagline">
                The art of leaving a trace.
              </p>

              <p className="footer-description">
                Fragrance is more than what you wear.
                It is what you leave behind.
              </p>

              <div className="footer-socials">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Instagram
                </a>

                <a
                  href="https://www.pinterest.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Pinterest
                </a>
              </div>
            </div>

            <div className="footer-column">
              <h3>EXPLORE</h3>

              <a href="#home">Home</a>
              <a href="#men-theme">Men's Fragrances</a>
              <a href="#women-theme">Women's Fragrances</a>
              <a href="#unisex-theme">Unisex Collection</a>
              <a href="#our-story">Our Story</a>
            </div>

            <div className="footer-column">
              <h3>CLIENT CARE</h3>

              <a href="mailto:hello@zayvora.example">
                Contact Us
              </a>

              <a href="#newsletter">Newsletter</a>
              <a href="#home">Shipping Information</a>
              <a href="#home">Returns & Exchanges</a>
              <a href="#home">Frequently Asked Questions</a>
            </div>

            <div className="footer-column footer-contact">
              <h3>THE ZAYVORA WORLD</h3>

              <p>
                Questions about your next signature scent?
              </p>

              <a href="mailto:hello@zayvora.example">
                hello@zayvora.example
              </a>

              <span>MON – FRI · CUSTOMER CARE</span>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 ZAYVORA. ALL RIGHTS RESERVED.
            </span>

            <span>CRAFTED FOR YOUR PRESENCE.</span>

            <div>
              <a href="#home">Privacy</a>
              <a href="#home">Terms</a>
            </div>
          </div>
        </footer>
      )}

    </div>
  );
}

// ==========================================
// CUSTOMER DASHBOARD ROUTE
// ==========================================

function DashboardRoute() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login", {
        replace: true,
        state: { from: "/dashboard" },
      });
    }
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  return <UserDashboard />;
}

// ==========================================
// APP ROUTES
// ==========================================

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/admin" element={<AdminGate />} />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/dashboard"
          element={<DashboardRoute />}
        />

        <Route path="/checkout" element={<Checkout />} />

        <Route path="*" element={<Website />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
