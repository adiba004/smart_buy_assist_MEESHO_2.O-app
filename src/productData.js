export const PRODUCTS = {
  fashion: {
    id: 'a1b2c3d4-0000-0000-0000-000000000001',
    name: 'Banita Refined Kurtis — Floral Print Cotton Kurti',
    seller: 'BANITA REFINED KURTIS',
    price: 349,
    originalPrice: 699,
    rating: 4.2,
    totalRatings: 4599,
    totalReviews: 1846,
    category: 'fashion',
    imageBg: ['#E8D5F5','#D5C5F0','#F0D5F5'],
    imageIcon: '👗',
    sizes: ['XS','S','M','L','XL'],
    defaultSize: 'M',
    colors: ['#E91E8C','#3F51B5','#4CAF50'],
    ratingBars: {
      'Very Good': 2400,
      'Good': 1100,
      'Ok-Ok': 600,
      'Bad': 300,
      'Very Bad': 200
    }
  },
  skincare: {
    id: 'a1b2c3d4-0000-0000-0000-000000000002',
    name: 'Glow Naturals Vitamin C Face Serum 30ml',
    seller: 'GLOW NATURALS',
    price: 299,
    originalPrice: 599,
    rating: 4.0,
    totalRatings: 2847,
    totalReviews: 1203,
    category: 'skincare',
    imageBg: ['#FFF3E0','#FFF8E1','#FFFDE7'],
    imageIcon: '🧴',
    sizes: [],
    defaultSize: null,
    colors: ['#FF9800','#FFC107','#FF5722'],
    ratingBars: {
      'Very Good': 1400,
      'Good': 800,
      'Ok-Ok': 400,
      'Bad': 250,
      'Very Bad': 200
    }
  },
  home: {
    id: 'a1b2c3d4-0000-0000-0000-000000000003',
    name: 'CozyHome Double Bed Cotton Bedsheet with 2 Pillow Covers',
    seller: 'COZYHOME ESSENTIALS',
    price: 449,
    originalPrice: 899,
    rating: 4.1,
    totalRatings: 3621,
    totalReviews: 1544,
    category: 'home',
    imageBg: ['#E3F2FD','#E8EAF6','#F3E5F5'],
    imageIcon: '🛏️',
    sizes: ['Single','Double','Queen','King'],
    defaultSize: 'Double',
    colors: ['#2196F3','#9C27B0','#F44336'],
    ratingBars: {
      'Very Good': 1800,
      'Good': 900,
      'Ok-Ok': 500,
      'Bad': 220,
      'Very Bad': 180
    }
  }
}

export const DIMENSION_RATINGS = {
  fashion: [
    { key: 'fabric', label: 'Fabric Quality',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'size', label: 'Size & Fit',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'colour', label: 'Colour Accuracy',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'stitching', label: 'Stitching & Finish',
      options: ['👍 Good','😐 Ok','👎 Poor'] }
  ],
  skincare: [
    { key: 'reaction', label: 'Skin Reaction',
      options: ['👍 None','😐 Mild','👎 Severe'] },
    { key: 'results', label: 'Results',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'texture', label: 'Texture & Feel',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'fragrance', label: 'Fragrance',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'packaging', label: 'Packaging',
      options: ['👍 Good','😐 Ok','👎 Poor'] }
  ],
  home: [
    { key: 'softness', label: 'Softness & Feel',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'colour', label: 'Colour Accuracy',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'size', label: 'Fits Bed Well',
      options: ['👍 Good','😐 Ok','👎 Poor'] },
    { key: 'wash', label: 'Wash Durability',
      options: ['👍 Good','😐 Ok','👎 Poor'] }
  ]
}
