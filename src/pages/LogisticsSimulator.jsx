import { useState, useEffect } from 'react'
import { Play, Pause, RotateCcw, TrendingUp, TrendingDown, Truck, Package, AlertTriangle, CheckCircle } from 'lucide-react'
import { storage } from '../utils/storage'

const LogisticsSimulator = () => {
  const [isRunning, setIsRunning] = useState(false)
  const [simulationSpeed, setSimulationSpeed] = useState(1)
  const [simulationTime, setSimulationTime] = useState(0)
  const [deliveries, setDeliveries] = useState([])
  const [trucks, setTrucks] = useState([])
  const [events, setEvents] = useState([])
  const [stats, setStats] = useState({
    totalDeliveries: 0,
    completedDeliveries: 0,
    delayedDeliveries: 0,
    avgDeliveryTime: 0,
    efficiency: 100
  })

  // Simulation scenarios
  const [scenario, setScenario] = useState('normal')
  const scenarios = {
    normal: { trafficFactor: 1, delayChance: 0.1, name: 'Normal Traffic' },
    heavy: { trafficFactor: 1.5, delayChance: 0.3, name: 'Heavy Traffic' },
    storm: { trafficFactor: 2, delayChance: 0.5, name: 'Storm Warning' },
    optimal: { trafficFactor: 0.8, delayChance: 0.05, name: 'Optimal Conditions' }
  }

  useEffect(() => {
    if (deliveries.length === 0) {
      generateInitialDeliveries()
    }
  }, [])

  useEffect(() => {
    if (!isRunning) return

    const interval = setInterval(() => {
      setSimulationTime(prev => prev + 1)
      runSimulationStep()
    }, 1000 / simulationSpeed)

    return () => clearInterval(interval)
  }, [isRunning, simulationSpeed, scenario])

  const generateInitialDeliveries = () => {
    const warehouses = storage.getWarehouses()
    const items = storage.getItems()

    const mockDeliveries = Array.from({ length: 10 }, (_, i) => ({
      id: `SIM-DEL-${i + 1}`,
      warehouseId: warehouses[Math.floor(Math.random() * warehouses.length)]?.id,
      warehouseName: warehouses[Math.floor(Math.random() * warehouses.length)]?.name,
      destination: `Customer Location ${i + 1}`,
      distance: Math.floor(Math.random() * 100) + 10,
      estimatedTime: Math.floor(Math.random() * 120) + 30,
      actualTime: 0,
      status: 'pending',
      items: [
        {
          itemId: items[Math.floor(Math.random() * items.length)]?.id,
          itemName: items[Math.floor(Math.random() * items.length)]?.name,
          quantity: Math.floor(Math.random() * 10) + 1
        }
      ],
      priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      createdAt: Date.now()
    }))

    setDeliveries(mockDeliveries)
  }

  const runSimulationStep = () => {
    setDeliveries(prev => {
      const updated = prev.map(delivery => {
        if (delivery.status === 'completed' || delivery.status === 'failed') {
          return delivery
        }

        const currentScenario = scenarios[scenario]
        const adjustedTime = delivery.actualTime + (1 * currentScenario.trafficFactor)

        // Random events
        if (Math.random() < currentScenario.delayChance / 10) {
          addEvent({
            type: 'warning',
            message: `Delivery ${delivery.id} experiencing delays`,
            time: simulationTime
          })
        }

        // Check if completed
        if (adjustedTime >= delivery.estimatedTime) {
          const isDelayed = adjustedTime > delivery.estimatedTime * 1.2

          addEvent({
            type: isDelayed ? 'warning' : 'success',
            message: `Delivery ${delivery.id} ${isDelayed ? 'completed with delays' : 'completed on time'}`,
            time: simulationTime
          })

          return {
            ...delivery,
            status: 'completed',
            actualTime: adjustedTime,
            delayed: isDelayed
          }
        }

        // Update progress
        if (delivery.status === 'pending' && adjustedTime > 5) {
          return { ...delivery, status: 'in_transit', actualTime: adjustedTime }
        }

        return { ...delivery, actualTime: adjustedTime }
      })

      // Update stats
      updateStats(updated)
      return updated
    })
  }

  const updateStats = (currentDeliveries) => {
    const completed = currentDeliveries.filter(d => d.status === 'completed')
    const delayed = completed.filter(d => d.delayed)
    const avgTime = completed.length > 0
      ? completed.reduce((sum, d) => sum + d.actualTime, 0) / completed.length
      : 0

    const efficiency = completed.length > 0
      ? ((completed.length - delayed.length) / completed.length) * 100
      : 100

    setStats({
      totalDeliveries: currentDeliveries.length,
      completedDeliveries: completed.length,
      delayedDeliveries: delayed.length,
      avgDeliveryTime: avgTime.toFixed(1),
      efficiency: efficiency.toFixed(1)
    })
  }

  const addEvent = (event) => {
    setEvents(prev => {
      const newEvents = [{
        ...event,
        id: `event-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev]
      return newEvents.slice(0, 50) // Keep last 50 events
    })
  }

  const handleStart = () => {
    setIsRunning(true)
    addEvent({
      type: 'info',
      message: `Simulation started with ${scenario} scenario`,
      time: simulationTime
    })
  }

  const handlePause = () => {
    setIsRunning(false)
    addEvent({
      type: 'info',
      message: 'Simulation paused',
      time: simulationTime
    })
  }

  const handleReset = () => {
    setIsRunning(false)
    setSimulationTime(0)
    setEvents([])
    generateInitialDeliveries()
    setStats({
      totalDeliveries: 0,
      completedDeliveries: 0,
      delayedDeliveries: 0,
      avgDeliveryTime: 0,
      efficiency: 100
    })
    addEvent({
      type: 'info',
      message: 'Simulation reset',
      time: 0
    })
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'in_transit': return 'bg-blue-100 text-blue-800'
      case 'completed': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800'
      case 'medium': return 'bg-orange-100 text-orange-800'
      case 'low': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getEventIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'error': return <AlertTriangle className="h-4 w-4 text-red-600" />
      default: return <Package className="h-4 w-4 text-blue-600" />
    }
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Logistics Simulator</h1>
            <p className="text-gray-600 mt-1">Simulate deliveries, traffic conditions, and delays</p>
          </div>
          <div className="flex gap-2">
            {!isRunning ? (
              <button
                onClick={handleStart}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <Play className="h-4 w-4" />
                Start
              </button>
            ) : (
              <button
                onClick={handlePause}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 flex items-center gap-2"
              >
                <Pause className="h-4 w-4" />
                Pause
              </button>
            )}
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Scenario
              </label>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
                disabled={isRunning}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {Object.entries(scenarios).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Simulation Speed: {simulationSpeed}x
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={simulationSpeed}
                onChange={(e) => setSimulationSpeed(parseInt(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Simulation Time
              </label>
              <div className="text-2xl font-bold text-gray-900">
                {Math.floor(simulationTime / 60)}:{(simulationTime % 60).toString().padStart(2, '0')}
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Deliveries</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalDeliveries}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{stats.completedDeliveries}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Delayed</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.delayedDeliveries}</p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Time (min)</p>
                <p className="text-2xl font-bold text-gray-900">{stats.avgDeliveryTime}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Truck className="h-6 w-6 text-gray-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Efficiency</p>
                <p className="text-2xl font-bold text-primary-600">{stats.efficiency}%</p>
              </div>
              <div className="bg-primary-100 p-3 rounded-lg">
                {stats.efficiency >= 80 ? (
                  <TrendingUp className="h-6 w-6 text-primary-600" />
                ) : (
                  <TrendingDown className="h-6 w-6 text-primary-600" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Deliveries List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Active Deliveries</h2>
            </div>
            <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {deliveries.map(delivery => (
                <div key={delivery.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-gray-900">{delivery.id}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${getPriorityColor(delivery.priority)}`}>
                        {delivery.priority}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(delivery.status)}`}>
                        {delivery.status}
                      </span>
                    </div>
                    {delivery.delayed && (
                      <span className="text-xs text-red-600 font-semibold">DELAYED</span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-gray-600 mb-2">
                    <p>From: {delivery.warehouseName}</p>
                    <p>To: {delivery.destination}</p>
                    <p>Distance: {delivery.distance} km</p>
                    <p>Est. Time: {delivery.estimatedTime} min | Actual: {delivery.actualTime.toFixed(0)} min</p>
                  </div>

                  {delivery.status !== 'completed' && delivery.status !== 'failed' && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          delivery.actualTime > delivery.estimatedTime * 1.2
                            ? 'bg-red-600'
                            : delivery.actualTime > delivery.estimatedTime
                            ? 'bg-yellow-600'
                            : 'bg-green-600'
                        }`}
                        style={{
                          width: `${Math.min((delivery.actualTime / delivery.estimatedTime) * 100, 100)}%`
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Event Log */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Event Log</h2>
            </div>
            <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {events.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No events yet. Start the simulation to see events.
                </div>
              ) : (
                events.map(event => (
                  <div key={event.id} className="p-3">
                    <div className="flex items-start gap-2">
                      {getEventIcon(event.type)}
                      <div className="flex-1">
                        <p className="text-xs text-gray-900">{event.message}</p>
                        <p className="text-xs text-gray-500 mt-1">{event.timestamp}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LogisticsSimulator
