import React, { useState } from 'react'

export default function Screen0({ setGeminiKey, setScreen }) {
  const [val, setVal] = useState('')

  return (
    <div className="flex-column align-center justify-center" style={{ height: '100vh', backgroundColor: '#F8F4FF', padding: 16 }}>
      <div className="center fade-in">
        <div style={{ fontSize: 48, marginBottom: 8 }}>✨</div>
        <div className="bold purple" style={{ fontSize: 28 }}>SmartBuy Assist</div>
        <div className="gray" style={{ fontSize: 14, marginTop: 4 }}>AI Review Intelligence for Meesho</div>
      </div>

      <div className="shadow-card full-width fade-in" style={{ padding: 24, marginTop: 24 }}>
        <div className="bold" style={{ fontSize: 16, marginBottom: 12 }}>Enter your Gemini API Key</div>
        <input 
          type="password" 
          placeholder="AIzaSy..." 
          value={val}
          onChange={e => setVal(e.target.value)}
        />
        <div style={{ marginTop: 8 }}>
          <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="purple" style={{ fontSize: 12, textDecoration: 'none' }}>
            Get free key at aistudio.google.com
          </a>
        </div>

        <button 
          className="btn btn-purple full-width" 
          style={{ marginTop: 16 }}
          disabled={!val.trim()}
          onClick={() => {
            setGeminiKey(val.trim())
            setScreen('home')
          }}
        >
          Start Demo →
        </button>

        <div className="gray center" style={{ fontSize: 11, marginTop: 12 }}>
          Your key is only stored in this browser session and sent directly to Google.
        </div>
      </div>
    </div>
  )
}
