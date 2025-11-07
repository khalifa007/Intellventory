import { useState, useEffect } from 'react'
import { Brain, AlertTriangle, TrendingUp, RefreshCw, Package, ArrowRightLeft } from 'lucide-react'
import { getAIInsights } from '../services/aiService'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import { storage } from '../utils/storage'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

const AIRecommendations = () => {
  const [aiData, setAiData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    loadRecommendations()
  }, [])

  const loadRecommendations = () => {
    setLoading(true)
    setTimeout(() => {
      const data = getAIInsights()
      setAiData(data)
      setLoading(false)
    }, 500)
  }

  if (!aiData) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Generating AI insights...</p>
        </div>
      </div>
    )
  }

  const { recommendations, summary } = aiData

  const filteredRecommendations = filter === 'all'
    ? recommendations
    : recommendations.filter(r => r.priority === filter)

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case 'high':
        return <AlertTriangle className="h-5 w-5 text-orange-600" />
      case 'medium':
        return <TrendingUp className="h-5 w-5 text-blue-600" />
      default:
        return <Package className="h-5 w-5 text-gray-600" />
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-50 border-red-200'
      case 'high':
        return 'bg-orange-50 border-orange-200'
      case 'medium':
        return 'bg-blue-50 border-blue-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'restock':
        return <Package className="h-5 w-5" />
      case 'reallocation':
        return <ArrowRightLeft className="h-5 w-5" />
      case 'demand':
        return <TrendingUp className="h-5 w-5" />
      default:
        return <AlertTriangle className="h-5 w-5" />
    }
  }

  // Chart data for stock levels
  const items = storage.getItems()
  const lowStockItems = items.filter(i => i.quantity < i.minStockLevel).slice(0, 10)

  const stockChartData = {
    labels: lowStockItems.map(i => i.name.substring(0, 20)),
    datasets: [
      {
        label: 'Current Stock',
        data: lowStockItems.map(i => i.quantity),
        backgroundColor: 'rgba(239, 68, 68, 0.5)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 1
      },
      {
        label: 'Minimum Stock',
        data: lowStockItems.map(i => i.minStockLevel),
        backgroundColor: 'rgba(34, 197, 94, 0.5)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 1
      }
    ]
  }

  // Movement trend data
  const movements = storage.getMovements().slice(0, 30)
  const last7Days = [...Array(7)].map((_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })

  const movementTrend = {
    labels: last7Days,
    datasets: [
      {
        label: 'Stock In',
        data: last7Days.map((_, i) => {
          const date = new Date()
          date.setDate(date.getDate() - (6 - i))
          const dayMovements = movements.filter(m => {
            const mDate = new Date(m.timestamp)
            return mDate.toDateString() === date.toDateString() && m.type === 'in'
          })
          return dayMovements.reduce((sum, m) => sum + m.quantity, 0)
        }),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.5)',
        tension: 0.4
      },
      {
        label: 'Stock Out',
        data: last7Days.map((_, i) => {
          const date = new Date()
          date.setDate(date.getDate() - (6 - i))
          const dayMovements = movements.filter(m => {
            const mDate = new Date(m.timestamp)
            return mDate.toDateString() === date.toDateString() && m.type === 'out'
          })
          return dayMovements.reduce((sum, m) => sum + m.quantity, 0)
        }),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.5)',
        tension: 0.4
      }
    ]
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
            <Brain className="h-8 w-8 text-primary-600" />
            <span>AI Insights & Recommendations</span>
          </h1>
          <p className="text-gray-600 mt-1">Smart recommendations based on inventory patterns and demand analysis</p>
        </div>
        <button
          onClick={loadRecommendations}
          disabled={loading}
          className="btn-primary flex items-center space-x-2"
        >
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <p className="text-purple-100 text-sm">Total Insights</p>
          <p className="text-3xl font-bold mt-1">{summary.totalRecommendations}</p>
        </div>
        <div className="card bg-gradient-to-br from-red-500 to-red-600 text-white">
          <p className="text-red-100 text-sm">Critical</p>
          <p className="text-3xl font-bold mt-1">{summary.critical}</p>
        </div>
        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <p className="text-orange-100 text-sm">High Priority</p>
          <p className="text-3xl font-bold mt-1">{summary.high}</p>
        </div>
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <p className="text-blue-100 text-sm">Medium</p>
          <p className="text-3xl font-bold mt-1">{summary.medium}</p>
        </div>
        <div className="card bg-gradient-to-br from-gray-500 to-gray-600 text-white">
          <p className="text-gray-100 text-sm">Low Priority</p>
          <p className="text-3xl font-bold mt-1">{summary.low}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Low Stock Items Analysis</h2>
          <Bar data={stockChartData} options={{ responsive: true, maintainAspectRatio: true }} />
        </div>
        <div className="card">
          <h2 className="text-xl font-bold mb-4">7-Day Movement Trend</h2>
          <Line data={movementTrend} options={{ responsive: true, maintainAspectRatio: true }} />
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex space-x-2">
          {['all', 'critical', 'high', 'medium', 'low'].map(priority => (
            <button
              key={priority}
              onClick={() => setFilter(priority)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === priority
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {priority.charAt(0).toUpperCase() + priority.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        {filteredRecommendations.map(rec => (
          <div
            key={rec.id}
            className={`card border-l-4 ${getPriorityColor(rec.priority)}`}
          >
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 mt-1">
                {getPriorityIcon(rec.priority)}
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                      {getTypeIcon(rec.type)}
                      <span>{rec.title}</span>
                    </h3>
                    <p className="text-gray-700 mt-2">{rec.description}</p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full uppercase ${
                    rec.priority === 'critical' ? 'bg-red-200 text-red-800' :
                    rec.priority === 'high' ? 'bg-orange-200 text-orange-800' :
                    rec.priority === 'medium' ? 'bg-blue-200 text-blue-800' :
                    'bg-gray-200 text-gray-800'
                  }`}>
                    {rec.priority}
                  </span>
                </div>

                {/* Type-specific details */}
                <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {rec.type === 'restock' && (
                      <>
                        <div>
                          <p className="text-gray-500">Current Stock</p>
                          <p className="font-semibold">{rec.currentStock}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Minimum Required</p>
                          <p className="font-semibold">{rec.minStock}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Recommended Order</p>
                          <p className="font-semibold text-green-600">{rec.recommendedOrder} units</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Estimated Cost</p>
                          <p className="font-semibold">{rec.estimatedCost?.toFixed(2)} OMR</p>
                        </div>
                      </>
                    )}

                    {rec.type === 'reallocation' && (
                      <>
                        <div>
                          <p className="text-gray-500">From</p>
                          <p className="font-semibold">{rec.fromWarehouse}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">To</p>
                          <p className="font-semibold">{rec.toWarehouse}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Transfer Quantity</p>
                          <p className="font-semibold text-blue-600">{rec.transferQuantity} units</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Item</p>
                          <p className="font-semibold">{rec.itemName}</p>
                        </div>
                      </>
                    )}

                    {rec.type === 'demand' && (
                      <>
                        <div>
                          <p className="text-gray-500">Outflow</p>
                          <p className="font-semibold text-red-600">{rec.outflow} units</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Inflow</p>
                          <p className="font-semibold text-green-600">{rec.inflow} units</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Turnover Rate</p>
                          <p className="font-semibold">{rec.turnoverRate}%</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Recommended Increase</p>
                          <p className="font-semibold text-blue-600">+{rec.recommendedIncrease} units</p>
                        </div>
                      </>
                    )}

                    {rec.type === 'slow-moving' && (
                      <>
                        <div>
                          <p className="text-gray-500">Current Stock</p>
                          <p className="font-semibold">{rec.currentStock}</p>
                        </div>
                        <div className="md:col-span-3">
                          <p className="text-gray-500">Suggested Action</p>
                          <p className="font-semibold">{rec.suggestedAction}</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-500 mt-3">
                  Generated: {new Date(rec.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredRecommendations.length === 0 && (
        <div className="card text-center py-12">
          <Brain className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No recommendations found for the selected filter.</p>
        </div>
      )}
    </div>
  )
}

export default AIRecommendations
