const GEMINI_BASE = 
  'https://generativelanguage.googleapis.com/v1beta'

export async function getEmbedding(text) {
  // Handled by python backend now, but kept for signature
  return []
}

export async function generateDynamicSummary(dimensionLabel, reviews) {
  if (!reviews || reviews.length === 0) return "No reviews available to summarize."
  
  const reviewsText = reviews.map((r, i) => `${i+1}. [${r.rating}★] "${r.review_text}"`).join('\n')
  const prompt = `
You are an AI assistant. Summarize these reviews specifically in relation to the product feature/dimension "${dimensionLabel}".
Focus on what the main customer feedback is (positive or concern) based ONLY on the provided reviews.
Keep the summary concise (2-3 sentences max) and direct.

REVIEWS:
${reviewsText}
`

  try {
    const response = await fetch(
      `${GEMINI_BASE}/models/gemini-2.5-flash:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3
          }
        })
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(`API Error ${response.status}: ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()
    if (!data.candidates || !data.candidates[0]) {
      throw new Error("Invalid API key or quota exceeded")
    }
    return data.candidates[0].content.parts[0].text.trim()
  } catch (err) {
    console.error('Gemini API Error:', err)
    throw new Error(`AI Summary unavailable: ${err.message}`)
  }
}

export async function generateChipsFromReviews(
  category, reviews, taxonomy
) {
  const positiveTax = taxonomy.filter(t => t.chip_type === 'positive')
  const concernTax = taxonomy.filter(t => t.chip_type === 'concern')
  const positiveReviews = reviews.filter(r => r.rating >= 4)
  const concernReviews = reviews.filter(r => r.rating <= 2)

  const prompt = `
You are an AI review analyst for Meesho, India's 
value e-commerce platform. Analyse these product 
reviews for the ${category} category.

POSITIVE DIMENSIONS (score from 4-5 star reviews):
${positiveTax.map(t =>
  `- "${t.dimension_label}": keywords: ${t.signal_keywords.slice(0,8).join(', ')}`
).join('\n')}

CONCERN DIMENSIONS (score from 1-2 star reviews):
${concernTax.map(t =>
  `- "${t.dimension_label}": keywords: ${t.signal_keywords.slice(0,8).join(', ')}`
).join('\n')}

4-5 STAR REVIEWS (for positive chips):
${positiveReviews.map(r =>
  `[ID:${r.id}][${r.rating}★] "${r.review_text}"`
).join('\n')}

1-2 STAR REVIEWS (for concern chips):
${concernReviews.map(r =>
  `[ID:${r.id}][${r.rating}★] "${r.review_text}"`
).join('\n')}

RULES:
1. Process 4-5★ reviews ONLY for positive chips.
2. Process 1-2★ reviews ONLY for concern chips.
3. Detect sarcasm — exclude sarcastic positives.
4. For positive: include dimension only if 3+ unique buyers mentioned it positively.
5. For concerns: include dimension only if 2+ unique buyers mentioned it negatively.
6. Only include dimensions with confidence score >= 0.70.
7. Return ONLY valid JSON. No markdown.

JSON FORMAT:
{
  "positive_chips": [
    { "label": "exact dimension label", "confidence": 0.91, "unique_buyer_count": 14, "summary": "...", "supporting_review_ids": [] }
  ],
  "concern_chips": [
    { "label": "exact dimension label", "confidence": 0.88, "unique_buyer_count": 8, "summary": "...", "supporting_review_ids": [] }
  ]
}
`

  try {
    const response = await fetch(
      `${GEMINI_BASE}/models/gemini-2.5-flash:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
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

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(`API Error ${response.status}: ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()
    if (!data.candidates || !data.candidates[0]) {
      throw new Error("Invalid response or quota exceeded")
    }
    
    const text = data.candidates[0].content.parts[0].text
    const clean = text.replace(/```json/g,'').replace(/```/g,'').trim()
    return JSON.parse(clean)

  } catch (err) {
    console.error('Gemini API Error:', err)
    throw new Error(`AI chip generation unavailable: ${err.message}`)
  }
}
