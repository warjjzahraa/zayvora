
import { useEffect, useState } from "react";
import { getProducts } from "./lib/productService";

function SupabaseTest() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await getProducts();
        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  if (loading) return <h2>Loading ZAYVORA products...</h2>;

  if (error) return <h2>Connection Error: {error}</h2>;

  return (
    <div style={{ padding: "30px" }}>
      <h1>ZAYVORA — Supabase Connection</h1>
      <h2>Total Products: {products.length}</h2>

      {products.map((product) => (
        <div key={product.id} style={{ marginBottom: "15px" }}>
          <h3>{product.name}</h3>
          <p>Collection: {product.collection}</p>
          <p>Price: ${product.price}</p>
        </div>
      ))}
    </div>
  );
}

export default SupabaseTest;
