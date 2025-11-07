import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Warehouses from './pages/Warehouses'
import Items from './pages/Items'
import StockMovements from './pages/StockMovements'
import AIRecommendations from './pages/AIRecommendations'
import { initializeData } from './utils/mockData'

function App() {
  const [dataInitialized, setDataInitialized] = useState(false)

  useEffect(() => {
    // Initialize mock data if not already present
    const warehouses = localStorage.getItem('warehouses')
    if (!warehouses) {
      initializeData()
    }
    setDataInitialized(true)
  }, [])

  if (!dataInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/warehouses" element={<Warehouses />} />
            <Route path="/items" element={<Items />} />
            <Route path="/movements" element={<StockMovements />} />
            <Route path="/ai-recommendations" element={<AIRecommendations />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
