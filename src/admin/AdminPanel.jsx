
import React, { useEffect, useState } from "react";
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

  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);

  useEffect(() => {
    fetchAllData();
  }, []);

  async function fetchAllData() {
    setLoading(true);
    setError("");

    const [productResult, orderResult, customerResult] =
      await Promise.all([
        supabase.from("products").select("*").order("id", {
          ascending: false
        }),
        supabase.from("orders").select("*").order("created_at", {
          ascending: false
        }),
        supabase.from("customers").select("*").order("created_at", {
          ascending: false
        })
      ]);

    const errors = [
      productResult.error,
      orderResult.error,
      customerResult.error
    ].filter(Boolean);

    if (errors.length) {
      setError(errors.map((item) => item.message).join(" | "));
    }

    setProducts(productResult.data || []);
    setOrders(orderResult.data || []);
    setCustomers(customerResult.data || []);

    setLoading(false);
  }

  function openSection(section) {
    setActiveSection(section);
    setSelectedOrder(null);
    setSelectedCustomer(null);
    setShowProductForm(false);
    setEditingProduct(null);
    setSearch("");
  }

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
      slug: productForm.slug.trim() ||
        productForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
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

    setSaving(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    if (editingProduct) {
      setProducts((previous) =>
        previous.map((item) =>
          item.id === editingProduct.id ? result.data : item
        )
      );
      alert("Product updated successfully!");
    } else {
      setProducts((previous) => [result.data, ...previous]);
      alert("New product added successfully!");
    }

    closeProductForm();
  }

  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setError(error.message);
      return;
    }

    setProducts((previous) =>
      previous.filter((item) => item.id !== product.id)
    );

    alert("Product deleted successfully!");
  }

  async function updateOrderStatus(orderId, status) {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) {
      alert("Could not update order: " + error.message);
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );

    setSelectedOrder((previous) =>
      previous?.id === orderId ? { ...previous, status } : previous
    );
  }

  const filteredProducts = products.filter((product) =>
    (product.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (product.category || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredOrders = orders.filter((order) =>
    String(order.id).includes(search) ||
    String(order.customer_id).includes(search) ||
    (order.status || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredCustomers = customers.filter((customer) =>
    (customer.customer_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (customer.customer_email || "").toLowerCase().includes(search.toLowerCase()) ||
    String(customer.customer_phone || "").includes(search)
  );

  function getCustomer(customerId) {
    return customers.find(
      (customer) => String(customer.id) === String(customerId)
    );
  }

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  const pendingOrders = orders.filter(
    (order) => (order.status || "Pending").toLowerCase() === "pending"
  ).length;

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <h2>ZAYVORA<span>.</span></h2>
        <p>ADMIN STUDIO</p>

        <nav>
          <button
            className={activeSection === "dashboard" ? "active" : ""}
            onClick={() => openSection("dashboard")}
          >
            <LayoutDashboard size={17} /> Dashboard
          </button>

          <button
            className={activeSection === "products" ? "active" : ""}
            onClick={() => openSection("products")}
          >
            <Package size={17} /> Products
          </button>

          <button
            className={activeSection === "orders" ? "active" : ""}
            onClick={() => openSection("orders")}
          >
            <ShoppingBag size={17} /> Orders
            <span>{orders.length}</span>
          </button>

          <button
            className={activeSection === "customers" ? "active" : ""}
            onClick={() => openSection("customers")}
          >
            <Users size={17} /> Customers
            <span>{customers.length}</span>
          </button>

          <a href="/">
            <ExternalLink size={17} /> View Website
          </a>
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          <LogOut size={16} /> Logout
        </button>
      </aside>

      <main className="admin-content">
        <p className="admin-label">ZAYVORA / CONTROL CENTER</p>

        <div className="admin-topbar">
          <div>
            <h1>
              {activeSection === "dashboard" && "Welcome to your Admin Panel"}
              {activeSection === "products" && "Product Management"}
              {activeSection === "orders" && "Order Management"}
              {activeSection === "customers" && "Customer Management"}
            </h1>
            <p>Manage your luxury fragrance store.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchAllData}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {error && (
          <p className="admin-login-error">Database error: {error}</p>
        )}

        {loading && <p>Loading ZAYVORA data...</p>}

        {!loading && (
          <>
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
                </section>

                <section className="admin-section admin-quick-actions">
                  <h2>Quick Actions</h2>
                  <button
                    className="admin-primary-button"
                    onClick={openAddProduct}
                  >
                    <Plus size={17} /> Add New Product
                  </button>
                  <button
                    className="admin-secondary-button"
                    onClick={() => openSection("products")}
                  >
                    <Package size={17} /> Manage Products
                  </button>
                </section>
              </>
            )}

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
                    <Plus size={17} /> Add Product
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
                        <p>Rs. {Number(product.price).toLocaleString("en-PK")}</p>
                        <span className="admin-product-status">
                          {product.category || "Fragrance"}
                        </span>
                        <p>Stock: {product.stock ?? 0}</p>

                        <div className="admin-product-actions">
                          <button
                            className="admin-edit-button"
                            onClick={() => openEditProduct(product)}
                          >
                            <Pencil size={14} /> Edit
                          </button>

                          <button
                            className="admin-delete-button"
                            onClick={() => deleteProduct(product)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredProducts.length === 0 && (
                  <p>No products found.</p>
                )}
              </section>
            )}

            {activeSection === "orders" && (
              <section className="admin-section">
                {selectedOrder ? (
                  <>
                    <button
                      className="admin-refresh"
                      onClick={() => setSelectedOrder(null)}
                    >
                      <ArrowLeft size={16} /> Back to Orders
                    </button>

                    <div className="admin-detail-card">
                      <h2>Order #{selectedOrder.id}</h2>

                      <p>
                        Customer:{" "}
                        {getCustomer(selectedOrder.customer_id)?.customer_name ||
                          "Unknown customer"}
                      </p>

                      <p>Order Date: {formatDate(selectedOrder.created_at)}</p>

                      <h3>
                        Total: Rs. {selectedOrder.total_amount}
                      </h3>

                      <p>Order Status</p>

                      <select
                        value={selectedOrder.status || "Pending"}
                        onChange={(event) =>
                          updateOrderStatus(
                            selectedOrder.id,
                            event.target.value
                          )
                        }
                      >
                        <option>Pending</option>
                        <option>Processing</option>
                        <option>Shipped</option>
                        <option>Delivered</option>
                        <option>Cancelled</option>
                      </select>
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
                        placeholder="Search order..."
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
                            <th>Status</th>
                            <th>Details</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredOrders.map((order) => (
                            <tr key={order.id}>
                              <td>#{order.id}</td>
                              <td>
                                {getCustomer(order.customer_id)?.customer_name ||
                                  "Unknown"}
                              </td>
                              <td>{formatDate(order.created_at)}</td>
                              <td>Rs. {order.total_amount}</td>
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
                                  <Eye size={15} /> View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {filteredOrders.length === 0 && <p>No orders found.</p>}
                    </div>
                  </>
                )}
              </section>
            )}

            {activeSection === "customers" && (
              <section className="admin-section">
                {selectedCustomer ? (
                  <>
                    <button
                      className="admin-refresh"
                      onClick={() => setSelectedCustomer(null)}
                    >
                      <ArrowLeft size={16} /> Back to Customers
                    </button>

                    <div className="admin-detail-card">
                      <h2>{selectedCustomer.customer_name}</h2>
                      <p>Email: {selectedCustomer.customer_email || "N/A"}</p>
                      <p>Phone: {selectedCustomer.customer_phone || "N/A"}</p>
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
                            <strong>Order #{order.id}</strong>
                            <span>Rs. {order.total_amount}</span>
                            <span>{order.status || "Pending"}</span>
                            <span>{formatDate(order.created_at)}</span>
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
                              <td>{customer.customer_name}</td>
                              <td>{customer.customer_email}</td>
                              <td>{customer.customer_phone}</td>
                              <td>
                                {
                                  orders.filter(
                                    (order) =>
                                      String(order.customer_id) ===
                                      String(customer.id)
                                  ).length
                                }
                              </td>
                              <td>
                                <button
                                  className="admin-view-button"
                                  onClick={() =>
                                    setSelectedCustomer(customer)
                                  }
                                >
                                  <Eye size={15} /> View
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

      {showProductForm && (
        <div className="admin-modal-overlay">
          <div className="admin-product-modal">
            <div className="admin-modal-heading">
              <div>
                <p className="admin-label">ZAYVORA / COLLECTION</p>
                <h2>{editingProduct ? "Edit Product" : "Add New Product"}</h2>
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
                    placeholder="e.g. Rose Belle"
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
                    placeholder="Describe this fragrance..."
                  />
                </label>

                <label>
                  Slug
                  <input
                    name="slug"
                    value={productForm.slug}
                    onChange={handleFormChange}
                    placeholder="rose-belle"
                  />
                </label>

                <label>
                  Size
                  <input
                    name="size"
                    value={productForm.size}
                    onChange={handleFormChange}
                    placeholder="50ml"
                  />
                </label>

                <label>
                  Concentration
                  <input
                    name="concentration"
                    value={productForm.concentration}
                    onChange={handleFormChange}
                    placeholder="Eau de Parfum"
                  />
                </label>

                <label>
                  Collection
                  <input
                    name="collection"
                    value={productForm.collection}
                    onChange={handleFormChange}
                    placeholder="Signature Collection"
                  />
                </label>

                <label className="admin-form-full">
                  Fragrance Notes
                  <input
                    name="notes"
                    value={productForm.notes}
                    onChange={handleFormChange}
                    placeholder="Rose, Vanilla, Musk (comma separated)"
                  />
                </label>

                <label>
                  Badge
                  <input
                    name="badge"
                    value={productForm.badge}
                    onChange={handleFormChange}
                    placeholder="Bestseller"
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
