import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import { Package, Warehouse, TrendingUp, AlertTriangle, RefreshCw, Clock, Thermometer, Calendar, DollarSign, TrendingDown, Zap, Target, ArrowRight } from 'lucide-react'
import { storage } from '../utils/storage'
import { getAIInsights } from '../services/aiService'
import { generateRecommendations } from '../services/transferOptimizer'
import { updateSensorReadings } from '../utils/mockData'
import { useAuth } from '../context/AuthContext'
import EnvironmentalMonitoring from '../components/EnvironmentalMonitoring'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const Dashboard = () => {
  const { currentUser } = useAuth()
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [movements, setMovements] = useState([])
  const [aiInsights, setAiInsights] = useState(null)
  const [shelves, setShelves] = useState([])
  const [reservations, setReservations] = useState([])
  const [transferRecommendations, setTransferRecommendations] = useState([])
  const [showTransferRoutes, setShowTransferRoutes] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    loadData()

    // Set up hourly auto-refresh (3600000ms = 1 hour)
    const refreshInterval = setInterval(() => {
      loadData()
    }, 3600000)

    // Cleanup interval on unmount
    return () => clearInterval(refreshInterval)
  }, [])

  const loadData = () => {
    setIsRefreshing(true)

    // Update sensor readings (simulates real sensor updates)
    updateSensorReadings()

    // Load all data
    let allWarehouses = storage.getWarehouses()
    const allItems = storage.getItems()
    const allMovements = storage.getMovements()
    const allShelves = storage.getShelves()
    const allReservations = storage.getReservations()

    // Apply role-based filtering
    if (currentUser) {
      // Employees have access to all warehouses (empty assignedWarehouses array)
      if (currentUser.role !== 'employee' && currentUser.assignedWarehouses && currentUser.assignedWarehouses.length > 0) {
        // Filter warehouses for retailers and warehouse owners
        allWarehouses = allWarehouses.filter(w => currentUser.assignedWarehouses.includes(w.id))

        // Filter items to only show those in accessible warehouses
        const accessibleWarehouseIds = new Set(currentUser.assignedWarehouses)

        // Filter movements
        const filteredMovements = allMovements.filter(m => accessibleWarehouseIds.has(m.warehouseId))

        // Filter shelves
        const filteredShelves = allShelves.filter(s => accessibleWarehouseIds.has(s.warehouseId))

        // Filter reservations
        const filteredReservations = allReservations.filter(r => accessibleWarehouseIds.has(r.warehouseId))

        setMovements(filteredMovements)
        setShelves(filteredShelves)
        setReservations(filteredReservations)
      } else {
        // Employee - access to everything
        setMovements(allMovements)
        setShelves(allShelves)
        setReservations(allReservations)
      }
    }

    setWarehouses(allWarehouses)
    setItems(allItems)
    setAiInsights(getAIInsights())

    // Generate transfer recommendations
    const recommendations = generateRecommendations()
    const transferRecs = recommendations.filter(rec => rec.type === 'transfer')
    setTransferRecommendations(transferRecs)

    setLastUpdated(new Date())
    setIsRefreshing(false)
  }

  const manualRefresh = () => {
    loadData()
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const lowStockItems = items.filter(item => item.quantity < item.minStockLevel).length
  const recentMovements = movements.slice(0, 5)

  // Calculate recent movement metrics (last 7 days)
  const calculateRecentMovementMetrics = () => {
    const now = new Date()
    const sevenDaysAgo = new Date(now)
    sevenDaysAgo.setDate(now.getDate() - 7)

    // Filter movements from last 7 days
    const recentMovementsData = movements.filter(m => {
      const movementDate = new Date(m.timestamp)
      return movementDate >= sevenDaysAgo
    })

    // Calculate total quantity moved (both in and out)
    const totalQuantityMoved = recentMovementsData.reduce((sum, m) => sum + m.quantity, 0)

    // Calculate inventory turnover rate
    // Turnover = (Total quantity moved / Current total stock) * (365 / 7)
    // This gives annualized turnover rate
    const currentStock = totalItems || 1 // Avoid division by zero
    const turnoverRate = (totalQuantityMoved / currentStock) * (365 / 7)

    // Calculate daily movement velocity
    const dailyVelocity = (totalQuantityMoved / 7).toFixed(1)

    return {
      count: recentMovementsData.length,
      totalQuantityMoved,
      turnoverRate: turnoverRate.toFixed(2),
      dailyVelocity,
      weeklyQuantity: totalQuantityMoved
    }
  }

  const movementMetrics = calculateRecentMovementMetrics()

  const getWarehouseStock = (warehouseId) => {
    return items.reduce((sum, item) => {
      return sum + (item.stockByWarehouse?.[warehouseId] || 0)
    }, 0)
  }

  // Get color for transfer priority
  const getTransferColor = (priority) => {
    switch (priority) {
      case 'critical':
        return '#dc2626' // red-600
      case 'high':
        return '#ea580c' // orange-600
      case 'medium':
        return '#2563eb' // blue-600
      case 'low':
        return '#16a34a' // green-600
      default:
        return '#6b7280' // gray-500
    }
  }

  // Get line weight for transfer priority
  const getTransferWeight = (priority) => {
    switch (priority) {
      case 'critical':
        return 4
      case 'high':
        return 3
      case 'medium':
        return 2
      default:
        return 1
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Dashboard</h1>
          <p className="text-gray-600 mt-1">Real-time overview of your inventory across Oman</p>
          <div className="flex items-center space-x-2 mt-2 text-sm text-gray-500">
            <Clock className="h-4 w-4" />
            <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
            <span className="text-gray-400">•</span>
            <span>Auto-refreshes hourly</span>
          </div>
        </div>
        <button
          onClick={manualRefresh}
          disabled={isRefreshing}
          className="btn-secondary flex items-center space-x-2"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh Now'}</span>
        </button>
      </div>

      {/* AI-Powered Savings Dashboard - HIDDEN */}
      {false && aiInsights && aiInsights.summary.businessSavings && (
        <div className="card bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 border-2 border-emerald-200">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-emerald-500 rounded-lg">
              <Zap className="h-8 w-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">AI-Powered Savings Prediction</h2>
              <p className="text-gray-600">Follow AI recommendations to optimize cash flow and reduce costs</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Total Savings Potential */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-emerald-200">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
                <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-1 rounded-full">
                  SAVINGS
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">Total AI-Predicted Savings</p>
              <p className="text-3xl font-bold text-green-600">
                {aiInsights.summary.businessSavings.totalAISavings} OMR
              </p>
              <p className="text-xs text-gray-500 mt-2">
                By following {aiInsights.summary.totalRecommendations} AI recommendations
              </p>
            </div>

            {/* Cash Flow Improvement */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
                <span className="text-xs font-semibold text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                  CASH FLOW
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">Potential Cash Flow Improvement</p>
              <p className="text-3xl font-bold text-blue-600">
                {aiInsights.summary.businessSavings.cashFlowImprovement} OMR
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Free up capital by optimizing inventory levels
              </p>
            </div>

            {/* Overstocking Cost */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-orange-200">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <TrendingDown className="h-6 w-6 text-orange-600" />
                </div>
                <span className="text-xs font-semibold text-orange-600 bg-orange-100 px-2 py-1 rounded-full">
                  AT RISK
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">Money Tied in Overstocking</p>
              <p className="text-3xl font-bold text-orange-600">
                {aiInsights.summary.businessSavings.overstockingCost} OMR
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Reduce excess inventory to improve efficiency
              </p>
            </div>

            {/* Inventory Efficiency Score */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-purple-200">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Target className="h-6 w-6 text-purple-600" />
                </div>
                <span className="text-xs font-semibold text-purple-600 bg-purple-100 px-2 py-1 rounded-full">
                  EFFICIENCY
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">Inventory Efficiency Score</p>
              <p className="text-3xl font-bold text-purple-600">
                {aiInsights.summary.businessSavings.efficiencyScore}%
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Based on AI analysis of inventory health
              </p>
            </div>
          </div>

          {/* Savings Breakdown */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Savings Breakdown by AI Recommendation Type</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Expiration Savings */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700">Expiration Prevention</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {aiInsights.summary.businessSavings.breakdown.expirationSavings} OMR
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {aiInsights.summary.businessSavings.recommendationsCount.expiration} items at risk
                  </p>
                </div>
                <div className="ml-3 text-green-600">
                  <Calendar className="h-8 w-8" />
                </div>
              </div>

              {/* Overstocking Optimization */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-br from-orange-50 to-yellow-50 rounded-lg border border-orange-200">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700">Overstocking Reduction</p>
                  <p className="text-2xl font-bold text-orange-600 mt-1">
                    {aiInsights.summary.businessSavings.breakdown.overstockingSavings} OMR
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {aiInsights.summary.businessSavings.recommendationsCount.slowMoving} slow-moving items
                  </p>
                </div>
                <div className="ml-3 text-orange-600">
                  <Package className="h-8 w-8" />
                </div>
              </div>

              {/* Reallocation Efficiency */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700">Smart Reallocation</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {aiInsights.summary.businessSavings.breakdown.reallocationSavings} OMR
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {aiInsights.summary.businessSavings.recommendationsCount.reallocation} optimization opportunities
                  </p>
                </div>
                <div className="ml-3 text-blue-600">
                  <Warehouse className="h-8 w-8" />
                </div>
              </div>
            </div>

            {/* Action Message */}
            <div className="mt-5 p-4 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg text-white">
              <div className="flex items-start space-x-3">
                <Zap className="h-6 w-6 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-lg">Take Action Now to Unlock These Savings</p>
                  <p className="text-sm text-emerald-50 mt-1">
                    Visit the AI Insights page to review detailed recommendations and start implementing cost-saving strategies.
                    Following AI predictions can improve your cash flow by <span className="font-bold">{aiInsights.summary.businessSavings.cashFlowImprovement} OMR</span> and
                    reduce operational costs by <span className="font-bold">{aiInsights.summary.businessSavings.totalAISavings} OMR</span>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Warehouses</p>
              <p className="text-3xl font-bold mt-1">{warehouses.length}</p>
            </div>
            <Warehouse className="h-12 w-12 text-blue-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Total Items</p>
              <p className="text-3xl font-bold mt-1">{totalItems}</p>
            </div>
            <Package className="h-12 w-12 text-green-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-purple-100 text-sm">Recent Movements (7 Days)</p>
              <p className="text-3xl font-bold mt-1">{movementMetrics.count}</p>
              <div className="mt-2 space-y-1">
                <p className="text-xs text-purple-100">
                  <span className="font-semibold">{movementMetrics.weeklyQuantity}</span> units moved
                </p>
                <p className="text-xs text-purple-100">
                  <span className="font-semibold">{movementMetrics.dailyVelocity}</span> units/day
                </p>
                <p className="text-xs text-purple-100">
                  Turnover: <span className="font-semibold">{movementMetrics.turnoverRate}x</span>/year
                </p>
              </div>
            </div>
            <TrendingUp className="h-12 w-12 text-purple-200" />
          </div>
        </div>

        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Low Stock Alerts</p>
              <p className="text-3xl font-bold mt-1">{lowStockItems}</p>
            </div>
            <AlertTriangle className="h-12 w-12 text-orange-200" />
          </div>
        </div>
      </div>

      {/* Map View */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Warehouse Locations</h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              {transferRecommendations.length} transfer{transferRecommendations.length !== 1 ? 's' : ''} recommended
            </span>
            <button
              onClick={() => setShowTransferRoutes(!showTransferRoutes)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                showTransferRoutes
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
              {showTransferRoutes ? 'Hide Routes' : 'Show Routes'}
            </button>
          </div>
        </div>
        <div className="h-96 rounded-lg overflow-hidden">
          <MapContainer
            center={[21.4735, 55.9754]} // Center of Oman
            zoom={6}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {warehouses.map(warehouse => {
              const stock = getWarehouseStock(warehouse.id)
              const turnover = storage.calculateWarehouseTurnover(warehouse.id)
              const warehouseShelves = shelves.filter(s => s.warehouseId === warehouse.id)
              const criticalShelves = warehouseShelves.filter(s =>
                s.temperature < s.temperatureThreshold.min || s.temperature > s.temperatureThreshold.max
              ).length

              return (
                <Marker
                  key={warehouse.id}
                  position={[warehouse.location.lat, warehouse.location.lng]}
                >
                  <Popup>
                    <div className="p-2 min-w-[250px]">
                      <h3 className="font-bold text-lg">{warehouse.name}</h3>
                      {warehouse.type && (
                        <span className="inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                          {warehouse.type}
                        </span>
                      )}
                      <p className="text-sm text-gray-600 mt-1">{warehouse.address}</p>

                      <div className="mt-2 pt-2 border-t space-y-1">
                        <p className="text-sm"><strong>Total Items:</strong> {stock}</p>
                        <p className="text-sm"><strong>Capacity:</strong> {warehouse.capacity}</p>
                        <p className="text-sm">
                          <strong>Utilization:</strong> {((stock / warehouse.capacity) * 100).toFixed(1)}%
                        </p>
                      </div>

                      <div className="mt-2 pt-2 border-t space-y-1">
                        <p className="text-sm font-semibold">Inventory Turnover</p>
                        <p className={`text-sm ${turnover.speedClass}`}>
                          <strong>Speed:</strong> {turnover.speed}
                        </p>
                        <p className="text-xs text-gray-600">
                          Rate: {turnover.turnoverRate}x per year
                        </p>
                      </div>

                      {criticalShelves > 0 && (
                        <div className="mt-2 pt-2 border-t">
                          <div className="flex items-center space-x-1 text-red-600">
                            <Thermometer className="h-4 w-4" />
                            <p className="text-sm font-semibold">
                              {criticalShelves} Critical Alert{criticalShelves > 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )
            })}

            {/* Transfer Routes */}
            {showTransferRoutes && transferRecommendations.map((transfer) => (
              <Polyline
                key={transfer.id}
                positions={[
                  [transfer.sourceLocation.lat, transfer.sourceLocation.lng],
                  [transfer.destinationLocation.lat, transfer.destinationLocation.lng]
                ]}
                pathOptions={{
                  color: getTransferColor(transfer.priority),
                  weight: getTransferWeight(transfer.priority),
                  opacity: 0.7,
                  dashArray: '10, 5'
                }}
              >
                <Popup>
                  <div className="p-2 min-w-[280px]">
                    <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                      <ArrowRight className="h-5 w-5 text-blue-600" />
                      Transfer Recommendation
                    </h3>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Priority:</span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          transfer.priority === 'critical' ? 'bg-red-100 text-red-800' :
                          transfer.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {transfer.priority.toUpperCase()}
                        </span>
                      </div>

                      <div className="pt-2 border-t">
                        <p className="text-sm font-semibold">{transfer.itemName}</p>
                        <p className="text-sm text-gray-600">Quantity: {transfer.quantity} units</p>
                      </div>

                      <div className="pt-2 border-t space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">From:</span>
                          <span className="text-sm font-medium">{transfer.sourceWarehouseName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">To:</span>
                          <span className="text-sm font-medium">{transfer.destinationWarehouseName}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t space-y-1">
                        <p className="text-sm"><strong>Distance:</strong> {transfer.distance} km</p>
                        <p className="text-sm"><strong>Est. Cost:</strong> {transfer.estimatedCost} OMR</p>
                      </div>

                      <div className="pt-2 border-t">
                        <p className="text-xs text-gray-600">{transfer.reason}</p>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Polyline>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Reservation Summary */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-6 w-6 text-primary-600" />
            <h2 className="text-xl font-bold">Active Reservations</h2>
          </div>
          <span className="text-sm text-gray-500">
            {reservations.filter(r => r.status === 'active').length} active
          </span>
        </div>

        {reservations.filter(r => r.status === 'active').length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {reservations
              .filter(r => r.status === 'active')
              .slice(0, 3)
              .map(res => (
                <div key={res.id} className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-indigo-600 uppercase">
                      {res.reservationType === 'shelf' ? 'Shelf' : 'Capacity'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(res.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-semibold text-gray-900 mb-1">{res.itemDetails.itemName}</p>
                  <p className="text-sm text-gray-600">{res.warehouseName}</p>
                  {res.reservationType === 'shelf' && (
                    <p className="text-xs text-gray-500 mt-1">Shelf: {res.shelfName}</p>
                  )}
                  {res.reservationType === 'capacity' && (
                    <p className="text-xs text-gray-500 mt-1">Capacity: {res.reservedCapacity} units</p>
                  )}
                  <div className="mt-2 pt-2 border-t border-indigo-200">
                    <p className="text-xs text-gray-600">
                      Until: {new Date(res.endDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-2" />
            <p>No active reservations</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recent Movements */}
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Recent Stock Movements</h2>
          <div className="space-y-3">
            {recentMovements.map(movement => (
              <div
                key={movement.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{movement.itemName}</p>
                  <p className="text-sm text-gray-600">{movement.warehouseName}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      movement.type === 'in'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {movement.type === 'in' ? '+' : '-'}{movement.quantity}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(movement.timestamp).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Recommendations Preview */}
        <div className="card">
          <h2 className="text-xl font-bold mb-4">AI Insights Summary</h2>
          {aiInsights && (
            <div className="space-y-3">
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600 font-medium">Critical Alerts</p>
                <p className="text-2xl font-bold text-red-800">{aiInsights.summary.critical}</p>
              </div>
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-sm text-orange-600 font-medium">High Priority</p>
                <p className="text-2xl font-bold text-orange-800">{aiInsights.summary.high}</p>
              </div>

              {aiInsights.summary.byType.expiration > 0 && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-700 font-medium">Expiration Alerts</p>
                  <p className="text-2xl font-bold text-yellow-800">{aiInsights.summary.byType.expiration}</p>
                  <p className="text-xs text-yellow-600 mt-1">Items requiring discount action</p>
                </div>
              )}

              <div className="p-4 bg-teal-50 border border-teal-200 rounded-lg">
                <p className="text-sm text-teal-600 font-medium">Environmental Alerts</p>
                <p className="text-2xl font-bold text-teal-800">{aiInsights.summary.byType.environmental || 0}</p>
              </div>
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Restock Recommendations</p>
                <p className="text-2xl font-bold text-blue-800">{aiInsights.summary.byType.restock}</p>
              </div>
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <p className="text-sm text-purple-600 font-medium">Reallocation Suggestions</p>
                <p className="text-2xl font-bold text-purple-800">{aiInsights.summary.byType.reallocation}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Environmental Monitoring for each warehouse */}
      {warehouses.map(warehouse => {
        const warehouseShelves = shelves.filter(s => s.warehouseId === warehouse.id)
        if (warehouseShelves.length === 0) return null

        return (
          <EnvironmentalMonitoring
            key={warehouse.id}
            shelves={warehouseShelves}
            warehouseName={warehouse.name}
            warehouseType={warehouse.type}
          />
        )
      })}
    </div>
  )
}

export default Dashboard
