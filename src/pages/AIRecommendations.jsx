import { useState, useEffect } from 'react'
import { Brain, AlertTriangle, TrendingUp, RefreshCw, Package, ArrowRightLeft, Clock, DollarSign, Percent, Target, TrendingUp as TrendUp, TrendingDown, Building2 } from 'lucide-react'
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
import CompanyStockCard from '../components/CompanyStockCard'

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
  const [companyFilter, setCompanyFilter] = useState('all')
  const [companyPriorityFilter, setCompanyPriorityFilter] = useState('all')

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

  const { recommendations, summary, companyStocks } = aiData

  const filteredRecommendations = filter === 'all'
    ? recommendations
    : recommendations.filter(r => r.priority === filter)

  // Filter companies by both type and priority
  let filteredCompanies = companyStocks || []

  if (companyFilter !== 'all') {
    filteredCompanies = filteredCompanies.filter(c => c.type === companyFilter)
  }

  if (companyPriorityFilter !== 'all') {
    filteredCompanies = filteredCompanies.filter(c => c.priority === companyPriorityFilter)
  }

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
      case 'expiration':
        return <Clock className="h-5 w-5" />
      case 'environmental':
        return <AlertTriangle className="h-5 w-5" />
      default:
        return <AlertTriangle className="h-5 w-5" />
    }
  }

  // Chart data for company stock levels - showing companies by priority
  const criticalCompanies = companyStocks?.filter(c => c.priority === 'critical') || []
  const highCompanies = companyStocks?.filter(c => c.priority === 'high') || []
  const mediumCompanies = companyStocks?.filter(c => c.priority === 'medium') || []
  const lowPriorityCompanies = companyStocks?.filter(c => c.priority === 'low') || []

  const stockChartData = {
    labels: ['Critical', 'High', 'Medium', 'Low'],
    datasets: [
      {
        label: 'Suppliers',
        data: [
          criticalCompanies.filter(c => c.type === 'supplier').length,
          highCompanies.filter(c => c.type === 'supplier').length,
          mediumCompanies.filter(c => c.type === 'supplier').length,
          lowPriorityCompanies.filter(c => c.type === 'supplier').length
        ],
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
        borderColor: 'rgba(99, 102, 241, 1)',
        borderWidth: 1
      },
      {
        label: 'Customers/Renters',
        data: [
          criticalCompanies.filter(c => c.type === 'customer_renter').length,
          highCompanies.filter(c => c.type === 'customer_renter').length,
          mediumCompanies.filter(c => c.type === 'customer_renter').length,
          lowPriorityCompanies.filter(c => c.type === 'customer_renter').length
        ],
        backgroundColor: 'rgba(168, 85, 247, 0.5)',
        borderColor: 'rgba(168, 85, 247, 1)',
        borderWidth: 1
      },
      {
        label: 'Brands',
        data: [
          criticalCompanies.filter(c => c.type === 'brand_manufacturer').length,
          highCompanies.filter(c => c.type === 'brand_manufacturer').length,
          mediumCompanies.filter(c => c.type === 'brand_manufacturer').length,
          lowPriorityCompanies.filter(c => c.type === 'brand_manufacturer').length
        ],
        backgroundColor: 'rgba(236, 72, 153, 0.5)',
        borderColor: 'rgba(236, 72, 153, 1)',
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

      {/* AI Accuracy Header */}
      {summary.aiAccuracy && summary.aiAccuracy.totalEvaluated > 0 && (
        <div className="card bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <Target className="h-8 w-8" />
                <div>
                  <h2 className="text-2xl font-bold">AI Prediction Accuracy</h2>
                  <p className="text-indigo-100 text-sm">Machine Learning Performance Metrics</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Overall Accuracy */}
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                  <p className="text-indigo-100 text-xs uppercase font-semibold mb-1">Overall Accuracy</p>
                  <p className="text-4xl font-bold">{summary.aiAccuracy.overallAccuracy}%</p>
                  <div className="flex items-center space-x-1 mt-2">
                    {summary.aiAccuracy.trend === 'improving' && (
                      <>
                        <TrendUp className="h-4 w-4 text-green-300" />
                        <span className="text-xs text-green-300">Improving</span>
                      </>
                    )}
                    {summary.aiAccuracy.trend === 'declining' && (
                      <>
                        <TrendingDown className="h-4 w-4 text-orange-300" />
                        <span className="text-xs text-orange-300">Declining</span>
                      </>
                    )}
                    {summary.aiAccuracy.trend === 'neutral' && (
                      <span className="text-xs text-indigo-100">Stable</span>
                    )}
                  </div>
                </div>

                {/* Revenue Accuracy */}
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <p className="text-indigo-100 text-xs uppercase font-semibold mb-1">Revenue Prediction</p>
                  <p className="text-3xl font-bold">{summary.aiAccuracy.breakdown.revenueAccuracy}%</p>
                  <p className="text-xs text-indigo-200 mt-1">Revenue accuracy</p>
                </div>

                {/* Quantity Accuracy */}
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <p className="text-indigo-100 text-xs uppercase font-semibold mb-1">Quantity Prediction</p>
                  <p className="text-3xl font-bold">{summary.aiAccuracy.breakdown.quantityAccuracy}%</p>
                  <p className="text-xs text-indigo-200 mt-1">Units sold accuracy</p>
                </div>

                {/* Financial Impact */}
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <p className="text-indigo-100 text-xs uppercase font-semibold mb-1">Financial Impact</p>
                  <p className="text-3xl font-bold">{summary.aiAccuracy.breakdown.financialImpactAccuracy}%</p>
                  <p className="text-xs text-indigo-200 mt-1">Savings accuracy</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-indigo-100">
                  Based on {summary.aiAccuracy.totalEvaluated} evaluated recommendation{summary.aiAccuracy.totalEvaluated !== 1 ? 's' : ''}
                </span>
                <span className="text-indigo-100">
                  Last updated: {new Date(summary.aiAccuracy.lastUpdated).toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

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
          <h2 className="text-xl font-bold mb-4">Company Stock Level Analysis</h2>
          <p className="text-sm text-gray-600 mb-4">Distribution of companies across priority levels</p>
          <Bar data={stockChartData} options={{ responsive: true, maintainAspectRatio: true }} />
        </div>
        <div className="card">
          <h2 className="text-xl font-bold mb-4">7-Day Movement Trend</h2>
          <Line data={movementTrend} options={{ responsive: true, maintainAspectRatio: true }} />
        </div>
      </div>

      {/* Company Stock Tracking Section */}
      {companyStocks && companyStocks.length > 0 && (
        <div className="card bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200">
          <div className="flex items-center space-x-3 mb-6">
            <Building2 className="h-8 w-8 text-indigo-600" />
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Company Stock Level Tracking</h2>
              <p className="text-gray-600">Monitor inventory levels across suppliers, customers, and brands</p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-sm text-gray-600">Total Companies</p>
              <p className="text-2xl font-bold text-gray-900">{summary.companyStocks.total}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-sm text-red-600">Critical</p>
              <p className="text-2xl font-bold text-red-600">{summary.companyStocks.critical}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-sm text-orange-600">High Priority</p>
              <p className="text-2xl font-bold text-orange-600">{summary.companyStocks.high}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-sm text-blue-600">Needs Attention</p>
              <p className="text-2xl font-bold text-blue-600">{summary.companyStocks.medium}</p>
            </div>
          </div>

          {/* Priority Filter Row */}
          <div className="mb-4">
            <p className="text-sm font-semibold text-gray-700 mb-2">Filter by Priority:</p>
            <div className="flex space-x-2 overflow-x-auto">
              {['all', 'critical', 'high', 'medium', 'low'].map(priority => (
                <button
                  key={priority}
                  onClick={() => setCompanyPriorityFilter(priority)}
                  className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                    companyPriorityFilter === priority
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-indigo-100'
                  }`}
                >
                  {priority === 'all' ? 'All' : priority.charAt(0).toUpperCase() + priority.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Company Type Filter Row */}
          <div className="mb-4">
            <p className="text-sm font-semibold text-gray-700 mb-2">Filter by Type:</p>
            <div className="flex space-x-2 overflow-x-auto">
              <button
                onClick={() => setCompanyFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  companyFilter === 'all' ? 'bg-purple-600 text-white' : 'bg-white text-gray-700 hover:bg-purple-100'
                }`}
              >
                All Companies ({companyStocks.length})
              </button>
              <button
                onClick={() => setCompanyFilter('supplier')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  companyFilter === 'supplier' ? 'bg-purple-600 text-white' : 'bg-white text-gray-700 hover:bg-purple-100'
                }`}
              >
                Suppliers ({summary.companyStocks.byType.suppliers})
              </button>
              <button
                onClick={() => setCompanyFilter('customer_renter')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  companyFilter === 'customer_renter' ? 'bg-purple-600 text-white' : 'bg-white text-gray-700 hover:bg-purple-100'
                }`}
              >
                Customers/Renters ({summary.companyStocks.byType.renters})
              </button>
              <button
                onClick={() => setCompanyFilter('brand_manufacturer')}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  companyFilter === 'brand_manufacturer' ? 'bg-purple-600 text-white' : 'bg-white text-gray-700 hover:bg-purple-100'
                }`}
              >
                Brands ({summary.companyStocks.byType.brands})
              </button>
            </div>
          </div>

          {/* Company Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCompanies.length > 0 ? (
              filteredCompanies.map(company => (
                <CompanyStockCard key={company.id} company={company} />
              ))
            ) : (
              <div className="col-span-full text-center py-8 text-gray-500">
                No companies found with the selected filters
              </div>
            )}
          </div>
        </div>
      )}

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

                    {rec.type === 'expiration' && rec.savingsAmount && (
                      <>
                        <div>
                          <p className="text-gray-500">Expires In</p>
                          <p className="font-semibold text-red-600">{rec.daysUntilExpiration} days</p>
                          <p className="text-xs text-gray-600">{rec.expirationDateStr}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Quantity</p>
                          <p className="font-semibold">{rec.quantity} units</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Potential Loss</p>
                          <p className="font-semibold text-red-600">{rec.potentialLoss} OMR</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Recommended Discount</p>
                          <p className="font-semibold text-orange-600">{rec.discountPercentage}%</p>
                        </div>
                      </>
                    )}

                    {rec.type === 'environmental' && rec.currentTemp && (
                      <>
                        <div>
                          <p className="text-gray-500">Warehouse</p>
                          <p className="font-semibold">{rec.warehouseName}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Shelf</p>
                          <p className="font-semibold">{rec.shelfName}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Current Temp</p>
                          <p className="font-semibold text-red-600">{rec.currentTemp}°C</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Safe Range</p>
                          <p className="font-semibold">{rec.safeRange?.min}°C - {rec.safeRange?.max}°C</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Financial Impact Prediction for Expiration Alerts */}
                {rec.type === 'expiration' && rec.impactPrediction && (
                  <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-yellow-50 border-l-4 border-green-500 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <DollarSign className="h-6 w-6 text-green-600 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center space-x-2">
                          <span>Financial Impact Prediction</span>
                          {rec.urgencyLevel && (
                            <span className={`px-2 py-0.5 text-xs rounded-full font-bold ${
                              rec.urgencyLevel === 'URGENT' ? 'bg-red-200 text-red-800' :
                              rec.urgencyLevel === 'CRITICAL' ? 'bg-orange-200 text-orange-800' :
                              'bg-yellow-200 text-yellow-800'
                            }`}>
                              {rec.urgencyLevel}
                            </span>
                          )}
                        </h4>
                        <p className="text-sm text-gray-700 mb-3">{rec.impactPrediction}</p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                          <div className="bg-white p-3 rounded-lg shadow-sm">
                            <div className="flex items-center space-x-2 mb-1">
                              <DollarSign className="h-4 w-4 text-green-600" />
                              <p className="text-xs text-gray-500">Potential Savings</p>
                            </div>
                            <p className="text-xl font-bold text-green-600">{rec.savingsAmount} OMR</p>
                            <p className="text-xs text-gray-600 mt-1">{rec.savingsPercentage}% recovery</p>
                          </div>

                          <div className="bg-white p-3 rounded-lg shadow-sm">
                            <div className="flex items-center space-x-2 mb-1">
                              <Percent className="h-4 w-4 text-orange-600" />
                              <p className="text-xs text-gray-500">Discount Strategy</p>
                            </div>
                            <p className="text-xl font-bold text-orange-600">{rec.discountPercentage}% OFF</p>
                            <p className="text-xs text-gray-600 mt-1">Price: {rec.discountedPrice} OMR/unit</p>
                          </div>

                          <div className="bg-white p-3 rounded-lg shadow-sm">
                            <div className="flex items-center space-x-2 mb-1">
                              <Clock className="h-4 w-4 text-blue-600" />
                              <p className="text-xs text-gray-500">Action Date</p>
                            </div>
                            <p className="text-lg font-bold text-blue-600">{rec.actionDate}</p>
                            <p className="text-xs text-gray-600 mt-1">Start promotion by this date</p>
                          </div>
                        </div>

                        {rec.actionRequired && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm font-medium text-blue-900">
                              <strong>Action Required:</strong> {rec.actionRequired}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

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
