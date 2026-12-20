
import React, { useEffect, useState, useCallback } from "react";
import {
  LogOut,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  ExternalLink,
  RefreshCw,
  ArrowLeft,
  Eye,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Save
} from "lucide-react";

import { supabase } from "../lib/supabaseClient";
import "./AdminPanel.css";

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  category: "Women",
  image: "",
  stock: "0",
  slug: "",
  size: "",
  concentration: "",
  notes: "",
  rating: "0",
  review_count: "0",
  popularity: "0",
  badge: "",
  collection: ""
};

export default function AdminPanel({ onLogout }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orderItems, setOrderItems] = useState([]);

  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);

  // LOAD DATABASE DATA
  const fetchAllData = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);

    try {
      const [
        productResult,
        orderResult,
        customerResult,
        itemsResult
      ] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("id", { ascending: false }),

        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("customers")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("order_items")
          .select("*")
          .order("id", { ascending: false })
      ]);

      const errors = [
        productResult.error,
        orderResult.error,
        customerResult.error,
        itemsResult.error
      ].filter(Boolean);

      if (errors.length) {
        setError(errors.map((e) => e.message).join(" | "));
      } else {
        setError("");
      }

      if (!productResult.error) {
        setProducts(productResult.data || []);
      }

      if (!orderResult.error) {
        const freshOrders = orderResult.data || [];
        setOrders(freshOrders);

        setSelectedOrder((current) => {
          if (!current) return null;

          return freshOrders.find(
            (order) => String(order.id) === String(current.id)
          ) || null;
        });
      }

      if (!customerResult.error) {
        const freshCustomers = customerResult.data || [];
        setCustomers(freshCustomers);

        setSelectedCustomer((current) => {
          if (!current) return null;

          return freshCustomers.find(
            (customer) => String(customer.id) === String(current.id)
          ) || null;
        });
      }

      if (!itemsResult.error) {
        setOrderItems(itemsResult.data || []);
      }

      setLastUpdated(new Date());

    } catch (err) {
      setError(err.message || "Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }, []);

  // INITIAL LOAD + REALTIME UPDATES
  useEffect(() => {
    fetchAllData(true);

    const channel = supabase
      .channel("zayvora-admin-live")

      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => fetchAllData(false)
      )

      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => fetchAllData(false)
      )

      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "customers" },
        () => fetchAllData(false)
      )

      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_items" },
        () => fetchAllData(false)
      )

      .subscribe();

    const handleFocus = () => fetchAllData(false);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchAllData(false);
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchAllData]);

  // NAVIGATION
  function openSection(section) {
    setActiveSection(section);
    setSelectedOrder(null);
    setSelectedCustomer(null);
    setShowProductForm(false);
    setEditingProduct(null);
    setSearch("");
  }

  // PRODUCT FORM
  function openAddProduct() {
    setEditingProduct(null);
    setProductForm({ ...emptyProduct });
    setShowProductForm(true);
  }

  function openEditProduct(product) {
    setEditingProduct(product);

    setProductForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      category: product.category || "Women",
      image: product.image || "",
      stock: product.stock ?? "0",
      slug: product.slug || "",
      size: product.size || "",
      concentration: product.concentration || "",
      notes: Array.isArray(product.notes)
        ? product.notes.join(", ")
        : product.notes || "",
      rating: product.rating ?? "0",
      review_count: product.review_count ?? "0",
      popularity: product.popularity ?? "0",
      badge: product.badge || "",
      collection: product.collection || ""
    });

    setShowProductForm(true);
  }

  function closeProductForm() {
    setShowProductForm(false);
    setEditingProduct(null);
    setProductForm({ ...emptyProduct });
  }

  function handleFormChange(event) {
    const { name, value } = event.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // SAVE PRODUCT
  async function saveProduct(event) {
    event.preventDefault();

    if (!productForm.name.trim() || productForm.price === "") {
      alert("Please enter product name and price.");
      return;
    }

    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      category: productForm.category,
      image: productForm.image.trim(),
      stock: Number(productForm.stock || 0),

      slug:
        productForm.slug.trim() ||
        productForm.name.trim().toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),

      size: productForm.size.trim(),
      concentration: productForm.concentration.trim(),

      notes: productForm.notes
        .split(",")
        .map((note) => note.trim())
        .filter(Boolean),

      rating: Number(productForm.rating || 0),
      review_count: Number(productForm.review_count || 0),
      popularity: Number(productForm.popularity || 0),
      badge: productForm.badge.trim(),
      collection: productForm.collection.trim()
    };

    setSaving(true);
    setError("");

    try {
      let result;

      if (editingProduct) {
        result = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingProduct.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("products")
          .insert([payload])
          .select()
          .single();
      }

      if (result.error) throw result.error;

      await fetchAllData(false);
      closeProductForm();

      alert(
        editingProduct
          ? "Product updated successfully!"
          : "New product added successfully!"
      );

    } catch (err) {
      setError(err.message || "Could not save product.");
    } finally {
      setSaving(false);
    }
  }

  // DELETE PRODUCT
  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed || saving) return;

    setSaving(true);
    setError("");

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) throw error;

      await fetchAllData(false);
      alert("Product deleted successfully!");

    } catch (err) {
      setError(err.message || "Could not delete product.");
      alert("Product delete failed: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  // UPDATE ORDER STATUS
  async function updateOrderStatus(orderId, status) {
    if (updatingStatus) return;

    const confirmed =
      status !== "Cancelled" ||
      window.confirm("Are you sure you want to cancel this order?");

    if (!confirmed) return;

    setUpdatingStatus(true);
    setError("");

    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (error) throw error;

      setSelectedOrder((current) =>
        current && String(current.id) === String(orderId)
          ? { ...current, status }
          : current
      );

      await fetchAllData(false);

    } catch (err) {
      setError("Could not update order: " + err.message);
      alert("Could not update order: " + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  // DELETE ORDER
  async function deleteOrder(orderId) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete Order #${orderId}? This cannot be undone.`
    );

    if (!confirmed || saving) return;

    setSaving(true);
    setError("");

    try {
      // STEP 1: DELETE RELATED ORDER ITEMS
      const { error: itemsError } = await supabase
        .from("order_items")
        .delete()
        .eq("order_id", orderId);

      if (itemsError) throw itemsError;

      // STEP 2: DELETE ORDER
      const { data: deletedOrders, error: orderError } = await supabase
        .from("orders")
        .delete()
        .eq("id", orderId)
        .select("id");

      if (orderError) throw orderError;

      // CHECK WHETHER ORDER WAS ACTUALLY DELETED
      if (!deletedOrders || deletedOrders.length === 0) {
        throw new Error(
          "Order was not deleted. Check DELETE permission for the orders table in Supabase."
        );
      }

      // UPDATE SCREEN IMMEDIATELY
      setOrders((previous) =>
        previous.filter((order) => String(order.id) !== String(orderId))
      );

      setOrderItems((previous) =>
        previous.filter((item) => String(item.order_id) !== String(orderId))
      );

      setSelectedOrder((current) =>
        current && String(current.id) === String(orderId) ? null : current
      );

      await fetchAllData(false);

      alert("Order deleted successfully!");

    } catch (err) {
      const details = {
        message: err?.message || "Unknown error",
        details: err?.details || "",
        hint: err?.hint || "",
        code: err?.code || ""
      };

      console.error("DELETE ORDER DETAILS:", details);

      const readableError = [
        details.message,
        details.details,
        details.hint,
        details.code ? `Code: ${details.code}` : ""
      ].filter(Boolean).join("\n");

      setError("Could not delete order: " + details.message);
      alert("Delete failed!\n\n" + readableError);

    } finally {
      setSaving(false);
    }
  }

  // HELPERS
  const getCustomer = (customerId) =>
    customers.find(
      (customer) => String(customer.id) === String(customerId)
    );

  const getOrderCustomerName = (order) => {
    const customer = getCustomer(order.customer_id);

    return (
      order.customer_name?.trim() ||
      customer?.name?.trim() ||
      "Unknown"
    );
  };

  const getOrderItems = (orderId) =>
    orderItems.filter(
      (item) => String(item.order_id) === String(orderId)
    );

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function money(value) {
    return Number(value || 0).toLocaleString("en-PK", {
      maximumFractionDigits: 2
    });
  }

  // SEARCH FILTERS
  const filteredProducts = products.filter((product) =>
    (product.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (product.category || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredOrders = orders.filter((order) => {
    const customer = getCustomer(order.customer_id);

    return (
      String(order.id).includes(search) ||
      (order.status || "").toLowerCase().includes(search.toLowerCase()) ||
      getOrderCustomerName(order).toLowerCase().includes(search.toLowerCase()) ||
      (customer?.email || "").toLowerCase().includes(search.toLowerCase()) ||
      String(order.phone || customer?.phone || "").includes(search)
    );
  });

  const filteredCustomers = customers.filter((customer) =>
    (customer.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (customer.email || "").toLowerCase().includes(search.toLowerCase()) ||
    String(customer.phone || "").includes(search)
  );

  // DASHBOARD STATISTICS
  const pendingOrders = orders.filter(
    (order) =>
      (order.status || "Pending").toLowerCase() === "pending"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

  return (
    <div className="admin-page">

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <h2>
          ZAYVORA<span>.</span>
        </h2>

        <p>ADMIN STUDIO</p>

        <nav>
          <button
            className={activeSection === "dashboard" ? "active" : ""}
            onClick={() => openSection("dashboard")}
          >
            <LayoutDashboard size={17} />
            Dashboard
          </button>

          <button
            className={activeSection === "products" ? "active" : ""}
            onClick={() => openSection("products")}
          >
            <Package size={17} />
            Products
          </button>

          <button
            className={activeSection === "orders" ? "active" : ""}
            onClick={() => openSection("orders")}
          >
            <ShoppingBag size={17} />
            Orders
            <span>{orders.length}</span>
          </button>

          <button
            className={activeSection === "customers" ? "active" : ""}
            onClick={() => openSection("customers")}
          >
            <Users size={17} />
            Customers
            <span>{customers.length}</span>
          </button>

          <a href="/">
            <ExternalLink size={17} />
            View Website
          </a>
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          <LogOut size={16} />
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-content">
        <p className="admin-label">
          ZAYVORA / CONTROL CENTER
        </p>

        {/* TOP BAR */}
        <div className="admin-topbar">
          <div>
            <h1>
              {activeSection === "dashboard" && "Welcome to your Admin Panel"}
              {activeSection === "products" && "Product Management"}
              {activeSection === "orders" && "Order Management"}
              {activeSection === "customers" && "Customer Management"}
            </h1>

            <p>Manage your luxury fragrance store.</p>

            {lastUpdated && (
              <small>
                Last updated: {formatDate(lastUpdated)}
              </small>
            )}
          </div>

          <button
            className="admin-refresh"
            onClick={() => fetchAllData(true)}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {error && (
          <p className="admin-login-error">
            Database error: {error}
          </p>
        )}

        {loading ? (
          <p>Loading ZAYVORA data...</p>
        ) : (
          <>
            {/* DASHBOARD */}
            {activeSection === "dashboard" && (
              <>
                <section className="admin-cards">
                  <button
                    className="admin-card admin-card-clickable"
                    onClick={() => openSection("products")}
                  >
                    <span>Total Products</span>
                    <h2>{products.length}</h2>
                    <small>View collection →</small>
                  </button>

                  <button
                    className="admin-card admin-card-clickable"
                    onClick={() => openSection("orders")}
                  >
                    <span>Total Orders</span>
                    <h2>{orders.length}</h2>
                    <small>Manage orders →</small>
                  </button>

                  <button
                    className="admin-card admin-card-clickable"
                    onClick={() => openSection("customers")}
                  >
                    <span>Customers</span>
                    <h2>{customers.length}</h2>
                    <small>View customers →</small>
                  </button>

                  <button
                    className="admin-card admin-card-clickable"
                    onClick={() => openSection("orders")}
                  >
                    <span>Pending Orders</span>
                    <h2>{pendingOrders}</h2>
                    <small>Check pending →</small>
                  </button>

                  <div className="admin-card">
                    <span>Order Revenue</span>
                    <h2>Rs. {money(totalRevenue)}</h2>
                    <small>Excluding cancelled orders</small>
                  </div>
                </section>

                <section className="admin-section admin-quick-actions">
                  <h2>Quick Actions</h2>

                  <button
                    className="admin-primary-button"
                    onClick={openAddProduct}
                  >
                    <Plus size={17} />
                    Add New Product
                  </button>

                  <button
                    className="admin-secondary-button"
                    onClick={() => openSection("products")}
                  >
                    <Package size={17} />
                    Manage Products
                  </button>

                  <button
                    className="admin-secondary-button"
                    onClick={() => openSection("orders")}
                  >
                    <ShoppingBag size={17} />
                    Manage Orders
                  </button>
                </section>
              </>
            )}

            {/* PRODUCTS */}
            {activeSection === "products" && (
              <section className="admin-section">
                <div className="admin-section-heading">
                  <div>
                    <h2>Your Fragrance Collection</h2>
                    <p>{products.length} products in your store</p>
                  </div>

                  <button
                    className="admin-primary-button"
                    onClick={openAddProduct}
                  >
                    <Plus size={17} />
                    Add Product
                  </button>
                </div>

                <div className="admin-search">
                  <Search size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products..."
                  />
                </div>

                <div className="admin-product-grid">
                  {filteredProducts.map((product) => (
                    <div className="admin-product-card" key={product.id}>
                      {product.image ? (
                        <img src={product.image} alt={product.name} />
                      ) : (
                        <div className="admin-product-placeholder">
                          ZAYVORA
                        </div>
                      )}

                      <div className="admin-product-info">
                        <h3>{product.name}</h3>
                        <p>Rs. {money(product.price)}</p>

                        <span className="admin-product-status">
                          {product.category || "Fragrance"}
                        </span>

                        <p>
                          Stock: <strong>{product.stock ?? 0}</strong>

                          {Number(product.stock || 0) <= 3 && (
                            <span style={{ color: "#b45309" }}>
                              {" "}— Low stock
                            </span>
                          )}
                        </p>

                        <div className="admin-product-actions">
                          <button
                            className="admin-edit-button"
                            onClick={() => openEditProduct(product)}
                          >
                            <Pencil size={15} />
                            Edit
                          </button>

                          <button
                            className="admin-delete-button"
                            onClick={() => deleteProduct(product)}
                            disabled={saving}
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {filteredProducts.length === 0 && (
                    <p>No products found.</p>
                  )}
                </div>
              </section>
            )}

            {/* ORDERS */}
            {activeSection === "orders" && (
              <section className="admin-section">
                {selectedOrder ? (
                  <>
                    <button
                      className="admin-refresh"
                      onClick={() => setSelectedOrder(null)}
                    >
                      <ArrowLeft size={16} />
                      Back to Orders
                    </button>

                    <div className="admin-detail-card">
                      <h2>Order #{selectedOrder.id}</h2>

                      <button
                        type="button"
                        className="admin-delete-button"
                        onClick={() => deleteOrder(selectedOrder.id)}
                        disabled={saving}
                      >
                        <Trash2 size={15} />
                        {saving ? "Deleting..." : "Delete Order"}
                      </button>

                      <p>
                        Order Date: {formatDate(selectedOrder.created_at)}
                      </p>

                      <h3>Customer Information</h3>

                      <p>
                        Name: {getOrderCustomerName(selectedOrder)}
                      </p>

                      <p>
                        Email: {getCustomer(selectedOrder.customer_id)?.email || "N/A"}
                      </p>

                      <p>
                        Phone: {selectedOrder.phone || getCustomer(selectedOrder.customer_id)?.phone || "N/A"}
                      </p>

                      <h3>Delivery Information</h3>

                      <p>
                        Address: {selectedOrder.delivery_address || "N/A"}
                      </p>

                      <p>
                        City: {selectedOrder.city || "N/A"}
                      </p>

                      <p>
                        Postal Code: {selectedOrder.postal_code || "N/A"}
                      </p>

                      <h3>Ordered Products</h3>

                      {getOrderItems(selectedOrder.id).length > 0 ? (
                        getOrderItems(selectedOrder.id).map((item) => (
                          <div className="admin-history-item" key={item.id}>
                            <strong>{item.product_name}</strong>

                            <span>Quantity: {item.quantity}</span>
                            <span>Unit: Rs. {money(item.unit_price)}</span>
                            <span>Total: Rs. {money(item.line_total)}</span>
                          </div>
                        ))
                      ) : (
                        <p>No order items found.</p>
                      )}

                      <h3>Payment Information</h3>

                      <p>
                        Payment Method: {selectedOrder.payment_method || "Cash on Delivery"}
                      </p>

                      <p>
                        Discount Code: {selectedOrder.discount_code || "None"}
                      </p>

                      <p>
                        Discount Amount: Rs. {money(selectedOrder.discount_amount)}
                      </p>

                      <h3>
                        Order Total: Rs. {money(selectedOrder.total_amount)}
                      </h3>

                      <h3>Update Order Status</h3>

                      <select
                        value={selectedOrder.status || "Pending"}
                        disabled={updatingStatus}
                        onChange={(event) =>
                          updateOrderStatus(
                            selectedOrder.id,
                            event.target.value
                          )
                        }
                      >
                        <option>Pending</option>
                        <option>Confirmed</option>
                        <option>Processing</option>
                        <option>Shipped</option>
                        <option>Delivered</option>
                        <option>Cancelled</option>
                      </select>

                      {updatingStatus && <p>Updating order...</p>}
                    </div>
                  </>
                ) : (
                  <>
                    <h2>All Orders ({orders.length})</h2>

                    <div className="admin-search">
                      <Search size={17} />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search order, customer or status..."
                      />
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Details</th>
                            <th>Delete</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredOrders.map((order) => (
                            <tr key={order.id}>
                              <td>#{order.id}</td>
                              <td>{getOrderCustomerName(order)}</td>
                              <td>{formatDate(order.created_at)}</td>
                              <td>Rs. {money(order.total_amount)}</td>

                              <td>
                                {order.payment_method || "Cash on Delivery"}
                              </td>

                              <td>
                                <span className="admin-product-status">
                                  {order.status || "Pending"}
                                </span>
                              </td>

                              <td>
                                <button
                                  className="admin-view-button"
                                  onClick={() => setSelectedOrder(order)}
                                >
                                  <Eye size={15} />
                                  View
                                </button>
                              </td>

                              <td>
                                <button
                                  type="button"
                                  className="admin-delete-button"
                                  onClick={() => deleteOrder(order.id)}
                                  disabled={saving}
                                >
                                  <Trash2 size={15} />
                                  {saving ? "Deleting..." : "Delete"}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {filteredOrders.length === 0 && (
                        <p>No orders found.</p>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* CUSTOMERS */}
            {activeSection === "customers" && (
              <section className="admin-section">
                {selectedCustomer ? (
                  <>
                    <button
                      className="admin-refresh"
                      onClick={() => setSelectedCustomer(null)}
                    >
                      <ArrowLeft size={16} />
                      Back to Customers
                    </button>

                    <div className="admin-detail-card">
                      <h2>{selectedCustomer.name}</h2>

                      <p>Email: {selectedCustomer.email || "N/A"}</p>
                      <p>Phone: {selectedCustomer.phone || "N/A"}</p>
                      <p>Address: {selectedCustomer.address || "N/A"}</p>
                      <p>City: {selectedCustomer.city || "N/A"}</p>
                      <p>Postal Code: {selectedCustomer.postal_code || "N/A"}</p>
                      <p>Joined: {formatDate(selectedCustomer.created_at)}</p>

                      <h3>Order History</h3>

                      {orders
                        .filter(
                          (order) =>
                            String(order.customer_id) ===
                            String(selectedCustomer.id)
                        )
                        .map((order) => (
                          <div className="admin-history-item" key={order.id}>
                            <strong>
                              Order #{order.id} — {getOrderCustomerName(order)}
                            </strong>

                            <span>Rs. {money(order.total_amount)}</span>
                            <span>{order.status || "Pending"}</span>
                            <span>{formatDate(order.created_at)}</span>

                            <button
                              className="admin-view-button"
                              onClick={() => {
                                setSelectedCustomer(null);
                                setActiveSection("orders");
                                setSelectedOrder(order);
                              }}
                            >
                              <Eye size={15} />
                              View Order
                            </button>
                          </div>
                        ))}

                      {orders.filter(
                        (order) =>
                          String(order.customer_id) ===
                          String(selectedCustomer.id)
                      ).length === 0 && (
                        <p>No orders from this customer yet.</p>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <h2>All Customers ({customers.length})</h2>

                    <div className="admin-search">
                      <Search size={17} />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search customer..."
                      />
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Orders</th>
                            <th>Details</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredCustomers.map((customer) => (
                            <tr key={customer.id}>
                              <td>{customer.name}</td>
                              <td>{customer.email || "N/A"}</td>
                              <td>{customer.phone || "N/A"}</td>

                              <td>
                                {orders.filter(
                                  (order) =>
                                    String(order.customer_id) ===
                                    String(customer.id)
                                ).length}
                              </td>

                              <td>
                                <button
                                  className="admin-view-button"
                                  onClick={() => setSelectedCustomer(customer)}
                                >
                                  <Eye size={15} />
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {filteredCustomers.length === 0 && (
                        <p>No customers found.</p>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {showProductForm && (
        <div className="admin-modal-overlay">
          <div className="admin-product-modal">
            <div className="admin-modal-heading">
              <div>
                <p className="admin-label">
                  ZAYVORA / COLLECTION
                </p>

                <h2>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
              </div>

              <button
                className="admin-modal-close"
                type="button"
                onClick={closeProductForm}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveProduct}>
              <div className="admin-form-grid">
                <label>
                  Product Name *

                  <input
                    name="name"
                    value={productForm.name}
                    onChange={handleFormChange}
                    required
                  />
                </label>

                <label>
                  Price (Rs.) *

                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={handleFormChange}
                    required
                  />
                </label>

                <label>
                  Category

                  <select
                    name="category"
                    value={productForm.category}
                    onChange={handleFormChange}
                  >
                    <option>Women</option>
                    <option>Men</option>
                    <option>Unisex</option>
                  </select>
                </label>

                <label>
                  Stock

                  <input
                    name="stock"
                    type="number"
                    min="0"
                    value={productForm.stock}
                    onChange={handleFormChange}
                  />
                </label>

                <label className="admin-form-full">
                  Image Path

                  <input
                    name="image"
                    value={productForm.image}
                    onChange={handleFormChange}
                    placeholder="/petal.jpg"
                  />
                </label>

                <label className="admin-form-full">
                  Description

                  <textarea
                    name="description"
                    value={productForm.description}
                    onChange={handleFormChange}
                    rows="3"
                  />
                </label>

                <label>
                  Slug

                  <input
                    name="slug"
                    value={productForm.slug}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Size

                  <input
                    name="size"
                    value={productForm.size}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Concentration

                  <input
                    name="concentration"
                    value={productForm.concentration}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Collection

                  <input
                    name="collection"
                    value={productForm.collection}
                    onChange={handleFormChange}
                  />
                </label>

                <label className="admin-form-full">
                  Fragrance Notes

                  <input
                    name="notes"
                    value={productForm.notes}
                    onChange={handleFormChange}
                    placeholder="Rose, Vanilla, Musk"
                  />
                </label>

                <label>
                  Badge

                  <input
                    name="badge"
                    value={productForm.badge}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Rating

                  <input
                    name="rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={productForm.rating}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Review Count

                  <input
                    name="review_count"
                    type="number"
                    min="0"
                    value={productForm.review_count}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Popularity

                  <input
                    name="popularity"
                    type="number"
                    min="0"
                    value={productForm.popularity}
                    onChange={handleFormChange}
                  />
                </label>
              </div>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={closeProductForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={saving}
                >
                  <Save size={16} />

                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
