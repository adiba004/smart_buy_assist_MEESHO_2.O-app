import React, { useState } from 'react'
import Screen0 from './Screen0'
import Screen1 from './Screen1'
import ProductPage from './ProductPage'
import { PRODUCTS } from './productData'

export default function App() {
  const [screen, setScreen] = useState('apikey')
  const [geminiKey, setGeminiKey] = useState('')

  return (
    <div className="fade-in" style={{ height: '100%', width: '100%' }}>
      {screen === 'apikey' && (
        <Screen0 
          setGeminiKey={setGeminiKey} 
          setScreen={setScreen} 
        />
      )}
      {screen === 'home' && (
        <Screen1 
          setScreen={setScreen} 
        />
      )}
      {screen === 'fashion' && (
        <ProductPage 
          product={PRODUCTS.fashion} 
          geminiKey={geminiKey} 
          setScreen={setScreen} 
        />
      )}
      {screen === 'skincare' && (
        <ProductPage 
          product={PRODUCTS.skincare} 
          geminiKey={geminiKey} 
          setScreen={setScreen} 
        />
      )}
      {screen === 'home_product' && (
        <ProductPage 
          product={PRODUCTS.home} 
          geminiKey={geminiKey} 
          setScreen={setScreen} 
        />
      )}
    </div>
  )
}
