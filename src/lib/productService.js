
import { supabase } from "./supabaseClient";

export async function getProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error("Supabase products error:", error.message);
    throw error;
  }

  // Convert database fields into the format
  // already used by the ZAYVORA website.
  return data.map((product) => ({
    id: product.slug,
    name: product.name,
    collection: product.category,
    size: product.size,
    concentration: product.concentration,
    price: Number(product.price),
    notes: product.notes || [],
    rating: Number(product.rating),
    reviewCount: product.review_count,
    popularity: product.popularity,
    badge: product.badge || "",
    image: product.image,
    description: product.description || ""
  }));
}

export async function getProductBySlug(slug) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    console.error("Supabase product error:", error.message);
    throw error;
  }

  return {
    id: data.slug,
    name: data.name,
    collection: data.category,
    size: data.size,
    concentration: data.concentration,
    price: Number(data.price),
    notes: data.notes || [],
    rating: Number(data.rating),
    reviewCount: data.review_count,
    popularity: data.popularity,
    badge: data.badge || "",
    image: data.image,
    description: data.description || ""
  };
}
