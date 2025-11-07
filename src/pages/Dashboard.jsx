import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { Package, Warehouse, TrendingUp, AlertTriangle } from 'lucide-react'
import { storage } from '../utils/storage'
import { getAIInsights } from '../services/aiService'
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
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [movements, setMovements] = useState([])
  const [aiInsights, setAiInsights] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    setWarehouses(storage.getWarehouses())
    setItems(storage.getItems())
    setMovements(storage.getMovements())
    setAiInsights(getAIInsights())
  }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const lowStockItems = items.filter(item => item.quantity < item.minStockLevel).length
  const recentMovements = movements.slice(0, 5)

  const getWarehouseStock = (warehouseId) => {
    return items.reduce((sum, item) => {
      return sum + (item.stockByWarehouse?.[warehouseId] || 0)
    }, 0)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Inventory Dashboard</h1>
        <p className="text-gray-600 mt-1">Real-time overview of your inventory across Oman</p>
      </div>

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
            <div>
              <p className="text-purple-100 text-sm">Recent Movements</p>
              <p className="text-3xl font-bold mt-1">{movements.length}</p>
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
        <h2 className="text-xl font-bold mb-4">Warehouse Locations</h2>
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
              return (
                <Marker
                  key={warehouse.id}
                  position={[warehouse.location.lat, warehouse.location.lng]}
                >
                  <Popup>
                    <div className="p-2">
                      <h3 className="font-bold text-lg">{warehouse.name}</h3>
                      <p className="text-sm text-gray-600">{warehouse.address}</p>
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-sm"><strong>Total Items:</strong> {stock}</p>
                        <p className="text-sm"><strong>Capacity:</strong> {warehouse.capacity}</p>
                        <p className="text-sm">
                          <strong>Utilization:</strong> {((stock / warehouse.capacity) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>
        </div>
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
    </div>
  )
}

export default Dashboard
