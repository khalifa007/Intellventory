import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Warehouses from './pages/Warehouses'
import Items from './pages/Items'
import StockMovements from './pages/StockMovements'
import AIRecommendations from './pages/AIRecommendations'
import Reservations from './pages/Reservations'
import Suppliers from './pages/Suppliers'
import PurchaseOrders from './pages/PurchaseOrders'
import Marketplace from './pages/Marketplace'
import QRTransfers from './pages/QRTransfers'
import TruckTracking from './pages/TruckTracking'
import WarehouseToHouse from './pages/WarehouseToHouse'
import LogisticsSimulator from './pages/LogisticsSimulator'
import Shop from './pages/Shop'
import OrderMerging from './pages/OrderMerging'
import Login from './pages/Login'
import { initializeData, initializeUsers } from './utils/mockData'
import { AuthProvider, useAuth } from './context/AuthContext'

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? children : <Navigate to="/login" />
}

function App() {
  const [dataInitialized, setDataInitialized] = useState(false)

  useEffect(() => {
    // Initialize mock data if not already present
    const warehouses = localStorage.getItem('warehouses')
    const shelves = localStorage.getItem('shelves')

    if (!warehouses || !shelves) {
      // Fresh start - initialize everything
      initializeData()
    } else {
      // Data exists, but ensure users are initialized
      initializeUsers()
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
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="min-h-screen bg-gray-50">
                  <Navbar />
                  <main className="container mx-auto px-4 py-6">
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/warehouses" element={<Warehouses />} />
                      <Route path="/items" element={<Items />} />
                      <Route path="/movements" element={<StockMovements />} />
                      <Route path="/suppliers" element={<Suppliers />} />
                      <Route path="/purchase-orders" element={<PurchaseOrders />} />
                      <Route path="/marketplace" element={<Marketplace />} />
                      <Route path="/qr-transfers" element={<QRTransfers />} />
                      <Route path="/reservations" element={<Reservations />} />
                      <Route path="/ai-recommendations" element={<AIRecommendations />} />
                      <Route path="/truck-tracking" element={<TruckTracking />} />
                      <Route path="/warehouse-to-house" element={<WarehouseToHouse />} />
                      <Route path="/logistics-simulator" element={<LogisticsSimulator />} />
                      <Route path="/shop" element={<Shop />} />
                      <Route path="/order-merging" element={<OrderMerging />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
