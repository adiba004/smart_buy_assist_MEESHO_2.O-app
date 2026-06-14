import React from 'react'

export default function Screen0({ setScreen }) {
  return (
    <div className="flex-column align-center justify-center" style={{ height: '100vh', backgroundColor: '#F8F4FF', padding: 16 }}>
      <div className="center fade-in">
        <div style={{ fontSize: 48, marginBottom: 8 }}>✨</div>
        <div className="bold purple" style={{ fontSize: 28 }}>SmartBuy Assist</div>
        <div className="gray" style={{ fontSize: 14, marginTop: 4 }}>AI Review Intelligence for Meesho</div>
      </div>

      <div className="shadow-card full-width fade-in" style={{ padding: 24, marginTop: 24 }}>
        <button 
          className="btn btn-purple full-width" 
          onClick={() => setScreen('home')}
        >
          Start Demo →
        </button>
      </div>
    </div>
  )
}
