import { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import { Truck, Navigation, Package, MapPin, Clock, AlertCircle, Play, Pause, RotateCcw } from 'lucide-react'
import { storage } from '../utils/storage'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Custom truck icon
const createTruckIcon = (status, isMoving) => {
  const color = status === 'on_time' ? '#10b981' : status === 'delayed' ? '#f59e0b' : '#ef4444'
  const opacity = isMoving ? 1 : 0.6

  return L.divIcon({
    html: `
      <div style="position: relative;">
        <div style="
          background: ${color};
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          opacity: ${opacity};
        ">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
            <path d="M16 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M1 12v5a2 2 0 0 0 2 2h3m0 0a3 3 0 1 0 6 0m-6 0a3 3 0 1 1 6 0m0 0h7m-7 0a3 3 0 0 0 6 0m-6 0v-6M1 1h13v11H1z"/>
          </svg>
        </div>
      </div>
    `,
    className: 'custom-truck-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  })
}

// Warehouse icon
const warehouseIcon = L.divIcon({
  html: `
    <div style="
      background: #3b82f6;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    ">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      </svg>
    </div>
  `,
  className: 'custom-warehouse-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12]
})

// Customer house icon
const houseIcon = L.divIcon({
  html: `
    <div style="
      background: #8b5cf6;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    ">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    </div>
  `,
  className: 'custom-house-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12]
})

// Animate truck position component
const TruckAnimator = ({ trucks, setTrucks, isSimulating }) => {
  const map = useMap()

  useEffect(() => {
    if (!isSimulating) return

    const interval = setInterval(() => {
      setTrucks(prevTrucks => prevTrucks.map(truck => {
        if (truck.status === 'delivered' || !truck.isMoving) return truck

        const route = truck.route
        const currentSegment = Math.floor(truck.progress)
        const segmentProgress = truck.progress - currentSegment

        if (currentSegment >= route.length - 1) {
          // Truck has reached destination
          return {
            ...truck,
            status: 'delivered',
            currentLocation: route[route.length - 1],
            progress: route.length - 1,
            isMoving: false,
            deliveredAt: new Date().toISOString()
          }
        }

        // Calculate new position along the route
        const start = route[currentSegment]
        const end = route[currentSegment + 1]

        const newLat = start.lat + (end.lat - start.lat) * segmentProgress
        const newLng = start.lng + (end.lng - start.lng) * segmentProgress

        // Update progress (speed can be adjusted)
        const speed = truck.speed || 0.02 // Default speed
        const newProgress = truck.progress + speed

        return {
          ...truck,
          currentLocation: { lat: newLat, lng: newLng },
          progress: newProgress,
          lastUpdate: new Date().toISOString()
        }
      }))
    }, 1000) // Update every second

    return () => clearInterval(interval)
  }, [isSimulating, setTrucks])

  return null
}

const TruckTracking = () => {
  const [trucks, setTrucks] = useState([])
  const [selectedTruck, setSelectedTruck] = useState(null)
  const [warehouses, setWarehouses] = useState([])
  const [isSimulating, setIsSimulating] = useState(false)
  const [showRoutes, setShowRoutes] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    const warehouseData = storage.getWarehouses()
    setWarehouses(warehouseData)

    // Load or generate truck data
    const savedTrucks = storage.getTrucks()
    if (savedTrucks && savedTrucks.length > 0) {
      setTrucks(savedTrucks)
    } else {
      const generatedTrucks = generateMockTrucks(warehouseData)
      setTrucks(generatedTrucks)
      storage.setTrucks(generatedTrucks)
    }
  }

  const generateMockTrucks = (warehouseData) => {
    const deliveries = storage.getWarehouseToHouseDeliveries() || []

    return [
      {
        id: 'TRK-001',
        licensePlate: 'OM-1234',
        driver: 'Ahmed Al-Balushi',
        driverPhone: '+968 9123 4567',
        type: 'Box Truck',
        capacity: '3 tons',
        status: 'on_time',
        currentLocation: { lat: 23.5880, lng: 58.3829 },
        origin: warehouseData[0],
        destination: deliveries.length > 0 ? deliveries[0] : {
          name: 'Al Khuwair Residence',
          location: { lat: 23.5933, lng: 58.4078 },
          address: 'Al Khuwair, Muscat'
        },
        route: [
          { lat: 23.5880, lng: 58.3829 },
          { lat: 23.5900, lng: 58.3900 },
          { lat: 23.5920, lng: 58.3980 },
          { lat: 23.5933, lng: 58.4078 }
        ],
        progress: 0,
        estimatedArrival: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        cargo: [
          { itemName: 'Dell Latitude 5520 Laptop', quantity: 5 },
          { itemName: 'Samsung 27" Monitor', quantity: 3 }
        ],
        speed: 0.02,
        isMoving: true,
        lastUpdate: new Date().toISOString()
      },
      {
        id: 'TRK-002',
        licensePlate: 'OM-5678',
        driver: 'Fatima Al-Said',
        driverPhone: '+968 9234 5678',
        type: 'Refrigerated Truck',
        capacity: '5 tons',
        status: 'on_time',
        currentLocation: { lat: 24.3473, lng: 56.7085 },
        origin: warehouseData[2],
        destination: warehouseData[9],
        route: [
          { lat: 24.3473, lng: 56.7085 },
          { lat: 24.5000, lng: 56.6000 },
          { lat: 25.0000, lng: 56.4000 },
          { lat: 26.1799, lng: 56.2403 }
        ],
        progress: 0,
        estimatedArrival: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        cargo: [
          { itemName: 'Refrigerated Goods', quantity: 200 }
        ],
        speed: 0.015,
        isMoving: true,
        lastUpdate: new Date().toISOString()
      },
      {
        id: 'TRK-003',
        licensePlate: 'OM-9012',
        driver: 'Mohammed Al-Hinai',
        driverPhone: '+968 9345 6789',
        type: 'Flatbed Truck',
        capacity: '10 tons',
        status: 'delayed',
        currentLocation: { lat: 22.9333, lng: 57.5333 },
        origin: warehouseData[3],
        destination: warehouseData[1],
        route: [
          { lat: 22.9333, lng: 57.5333 },
          { lat: 21.5000, lng: 57.0000 },
          { lat: 19.5000, lng: 56.0000 },
          { lat: 17.0151, lng: 54.0924 }
        ],
        progress: 0,
        estimatedArrival: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
        cargo: [
          { itemName: 'Ergonomic Office Desk', quantity: 15 }
        ],
        speed: 0.01,
        isMoving: true,
        lastUpdate: new Date().toISOString()
      },
      {
        id: 'TRK-004',
        licensePlate: 'OM-3456',
        driver: 'Ali Al-Rashid',
        driverPhone: '+968 9456 7890',
        type: 'Van',
        capacity: '1 ton',
        status: 'delivered',
        currentLocation: { lat: 23.6100, lng: 58.5450 },
        origin: warehouseData[0],
        destination: {
          name: 'Qurum Heights',
          location: { lat: 23.6100, lng: 58.5450 },
          address: 'Qurum, Muscat'
        },
        route: [
          { lat: 23.5880, lng: 58.3829 },
          { lat: 23.6000, lng: 58.4500 },
          { lat: 23.6100, lng: 58.5450 }
        ],
        progress: 2,
        estimatedArrival: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        deliveredAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        cargo: [
          { itemName: 'Office Supplies', quantity: 50 }
        ],
        speed: 0.02,
        isMoving: false,
        lastUpdate: new Date().toISOString()
      }
    ]
  }

  const handleSimulationToggle = () => {
    setIsSimulating(!isSimulating)
  }

  const handleResetSimulation = () => {
    setIsSimulating(false)
    const warehouseData = storage.getWarehouses()
    const newTrucks = generateMockTrucks(warehouseData)
    setTrucks(newTrucks)
    storage.setTrucks(newTrucks)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'on_time': return 'text-green-600 bg-green-100'
      case 'delayed': return 'text-yellow-600 bg-yellow-100'
      case 'delivered': return 'text-blue-600 bg-blue-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'on_time': return <Navigation className="h-4 w-4" />
      case 'delayed': return <AlertCircle className="h-4 w-4" />
      case 'delivered': return <Package className="h-4 w-4" />
      default: return <Truck className="h-4 w-4" />
    }
  }

  const formatTimeRemaining = (estimatedArrival) => {
    const now = new Date()
    const eta = new Date(estimatedArrival)
    const diff = eta - now

    if (diff < 0) return 'Arrived'

    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Live Truck Tracking</h1>
            <p className="text-gray-600 mt-1">Real-time GPS tracking of delivery vehicles</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetSimulation}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              onClick={handleSimulationToggle}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                isSimulating
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {isSimulating ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause Simulation
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start Simulation
                </>
              )}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Trucks</p>
                <p className="text-2xl font-bold text-gray-900">{trucks.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Truck className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">On Time</p>
                <p className="text-2xl font-bold text-green-600">
                  {trucks.filter(t => t.status === 'on_time').length}
                </p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <Navigation className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Delayed</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {trucks.filter(t => t.status === 'delayed').length}
                </p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-lg">
                <AlertCircle className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Delivered</p>
                <p className="text-2xl font-bold text-blue-600">
                  {trucks.filter(t => t.status === 'delivered').length}
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-semibold text-gray-900">Live Map</h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRoutes}
                  onChange={(e) => setShowRoutes(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm text-gray-600">Show Routes</span>
              </label>
            </div>
            <div style={{ height: '600px' }}>
              <MapContainer
                center={[21.4735, 55.9754]}
                zoom={6}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; OpenStreetMap contributors'
                />

                <TruckAnimator
                  trucks={trucks}
                  setTrucks={setTrucks}
                  isSimulating={isSimulating}
                />

                {/* Warehouse markers */}
                {warehouses.map(warehouse => (
                  <Marker
                    key={warehouse.id}
                    position={[warehouse.location.lat, warehouse.location.lng]}
                    icon={warehouseIcon}
                  >
                    <Popup>
                      <div className="p-2">
                        <h3 className="font-semibold text-sm">{warehouse.name}</h3>
                        <p className="text-xs text-gray-600">{warehouse.type}</p>
                        <p className="text-xs text-gray-500 mt-1">{warehouse.address}</p>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Truck markers and routes */}
                {trucks.map(truck => (
                  <div key={truck.id}>
                    {/* Route line */}
                    {showRoutes && (
                      <Polyline
                        positions={truck.route.map(p => [p.lat, p.lng])}
                        color={truck.status === 'on_time' ? '#10b981' : truck.status === 'delayed' ? '#f59e0b' : '#3b82f6'}
                        weight={3}
                        opacity={0.6}
                        dashArray={truck.status === 'delivered' ? '10, 10' : null}
                      />
                    )}

                    {/* Truck marker */}
                    <Marker
                      position={[truck.currentLocation.lat, truck.currentLocation.lng]}
                      icon={createTruckIcon(truck.status, truck.isMoving)}
                      eventHandlers={{
                        click: () => setSelectedTruck(truck)
                      }}
                    >
                      <Popup>
                        <div className="p-2 min-w-[200px]">
                          <h3 className="font-semibold text-sm flex items-center gap-2">
                            <Truck className="h-4 w-4" />
                            {truck.id}
                          </h3>
                          <p className="text-xs text-gray-600 mt-1">{truck.licensePlate}</p>
                          <p className="text-xs text-gray-600">Driver: {truck.driver}</p>
                          <div className="mt-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(truck.status)}`}>
                              {truck.status.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-2">
                            ETA: {formatTimeRemaining(truck.estimatedArrival)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>

                    {/* Destination marker */}
                    <Marker
                      position={[truck.destination.location.lat, truck.destination.location.lng]}
                      icon={truck.destination.id ? warehouseIcon : houseIcon}
                    >
                      <Popup>
                        <div className="p-2">
                          <h3 className="font-semibold text-sm">{truck.destination.name}</h3>
                          <p className="text-xs text-gray-600">{truck.destination.address}</p>
                        </div>
                      </Popup>
                    </Marker>
                  </div>
                ))}
              </MapContainer>
            </div>
          </div>
        </div>

        {/* Truck List */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Active Trucks</h2>
            </div>
            <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {trucks.map(truck => (
                <div
                  key={truck.id}
                  onClick={() => setSelectedTruck(truck)}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition ${
                    selectedTruck?.id === truck.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Truck className="h-5 w-5 text-gray-400" />
                      <div>
                        <h3 className="font-semibold text-sm text-gray-900">{truck.id}</h3>
                        <p className="text-xs text-gray-600">{truck.licensePlate}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${getStatusColor(truck.status)}`}>
                      {getStatusIcon(truck.status)}
                      {truck.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-gray-600 ml-7">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>{truck.destination.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>ETA: {formatTimeRemaining(truck.estimatedArrival)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      <span>{truck.cargo.length} items</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  {truck.status !== 'delivered' && (
                    <div className="mt-3 ml-7">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            truck.status === 'on_time' ? 'bg-green-600' : 'bg-yellow-600'
                          }`}
                          style={{
                            width: `${Math.min((truck.progress / (truck.route.length - 1)) * 100, 100)}%`
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Selected Truck Details */}
          {selectedTruck && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-4 p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Truck Details</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Driver:</span>
                  <span className="ml-2 font-medium">{selectedTruck.driver}</span>
                </div>
                <div>
                  <span className="text-gray-600">Phone:</span>
                  <span className="ml-2 font-medium">{selectedTruck.driverPhone}</span>
                </div>
                <div>
                  <span className="text-gray-600">Type:</span>
                  <span className="ml-2 font-medium">{selectedTruck.type}</span>
                </div>
                <div>
                  <span className="text-gray-600">Capacity:</span>
                  <span className="ml-2 font-medium">{selectedTruck.capacity}</span>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-2">Cargo</h4>
                  <ul className="space-y-1">
                    {selectedTruck.cargo.map((item, idx) => (
                      <li key={idx} className="text-xs text-gray-600">
                        • {item.itemName} (×{item.quantity})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default TruckTracking
