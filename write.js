const fs = require('fs');
fs.writeFileSync('src/geminiApi.js', `const GEMINI_BASE = 
  'https://generativelanguage.googleapis.com/v1beta'

// Generate text embedding for one review
export async function getEmbedding(text, apiKey) {
  const response = await fetch(
    \x60${GEMINI_BASE}/models/text-embedding-004:embedContent?key=${apiKey}\x60,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/text-embedding-004',
        content: { parts: [{ text }] },
        taskType: 'SEMANTIC_SIMILARITY'
      })
    }
  )
  const data = await response.json()
  return data.embedding.values
}

// Generate chips using Gemini Flash
export async function generateChipsFromReviews(
  category, reviews, taxonomy, apiKey
) {
  const positiveTax = taxonomy
    .filter(t => t.chip_type === 'positive')
  const concernTax = taxonomy
    .filter(t => t.chip_type === 'concern')
  const positiveReviews = reviews
    .filter(r => r.rating >= 4)
  const concernReviews = reviews
    .filter(r => r.rating <= 2)

  const prompt = \x60
You are an AI review analyst for Meesho, India's 
value e-commerce platform. Analyse these product 
reviews for the ${category} category.

POSITIVE DIMENSIONS (score from 4-5 star reviews):
${positiveTax.map(t =>
  \x60- "${t.dimension_label}": 
     keywords: ${t.signal_keywords.slice(0,8).join(', ')}\x60
).join('\\n')}

CONCERN DIMENSIONS (score from 1-2 star reviews):
${concernTax.map(t =>
  \x60- "${t.dimension_label}": 
     keywords: ${t.signal_keywords.slice(0,8).join(', ')}\x60
).join('\\n')}

4-5 STAR REVIEWS (for positive chips):
${positiveReviews.map(r =>
  \x60[ID:${r.id}][${r.rating}★] "${r.review_text}"\x60
).join('\\n')}

1-2 STAR REVIEWS (for concern chips):
${concernReviews.map(r =>
  \x60[ID:${r.id}][${r.rating}★] "${r.review_text}"\x60
).join('\\n')}

RULES:
1. Process 4-5★ reviews ONLY for positive chips.
2. Process 1-2★ reviews ONLY for concern chips.
3. Handle Hindi and Hinglish text naturally.
4. Detect sarcasm — exclude sarcastic positives.
5. For positive: include dimension only if 
   3+ unique buyers mentioned it positively.
6. For concerns: include dimension only if 
   2+ unique buyers mentioned it negatively.
   EXCEPTION: skincare reaction concerns 
   (breakout/rash/irritation) — include if 
   even 1 buyer mentioned it.
7. Only include dimensions with 
   confidence score >= 0.70.
8. For each qualifying dimension provide:
   - Exactly the dimension label from the list above
   - 2-3 line summary of what buyers said 
     (in English, based on their actual language)
   - confidence score 0.0 to 1.0
   - unique_buyer_count: exact count of buyers 
     who mentioned this dimension
   - supporting_review_ids: array of up to 5 
     review IDs from [ID:xxx] that best support 
     this chip — use exact IDs provided
9. Return ONLY valid JSON. 
   No markdown. No explanation. No backticks.

JSON FORMAT — return exactly this structure:
{
  "positive_chips": [
    {
      "label": "exact dimension label",
      "confidence": 0.91,
      "unique_buyer_count": 14,
      "summary": "Summary of what buyers said...",
      "supporting_review_ids": [
        "uuid1","uuid2","uuid3","uuid4","uuid5"
      ]
    }
  ],
  "concern_chips": [
    {
      "label": "exact dimension label",
      "confidence": 0.88,
      "unique_buyer_count": 8,
      "summary": "Summary of buyer complaints...",
      "supporting_review_ids": [
        "uuid1","uuid2","uuid3","uuid4","uuid5"
      ]
    }
  ]
}
\x60

  const response = await fetch(
    \x60${GEMINI_BASE}/models/gemini-1.5-flash:generateContent?key=${apiKey}\x60,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    }
  )

  const data = await response.json()
  const text = 
    data.candidates[0].content.parts[0].text
  
  // Strip any markdown if present
  const clean = text
    .replace(/\x60\x60\x60json/g,'')
    .replace(/\x60\x60\x60/g,'')
    .trim()
  
  return JSON.parse(clean)
}
`);

fs.writeFileSync('src/vectorSearch.js', `import { supabase } from './supabaseClient'
import { getEmbedding } from './geminiApi'

// Find 5 most similar reviews to a dimension
// using pgvector cosine similarity
// This is the FAISS-equivalent search
export async function findSimilarReviews(
  dimensionLabel,
  chipType,
  productId,
  category,
  apiKey
) {
  try {
    // Generate embedding for the dimension query
    const queryText = \x60${dimensionLabel} product review\x60
    const queryEmbedding = 
      await getEmbedding(queryText, apiKey)

    // Convert to postgres vector format
    const vectorString = 
      '[' + queryEmbedding.join(',') + ']'

    // Rating filter based on chip type
    const ratingMin = chipType === 'positive' ? 4 : 1
    const ratingMax = chipType === 'positive' ? 5 : 2

    // Vector similarity search using pgvector
    // Finds 5 most semantically similar reviews
    const { data, error } = await supabase.rpc(
      'match_reviews',
      {
        query_embedding: vectorString,
        product_id_filter: productId,
        category_filter: category,
        rating_min: ratingMin,
        rating_max: ratingMax,
        match_count: 5
      }
    )

    if (error) throw error
    return data || []

  } catch (err) {
    console.error('Vector search failed:', err)
    return []
  }
}

// Generate and store embeddings for reviews
// that don't have them yet
export async function generateMissingEmbeddings(
  reviews, apiKey
) {
  const missing = reviews.filter(r => !r.embedding)
  
  for (const review of missing) {
    try {
      const embedding = 
        await getEmbedding(review.review_text, apiKey)
      
      await supabase
        .from('reviews')
        .update({ embedding })
        .eq('id', review.id)
        
    } catch (err) {
      console.error(
        'Embedding failed for review:', review.id
      )
    }
  }
}
`);
