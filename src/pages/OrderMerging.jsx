import { useState, useEffect } from 'react'
import { Merge, Package, TruckIcon, MapPin, Calendar, CheckCircle, XCircle } from 'lucide-react'
import { storage } from '../utils/storage'

const OrderMerging = () => {
  const [deliveries, setDeliveries] = useState([])
  const [selectedOrders, setSelectedOrders] = useState([])
  const [mergeProposals, setMergeProposals] = useState([])
  const [showMergeDialog, setShowMergeDialog] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    const warehouseDeliveries = storage.getWarehouseToHouseDeliveries()
    setDeliveries(warehouseDeliveries.filter(d => d.status === 'pending' || d.status === 'assigned'))
    generateMergeProposals()
  }

  const generateMergeProposals = () => {
    const pendingDeliveries = storage.getWarehouseToHouseDeliveries()
      .filter(d => d.status === 'pending' || d.status === 'assigned')

    const proposals = []

    // Group by city and warehouse
    const grouped = {}

    pendingDeliveries.forEach(delivery => {
      const key = `${delivery.warehouseId}-${delivery.city}`
      if (!grouped[key]) {
        grouped[key] = []
      }
      grouped[key].push(delivery)
    })

    // Create merge proposals for groups with 2+ deliveries
    Object.entries(grouped).forEach(([key, group]) => {
      if (group.length >= 2) {
        const totalItems = group.reduce((sum, d) => sum + (d.items?.length || 0), 0)
        const totalValue = group.reduce((sum, d) => sum + (d.totalAmount || 0), 0)

        proposals.push({
          id: `proposal-${key}`,
          warehouseId: group[0].warehouseId,
          warehouseName: group[0].warehouseName,
          city: group[0].city,
          deliveries: group,
          count: group.length,
          totalItems,
          totalValue,
          estimatedSavings: calculateSavings(group)
        })
      }
    })

    setMergeProposals(proposals)
  }

  const calculateSavings = (deliveries) => {
    // Assume merging saves 30% on delivery costs
    // Base delivery cost: 5 OMR per delivery
    const baseDeliveryCost = 5
    const separateCost = deliveries.length * baseDeliveryCost
    const mergedCost = baseDeliveryCost * 1.5 // Slightly higher for merged delivery
    return separateCost - mergedCost
  }

  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const handleSelectOrder = (orderId) => {
    if (selectedOrders.includes(orderId)) {
      setSelectedOrders(selectedOrders.filter(id => id !== orderId))
    } else {
      setSelectedOrders([...selectedOrders, orderId])
    }
  }

  const canMergeSelected = () => {
    if (selectedOrders.length < 2) return false

    const selected = deliveries.filter(d => selectedOrders.includes(d.id))
    const firstWarehouse = selected[0].warehouseId
    const firstCity = selected[0].city

    return selected.every(d => d.warehouseId === firstWarehouse && d.city === firstCity)
  }

  const handleManualMerge = () => {
    if (!canMergeSelected()) return

    const selected = deliveries.filter(d => selectedOrders.includes(d.id))
    performMerge(selected)
  }

  const handleAutoMerge = (proposal) => {
    performMerge(proposal.deliveries)
  }

  const performMerge = (deliveriesToMerge) => {
    // Create a consolidated delivery
    const mergedDelivery = {
      warehouseId: deliveriesToMerge[0].warehouseId,
      warehouseName: deliveriesToMerge[0].warehouseName,
      customerName: `Merged Delivery (${deliveriesToMerge.length} orders)`,
      customerPhone: deliveriesToMerge[0].customerPhone,
      customerEmail: deliveriesToMerge[0].customerEmail,
      deliveryAddress: `Multiple locations in ${deliveriesToMerge[0].city}`,
      city: deliveriesToMerge[0].city,
      location: deliveriesToMerge[0].location,
      items: deliveriesToMerge.flatMap(d => d.items || []),
      estimatedDelivery: deliveriesToMerge[0].estimatedDelivery,
      totalAmount: deliveriesToMerge.reduce((sum, d) => sum + (d.totalAmount || 0), 0),
      merged: true,
      originalDeliveries: deliveriesToMerge.map(d => ({
        id: d.id,
        customerName: d.customerName,
        address: d.deliveryAddress
      })),
      notes: `Consolidated delivery for ${deliveriesToMerge.length} customers in ${deliveriesToMerge[0].city}`
    }

    storage.addWarehouseToHouseDelivery(mergedDelivery)

    // Update original deliveries status
    deliveriesToMerge.forEach(d => {
      storage.updateWarehouseToHouseDelivery(d.id, {
        status: 'cancelled',
        notes: `Merged into consolidated delivery`
      })
    })

    setSelectedOrders([])
    setShowMergeDialog(false)
    loadData()

    alert(`Successfully merged ${deliveriesToMerge.length} deliveries!`)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'assigned': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Order Merging & Consolidation</h1>
            <p className="text-gray-600 mt-1">Optimize deliveries by merging orders going to the same area</p>
          </div>
          <div className="flex gap-2">
            {selectedOrders.length >= 2 && (
              <button
                onClick={handleManualMerge}
                disabled={!canMergeSelected()}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                  canMergeSelected()
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Merge className="h-4 w-4" />
                Merge Selected ({selectedOrders.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Orders</p>
              <p className="text-2xl font-bold text-gray-900">{deliveries.length}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Package className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Merge Opportunities</p>
              <p className="text-2xl font-bold text-green-600">{mergeProposals.length}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <Merge className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Selected</p>
              <p className="text-2xl font-bold text-purple-600">{selectedOrders.length}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <CheckCircle className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Potential Savings</p>
              <p className="text-2xl font-bold text-primary-600">
                {mergeProposals.reduce((sum, p) => sum + p.estimatedSavings, 0).toFixed(2)} OMR
              </p>
            </div>
            <div className="bg-primary-100 p-3 rounded-lg">
              <TruckIcon className="h-6 w-6 text-primary-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Auto Merge Proposals */}
      {mergeProposals.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Suggested Merges</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {mergeProposals.map(proposal => (
              <div key={proposal.id} className="bg-white rounded-lg shadow-sm border border-green-200 p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{proposal.warehouseName}</h3>
                    <p className="text-sm text-gray-600">{proposal.city}</p>
                  </div>
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                    Save {proposal.estimatedSavings.toFixed(2)} OMR
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-3 text-sm">
                  <div>
                    <p className="text-gray-600">Orders</p>
                    <p className="font-semibold text-gray-900">{proposal.count}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Items</p>
                    <p className="font-semibold text-gray-900">{proposal.totalItems}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Value</p>
                    <p className="font-semibold text-gray-900">{proposal.totalValue.toFixed(2)} OMR</p>
                  </div>
                </div>

                <div className="mb-3">
                  <p className="text-xs text-gray-600 mb-1">Included deliveries:</p>
                  <ul className="text-xs text-gray-700 space-y-1">
                    {proposal.deliveries.slice(0, 3).map(d => (
                      <li key={d.id}>• {d.customerName} - {d.deliveryAddress}</li>
                    ))}
                    {proposal.deliveries.length > 3 && (
                      <li className="italic text-gray-500">...and {proposal.deliveries.length - 3} more</li>
                    )}
                  </ul>
                </div>

                <button
                  onClick={() => handleAutoMerge(proposal)}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
                >
                  <Merge className="h-4 w-4" />
                  Auto-Merge These Orders
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Selection */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">All Pending Deliveries</h2>
          <p className="text-sm text-gray-600">Select multiple orders to merge manually</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedOrders(deliveries.map(d => d.id))
                      } else {
                        setSelectedOrders([])
                      }
                    }}
                    checked={selectedOrders.length === deliveries.length && deliveries.length > 0}
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Warehouse</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">City</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Value</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No pending deliveries to merge</p>
                  </td>
                </tr>
              ) : (
                deliveries.map(delivery => (
                  <tr
                    key={delivery.id}
                    className={`hover:bg-gray-50 ${selectedOrders.includes(delivery.id) ? 'bg-blue-50' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedOrders.includes(delivery.id)}
                        onChange={() => handleSelectOrder(delivery.id)}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {delivery.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {delivery.customerName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {delivery.warehouseName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {delivery.city}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {delivery.deliveryAddress}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {delivery.items?.length || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {delivery.totalAmount?.toFixed(2)} OMR
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(delivery.status)}`}>
                        {delivery.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default OrderMerging
