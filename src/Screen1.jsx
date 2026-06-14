import React from 'react'

export default function Screen1({ setScreen }) {
  return (
    <div className="flex-column" style={{ height: '100vh', backgroundColor: '#f9f9f9' }}>
      <div className="flex-row justify-between align-center" style={{ padding: '0 16px', height: 52, backgroundColor: 'white', borderBottom: '1px solid #F0E6FF' }}>
        <div style={{ width: 24 }}></div>
        <div className="purple bold" style={{ fontSize: 20 }}>Meesho</div>
        <div className="gray" style={{ fontSize: 20 }}>🛒</div>
      </div>

      <div style={{ padding: 16 }} className="fade-in">
        <div className="center" style={{ marginBottom: 24 }}>
          <div className="purple bold" style={{ fontSize: 22 }}>✨ SmartBuy Assist</div>
          <div className="gray" style={{ fontSize: 13, marginTop: 4 }}>AI Review Intelligence Layer</div>
        </div>

        {/* Cards */}
        <div 
          className="shadow-card flex-row align-center" 
          style={{ padding: 16, marginBottom: 12, cursor: 'pointer' }}
          onClick={() => setScreen('fashion')}
        >
          <div className="center" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#F3E5F5', fontSize: 24, lineHeight: '48px' }}>👗</div>
          <div className="flex-1" style={{ marginLeft: 12 }}>
            <div className="bold" style={{ fontSize: 16, color: '#1A1A1A' }}>Fashion</div>
            <div className="gray" style={{ fontSize: 13 }}>Banita Refined Kurtis...</div>
            <div className="gray" style={{ fontSize: 12, marginTop: 4 }}>
              <span className="purple bold">₹349</span> | 4.2★ | 1.8k reviews
            </div>
          </div>
          <div className="purple" style={{ fontSize: 18 }}>→</div>
        </div>

        <div 
          className="shadow-card flex-row align-center" 
          style={{ padding: 16, marginBottom: 12, cursor: 'pointer' }}
          onClick={() => setScreen('skincare')}
        >
          <div className="center" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF3E0', fontSize: 24, lineHeight: '48px' }}>🧴</div>
          <div className="flex-1" style={{ marginLeft: 12 }}>
            <div className="bold" style={{ fontSize: 16, color: '#1A1A1A' }}>Skincare</div>
            <div className="gray" style={{ fontSize: 13 }}>Glow Naturals Vitamin C...</div>
            <div className="gray" style={{ fontSize: 12, marginTop: 4 }}>
              <span className="purple bold">₹299</span> | 4.0★ | 1.2k reviews
            </div>
          </div>
          <div className="purple" style={{ fontSize: 18 }}>→</div>
        </div>

        <div 
          className="shadow-card flex-row align-center" 
          style={{ padding: 16, marginBottom: 12, cursor: 'pointer' }}
          onClick={() => setScreen('home_product')}
        >
          <div className="center" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#E3F2FD', fontSize: 24, lineHeight: '48px' }}>🛏️</div>
          <div className="flex-1" style={{ marginLeft: 12 }}>
            <div className="bold" style={{ fontSize: 16, color: '#1A1A1A' }}>Home</div>
            <div className="gray" style={{ fontSize: 13 }}>CozyHome Double Bed...</div>
            <div className="gray" style={{ fontSize: 12, marginTop: 4 }}>
              <span className="purple bold">₹449</span> | 4.1★ | 1.5k reviews
            </div>
          </div>
          <div className="purple" style={{ fontSize: 18 }}>→</div>
        </div>

        <div style={{ backgroundColor: '#F0F0F0', borderRadius: 12, padding: 12, marginTop: 12 }}>
          <div className="gray italic center" style={{ fontSize: 12, lineHeight: 1.4 }}>
            🔒 Each category is completely independent.
            Fashion, Skincare and Home reviews never 
            overlap or mix with each other.
          </div>
        </div>
      </div>
    </div>
  )
}
