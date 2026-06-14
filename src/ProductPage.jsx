import React, { useState, useEffect } from 'react'
import { generateChipsFromReviews } from './geminiApi'
import { findSimilarReviews, generateMissingEmbeddings } from './vectorSearch'
import { DIMENSION_RATINGS } from './productData'

// Helper component for star rating display
const Stars = ({ rating }) => {
  return (
    <span style={{ color: '#F16522', fontSize: 13 }}>
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

export default function ProductPage({ product, geminiKey, setScreen }) {
  const [reviews, setReviews] = useState([])
  const [taxonomy, setTaxonomy] = useState([])
  const [chips, setChips] = useState(null)
  const [chipDetails, setChipDetails] = useState({})
  const [selectedChip, setSelectedChip] = useState(null)
  const [drawerReviews, setDrawerReviews] = useState([])
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [isLoadingChips, setIsLoadingChips] = useState(true)
  const [isEmbedding, setIsEmbedding] = useState(false)
  const [demoMode, setDemoMode] = useState(false)
  const [toast, setToast] = useState(null)
  const [selectedSize, setSelectedSize] = useState(product.defaultSize)
  const [selectedColorIdx, setSelectedColorIdx] = useState(0)
  const [reviewStars, setReviewStars] = useState(0)
  const [reviewText, setReviewText] = useState('')
  const [dimensionRatings, setDimensionRatings] = useState({})
  const [reviewPhotos, setReviewPhotos] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    initPage()
  }, [])

  async function initPage() {
    setIsLoadingChips(true)

    // 1. Load taxonomy for THIS category only from python backend
    const resTax = await fetch(`http://localhost:8000/api/taxonomy?category=${product.category}`)
    const tax = await resTax.json()
    setTaxonomy(tax || [])

    // 2. Load reviews for THIS product only from python backend
    const resRev = await fetch(`http://localhost:8000/api/reviews?product_id=${product.id}&category=${product.category}`)
    const revs = await resRev.json()
    setReviews(revs || [])

    // 3. Generate embeddings (handled by backend now)
    setIsEmbedding(false)

    // 4. Try to get cached chips from Python backend
    try {
        const cacheRes = await fetch(`http://localhost:8000/api/chips_cache?product_id=${product.id}`)
        if (cacheRes.ok) {
            const cache = await cacheRes.json()
            if (cache && cache.positive_chips?.length > 0) {
              setChips({
                positive: cache.positive_chips,
                concerns: cache.concern_chips
              })
              const details = {}
              ;[...(cache.positive_chips||[]), ...(cache.concern_chips||[])].forEach(d => {
                details[d.label] = d
              })
              setChipDetails(details)
              setIsLoadingChips(false)
              return
            }
        }
    } catch(e) {}

    // Generate via Gemini
    await runGenerateChips(revs || [], tax || [])
    setIsLoadingChips(false)
  }

  async function runGenerateChips(revs, tax) {
    try {
      const result = await generateChipsFromReviews(
        product.category, revs, tax, geminiKey
      )

      const positiveChips = (result.positive_chips || []).filter(c => c.confidence >= 0.70)
      const concernChips = (result.concern_chips || []).filter(c => c.confidence >= 0.70)

      setChips({ positive: positiveChips, concerns: concernChips })
      const details = {}
      ;[...positiveChips, ...concernChips].forEach(c => { details[c.label] = c })
      setChipDetails(details)

      // Save to cache
      await fetch(`http://localhost:8000/api/chips_cache`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          positive_chips: positiveChips,
          concern_chips: concernChips
        })
      })
    } catch (err) {
      console.error('Chip generation failed:', err)
      showToast('AI temporarily unavailable. Try again.', 'error')
    }
  }

  async function handleChipTap(chip, chipType) {
    setSelectedChip({ ...chip, chipType })
    setDrawerLoading(true)
    setDrawerReviews([])

    try {
      const similar = await findSimilarReviews(
        chip.label, chipType, product.id, product.category, geminiKey
      )
      if (similar.length > 0) {
        setDrawerReviews(similar)
      } else {
        // Fallback
        const detail = chipDetails[chip.label]
        if (detail?.supporting_review_ids?.length > 0) {
          // Since we changed to python backend, supporting_review_ids might not perfectly map
          // But FAISS will return results, so we rarely hit this.
        }
      }
    } catch (err) {
      console.error(err)
    }
    setDrawerLoading(false)
  }

  async function handleSubmitReview() {
    if (!reviewStars || !reviewText.trim()) return
    setIsSubmitting(true)

    try {
      await fetch(`http://localhost:8000/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          category: product.category,
          rating: reviewStars,
          review_text: reviewText.trim()
        })
      })

      setReviewStars(0)
      setReviewText('')
      setDimensionRatings({})
      setReviewPhotos([])
      setShowReviewForm(false)

      showToast('✅ Review submitted! Updating AI insights...')

      const resRev = await fetch(`http://localhost:8000/api/reviews?product_id=${product.id}&category=${product.category}`)
      const updatedRevs = await resRev.json()
      setReviews(updatedRevs || [])

      // Clear cache and regenerate
      await fetch(`http://localhost:8000/api/chips_cache?product_id=${product.id}`, { method: 'DELETE' })
      await runGenerateChips(updatedRevs || [], taxonomy)
      showToast('✨ SmartBuy Assist insights updated!')

    } catch (err) {
      showToast('Submission failed. Try again.', 'error')
    }
    setIsSubmitting(false)
  }

  function showToast(message, type = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  return (
    <div className="flex-column fade-in" style={{ height: '100vh', backgroundColor: '#f5f5f5', overflowY: 'auto', position: 'relative' }}>
      {toast && (
        <div className="toast slide-down" style={{ backgroundColor: toast.type === 'error' ? '#C62828' : '#1A1A1A', color: 'white' }}>
          {toast.message}
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex-row justify-between align-center" style={{ padding: '0 16px', height: 52, backgroundColor: 'white', borderBottom: '1px solid #E0E0E0', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ fontSize: 20, cursor: 'pointer' }} onClick={() => setScreen('home')}>←</div>
        <div className="purple bold" style={{ textTransform: 'capitalize' }}>{product.category}</div>
        <div className="gray" style={{ fontSize: 20 }}>🛒</div>
      </div>

      {/* PRODUCT IMAGES SECTION */}
      <div style={{ position: 'relative', overflowX: 'auto', display: 'flex', backgroundColor: 'white', scrollSnapType: 'x mandatory' }} className="chip-row">
        {product.imageBg.map((bg, idx) => (
          <div key={idx} className="center flex-column justify-center" style={{ minWidth: 300, height: 220, backgroundColor: bg, scrollSnapAlign: 'start' }}>
            <div style={{ fontSize: 64 }}>{product.imageIcon}</div>
          </div>
        ))}
        <div style={{ position: 'absolute', bottom: 16, left: 16, backgroundColor: 'white', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 500, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          Real Photos (219) 📸
        </div>
        <div className="flex-row" style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', gap: 4 }}>
          {product.imageBg.map((_, i) => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === 0 ? '#1A1A1A' : 'rgba(0,0,0,0.2)' }} />
          ))}
        </div>
      </div>

      {/* PRODUCT DETAILS SECTION */}
      <div style={{ padding: 16, backgroundColor: 'white', marginBottom: 8 }}>
        <div className="bold" style={{ fontSize: 16 }}>{product.name}</div>
        <div className="gray" style={{ fontSize: 12, marginTop: 4 }}>By {product.seller}</div>

        <div className="flex-row align-center" style={{ marginTop: 12, gap: 8 }}>
          <div className="purple bold" style={{ fontSize: 22 }}>₹{product.price}</div>
          <div className="gray" style={{ fontSize: 14, textDecoration: 'line-through' }}>₹{product.originalPrice}</div>
          <div className="bold" style={{ fontSize: 13, color: '#2E7D32', backgroundColor: '#E8F5E9', padding: '2px 8px', borderRadius: 12 }}>
            {Math.round((1 - product.price / product.originalPrice) * 100)}% off
          </div>
        </div>

        {product.sizes.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div className="gray" style={{ fontSize: 12, marginBottom: 8 }}>Size</div>
            <div className="flex-row" style={{ gap: 8 }}>
              {product.sizes.map(size => (
                <div 
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`center ${selectedSize === size ? 'bold' : ''}`}
                  style={{ 
                    padding: '6px 12px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
                    backgroundColor: selectedSize === size ? '#9B2D8E' : 'white',
                    color: selectedSize === size ? 'white' : '#1A1A1A',
                    border: `1px solid ${selectedSize === size ? '#9B2D8E' : '#E0E0E0'}`
                  }}
                >
                  {size}
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <div className="gray" style={{ fontSize: 12, marginBottom: 8 }}>Color</div>
          <div className="flex-row" style={{ gap: 12 }}>
            {product.colors.map((color, idx) => (
              <div 
                key={color}
                onClick={() => setSelectedColorIdx(idx)}
                style={{ 
                  width: 28, height: 28, borderRadius: 14, backgroundColor: color, cursor: 'pointer',
                  border: selectedColorIdx === idx ? '3px solid white' : 'none',
                  boxShadow: selectedColorIdx === idx ? '0 0 0 1px #1A1A1A' : 'none'
                }}
              />
            ))}
          </div>
        </div>

        <button className="btn btn-purple full-width" style={{ marginTop: 24 }}>Add to Cart</button>
        <button className="btn btn-orange full-width" style={{ marginTop: 8 }}>Buy Now</button>
      </div>

      {/* RATINGS SECTION */}
      <div style={{ padding: 16, backgroundColor: 'white', marginBottom: 8 }}>
        <div className="bold" style={{ fontSize: 16, marginBottom: 16 }}>Customer Ratings & Reviews</div>
        <div className="flex-row align-center" style={{ gap: 24 }}>
          <div className="flex-column align-center" style={{ flex: '0 0 auto' }}>
            <div className="center bold" style={{ fontSize: 24, color: 'white', backgroundColor: '#2E7D32', padding: '4px 12px', borderRadius: 8, width: 80 }}>
              {product.rating} ★
            </div>
            <div className="gray center" style={{ fontSize: 12, marginTop: 8 }}>{product.totalRatings} ratings</div>
            <div className="gray center" style={{ fontSize: 12 }}>{product.totalReviews} reviews</div>
          </div>
          <div className="flex-1 flex-column" style={{ gap: 4 }}>
            {Object.entries(product.ratingBars).map(([label, count]) => {
              const max = Math.max(...Object.values(product.ratingBars))
              const pct = (count / max) * 100
              const color = label === 'Very Good' ? '#2E7D32' : label === 'Good' ? '#558B2F' : label === 'Ok-Ok' ? '#F9A825' : label === 'Bad' ? '#EF5350' : '#C62828'
              return (
                <div key={label} className="flex-row align-center" style={{ gap: 8 }}>
                  <div className="gray" style={{ fontSize: 11, width: 55 }}>{label}</div>
                  <div className="flex-1" style={{ height: 6, backgroundColor: '#F0F0F0', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', backgroundColor: color }} />
                  </div>
                  <div className="gray" style={{ fontSize: 11, width: 30, textAlign: 'right' }}>{count}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* SMARTBUY ASSIST SECTION */}
      <div className="shadow-card" style={{ margin: 16, padding: 16 }}>
        <div className="flex-row justify-between align-center">
          <div className="flex-row align-center" style={{ gap: 6 }}>
            <div className="purple bold" style={{ fontSize: 16 }}>✨ SmartBuy Assist</div>
            <div className="center gray" style={{ width: 16, height: 16, borderRadius: 8, border: '1px solid #999', fontSize: 10, cursor: 'help' }}>i</div>
          </div>
          <div className="flex-row align-center" style={{ gap: 6 }}>
            <span className="gray" style={{ fontSize: 11 }}>Demo: Below threshold</span>
            <div 
              style={{ width: 32, height: 18, borderRadius: 9, backgroundColor: demoMode ? '#9B2D8E' : '#ccc', position: 'relative', cursor: 'pointer', transition: 'background-color 0.2s' }}
              onClick={() => setDemoMode(!demoMode)}
            >
              <div style={{ position: 'absolute', top: 2, left: demoMode ? 16 : 2, width: 14, height: 14, borderRadius: 7, backgroundColor: 'white', transition: 'left 0.2s' }} />
            </div>
          </div>
        </div>
        <div className="gray italic" style={{ fontSize: 11, marginTop: 4, marginBottom: 16 }}>AI Review Intelligence</div>

        {isEmbedding && <div className="purple" style={{ fontSize: 11, marginBottom: 12 }}>⚡ Generating review embeddings...</div>}

        {demoMode ? (
          <div style={{ backgroundColor: '#F5F5F5', borderRadius: 8, padding: 16 }}>
            <div className="bold" style={{ fontSize: 14, marginBottom: 8 }}>📊 Building insights...</div>
            <div className="gray" style={{ fontSize: 13, lineHeight: 1.4, marginBottom: 8 }}>SmartBuy Assist needs 15+ reviews to generate reliable buyer signals.</div>
            <div className="gray" style={{ fontSize: 13, lineHeight: 1.4, marginBottom: 16 }}>Currently {reviews.length} reviews — be the first to help!</div>
            <button className="btn btn-outline-purple full-width" onClick={() => setShowReviewForm(true)}>Write a Review →</button>
          </div>
        ) : isLoadingChips ? (
          <div className="flex-column center" style={{ padding: 24 }}>
            <div style={{ border: '3px solid #f3f3f3', borderTop: '3px solid #9B2D8E', borderRadius: '50%', width: 32, height: 32, animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
            <div className="gray" style={{ fontSize: 13 }}>Analysing {product.category} reviews...</div>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        ) : chips ? (
          <div>
            <div style={{ color: '#2E7D32', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>✅ What buyers loved</div>
            <div className="chip-row" style={{ marginBottom: 16 }}>
              {chips.positive?.map((chip, i) => (
                <div key={i} className="chip" style={{ backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #2E7D32' }} onClick={() => handleChipTap(chip, 'positive')}>
                  {chip.label}
                </div>
              ))}
            </div>

            <div style={{ color: '#C62828', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>⚠️ Watch out for</div>
            <div className="chip-row">
              {chips.concerns?.map((chip, i) => (
                <div key={i} className="chip" style={{ backgroundColor: '#FFEBEE', color: '#C62828', border: '1px solid #C62828' }} onClick={() => handleChipTap(chip, 'concern')}>
                  {chip.label} · {chip.unique_buyer_count} buyers
                </div>
              ))}
            </div>

            <div className="flex-row justify-between align-center" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #F0F0F0' }}>
              <div style={{ color: '#888', fontSize: 11, fontStyle: 'italic' }}>✦ AI-summarised from buyer reviews</div>
              <div className="gray" style={{ fontSize: 11, cursor: 'pointer' }} onClick={() => showToast('Thanks! Our team will review this.')}>🚩 Report</div>
            </div>
          </div>
        ) : (
          <div className="gray center" style={{ backgroundColor: '#F5F5F5', padding: 16, borderRadius: 8, fontSize: 13 }}>
            No insights yet. Be the first to review!
          </div>
        )}
      </div>

      {/* WRITE REVIEW BUTTON */}
      <div style={{ padding: '0 16px' }}>
        <button className="btn btn-outline-purple full-width" onClick={() => setShowReviewForm(true)}>
          ✏️ Write a Review
        </button>
      </div>

      {/* ALL REVIEWS SECTION */}
      <div style={{ padding: '24px 16px', backgroundColor: 'white', marginTop: 16 }}>
        <div className="bold flex-row align-center" style={{ fontSize: 16, marginBottom: 16, gap: 8 }}>
          All Reviews <span style={{ backgroundColor: '#F0F0F0', padding: '2px 8px', borderRadius: 12, fontSize: 12, color: '#666' }}>{reviews.length}</span>
        </div>
        
        {reviews.map(r => (
          <div key={r.id} style={{ borderBottom: '1px solid #F5F5F5', paddingBottom: 16, marginBottom: 16 }}>
            <div className="flex-row align-center" style={{ gap: 8 }}>
              <div className="bold" style={{ fontSize: 13 }}>{r.reviewer_name}</div>
              <Stars rating={r.rating} />
              <div className="gray flex-1" style={{ fontSize: 11, textAlign: 'right' }}>
                {new Date(r.created_at).toLocaleDateString()}
              </div>
            </div>
            <div style={{ fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>{r.review_text}</div>
            <div className="flex-row align-center justify-between" style={{ marginTop: 8 }}>
              <div className="gray" style={{ fontSize: 12 }}>👍 Helpful {r.helpful_count}</div>
              {r.is_verified_buyer && <div style={{ color: '#2E7D32', fontSize: 11 }}>✅ Verified Buyer</div>}
            </div>
          </div>
        ))}
      </div>

      {/* CHIP DRAWER */}
      {selectedChip && (
        <div className="backdrop fade-in" onClick={(e) => { if (e.target === e.currentTarget) setSelectedChip(null) }}>
          <div className="bottom-sheet slide-up">
            <div className="drag-handle" />
            <div className="drawer-scroll">
              <div className="bold" style={{ fontSize: 18, color: selectedChip.chipType === 'positive' ? '#2E7D32' : '#C62828', marginBottom: 12 }}>
                {selectedChip.label}
              </div>
              <div style={{ display: 'inline-block', backgroundColor: selectedChip.chipType === 'positive' ? '#E8F5E9' : '#FFEBEE', color: selectedChip.chipType === 'positive' ? '#2E7D32' : '#C62828', padding: '4px 12px', borderRadius: 12, fontSize: 12, fontWeight: 500, marginBottom: 16 }}>
                {selectedChip.chipType === 'positive' ? '✅ Positive Signal' : `⚠️ Buyer Concern · ${selectedChip.unique_buyer_count} buyers`}
              </div>
              
              <div style={{ height: 1, backgroundColor: '#F0F0F0', margin: '0 -16px 16px' }} />

              <div style={{ backgroundColor: '#F8F8F8', borderRadius: 12, padding: 16 }}>
                <div className="purple bold" style={{ fontSize: 12, marginBottom: 8 }}>🤖 AI Summary</div>
                <div className="gray italic" style={{ fontSize: 14, lineHeight: 1.7 }}>
                  {chipDetails[selectedChip.label]?.ai_summary || selectedChip.summary}
                </div>
              </div>
              <div className="gray italic" style={{ fontSize: 11, marginTop: 8, marginBottom: 16 }}>
                🔍 Showing most relevant reviews via semantic vector search (FAISS)
              </div>

              <div style={{ height: 1, backgroundColor: '#F0F0F0', margin: '0 -16px 16px' }} />

              <div className="bold" style={{ fontSize: 14, marginBottom: 12 }}>Reviews behind this insight</div>
              {drawerLoading ? (
                <div className="center gray" style={{ padding: 24, fontSize: 12 }}>Searching similar reviews...</div>
              ) : drawerReviews.length > 0 ? (
                drawerReviews.map(r => (
                  <div key={r.id} style={{ border: '1px solid #E0E0E0', borderRadius: 8, padding: 12, marginBottom: 8, backgroundColor: 'white' }}>
                    <Stars rating={r.rating} />
                    <div style={{ fontSize: 13, lineHeight: 1.5, margin: '4px 0' }}>{r.review_text}</div>
                    <div className="flex-row justify-between align-center">
                      <div className="gray" style={{ fontSize: 11 }}>👍 Helpful {r.helpful_count}</div>
                      {r.is_verified_buyer && <div style={{ color: '#2E7D32', fontSize: 11 }}>✅ Verified Buyer</div>}
                      {r.similarity && <div className="gray" style={{ fontSize: 10 }}>Match score: {(r.similarity*100).toFixed(0)}%</div>}
                    </div>
                  </div>
                ))
              ) : (
                <div className="gray italic" style={{ fontSize: 13 }}>Based on mentions across multiple buyer reviews.</div>
              )}

              <button className="btn btn-outline-gray full-width" style={{ marginTop: 16 }} onClick={() => setSelectedChip(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW FORM BOTTOM SHEET */}
      {showReviewForm && (
        <div className="backdrop fade-in" onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) setShowReviewForm(false) }}>
          <div className="bottom-sheet full slide-up">
            <div className="flex-row justify-between align-center" style={{ padding: '16px 16px 0' }}>
              <div style={{ width: 24 }} />
              <div className="drag-handle" style={{ margin: 0 }} />
              <div style={{ width: 24, fontSize: 24, color: '#666', cursor: 'pointer', textAlign: 'center' }} onClick={() => !isSubmitting && setShowReviewForm(false)}>×</div>
            </div>
            
            <div className="drawer-scroll">
              <div className="bold" style={{ fontSize: 18 }}>Rate this product</div>
              <div className="gray" style={{ fontSize: 13, marginBottom: 24, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</div>

              <div className="gray" style={{ fontSize: 12, marginBottom: 8 }}>Overall Rating *</div>
              <div className="flex-row" style={{ gap: 8 }}>
                {[1,2,3,4,5].map(star => (
                  <div key={star} className={`star-rating ${star <= reviewStars ? 'active' : ''}`} onClick={() => setReviewStars(star)}>★</div>
                ))}
              </div>
              <div style={{ fontSize: 13, marginTop: 4, height: 20 }}>
                {reviewStars === 1 ? "Poor" : reviewStars === 2 ? "Fair" : reviewStars === 3 ? "Good" : reviewStars === 4 ? "Very Good" : reviewStars === 5 ? "Excellent" : ""}
              </div>

              <div style={{ marginTop: 24, marginBottom: 16 }}>
                <div className="bold" style={{ fontSize: 15 }}>Rate specific aspects</div>
                <div className="gray" style={{ fontSize: 12 }}>Your ratings improve AI insights for future buyers 🙏</div>
              </div>

              {DIMENSION_RATINGS[product.category]?.map(dim => (
                <div key={dim.key} className="flex-row justify-between align-center" style={{ marginBottom: 12 }}>
                  <div className="gray" style={{ fontSize: 14 }}>{dim.label}</div>
                  <div className="flex-row" style={{ gap: 4 }}>
                    {dim.options.map(opt => {
                      const isSelected = dimensionRatings[dim.key] === opt
                      const isGood = opt.includes('👍')
                      const isOk = opt.includes('😐')
                      const isPoor = opt.includes('👎')
                      
                      let bg = 'white', color = '#666', border = '#E0E0E0'
                      if (isSelected) {
                        if (isGood) { bg = '#E8F5E9'; color = '#2E7D32'; border = '#2E7D32' }
                        if (isOk) { bg = '#FFF8E1'; color = '#F9A825'; border = '#F9A825' }
                        if (isPoor) { bg = '#FFEBEE'; color = '#C62828'; border = '#C62828' }
                      }

                      return (
                        <div 
                          key={opt}
                          onClick={() => setDimensionRatings({ ...dimensionRatings, [dim.key]: opt })}
                          style={{ padding: '6px 10px', borderRadius: 16, fontSize: 12, backgroundColor: bg, color, border: `1px solid ${border}`, cursor: 'pointer' }}
                        >
                          {opt}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}

              <div className="gray" style={{ fontSize: 12, marginTop: 24, marginBottom: 8 }}>Your Review *</div>
              <textarea 
                rows={5} 
                placeholder="Share in any language — Hindi, Hinglish or English 🙏"
                value={reviewText}
                onChange={e => setReviewText(e.target.value)}
              />

              <div className="gray" style={{ fontSize: 12, marginTop: 24, marginBottom: 8 }}>Add Photos (optional)</div>
              <div className="flex-row" style={{ gap: 12 }}>
                {[0, 1, 2].map(i => {
                  const photo = reviewPhotos[i]
                  return (
                    <div key={i} className="center flex-column justify-center" style={{ width: 80, height: 80, border: '2px dashed #CCCCCC', borderRadius: 8, position: 'relative', overflow: 'hidden' }}>
                      {photo ? (
                        <>
                          <img src={URL.createObjectURL(photo)} alt="Upload" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <div 
                            style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'red', color: 'white', fontSize: 12, cursor: 'pointer', lineHeight: '20px' }}
                            onClick={() => setReviewPhotos(reviewPhotos.filter((_, idx) => idx !== i))}
                          >×</div>
                        </>
                      ) : (
                        <label style={{ cursor: 'pointer', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="gray" style={{ fontSize: 24 }}>+</span>
                          <span className="gray" style={{ fontSize: 11 }}>Photo</span>
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) setReviewPhotos([...reviewPhotos, e.target.files[0]]) }} />
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>

              <div style={{ backgroundColor: '#E8F5E9', border: '1px solid #2E7D32', borderRadius: 8, padding: 10, marginTop: 24, marginBottom: 24 }}>
                <div style={{ color: '#2E7D32', fontSize: 13 }}>✅ Verified Buyer — Your review will be marked as verified since you purchased this product</div>
              </div>

              <button 
                className="btn btn-purple full-width" 
                disabled={reviewStars === 0 || reviewText.trim() === '' || isSubmitting}
                onClick={handleSubmitReview}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
