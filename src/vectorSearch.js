// Find 5 most similar reviews to a dimension using our python backend with FAISS
export async function findSimilarReviews(
  dimensionLabel,
  chipType,
  productId,
  category
) {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/similar_reviews?dimension=${encodeURIComponent(dimensionLabel)}&type=${chipType}&product_id=${productId}&category=${category}`);
    const data = await res.json();
    return data;
  } catch (err) {
    throw new Error(`Similar reviews search unavailable: ${err.message}`)
  }
}

export async function generateMissingEmbeddings() {
  // Handled by Python backend now
}
