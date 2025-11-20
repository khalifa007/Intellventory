import { useState, useEffect } from 'react'
import { storage } from '../utils/storage'
import { Search, Package, MapPin, DollarSign, Calendar, CheckCircle, XCircle } from 'lucide-react'

const Marketplace = () => {
  const [slots, setSlots] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [warehouseFilter, setWarehouseFilter] = useState('all')
  const [showRentalModal, setShowRentalModal] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [rentalForm, setRentalForm] = useState({
    renterName: '',
    renterEmail: '',
    startDate: '',
    endDate: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    setSlots(storage.getMarketplaceSlots())
    setWarehouses(storage.getWarehouses())
  }

  const filteredSlots = slots.filter(slot => {
    const matchesSearch =
      slot.warehouseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      slot.slotType.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === 'all' || slot.status === statusFilter
    const matchesWarehouse = warehouseFilter === 'all' || slot.warehouseId === warehouseFilter

    return matchesSearch && matchesStatus && matchesWarehouse
  })

  const calculateStats = () => {
    return {
      total: slots.length,
      available: slots.filter(s => s.status === 'available').length,
      rented: slots.filter(s => s.status === 'rented').length,
      avgPrice: slots.length > 0
        ? (slots.reduce((sum, s) => sum + s.pricePerDay, 0) / slots.length).toFixed(2)
        : 0,
      totalRevenue: slots
        .filter(s => s.status === 'rented')
        .reduce((sum, s) => {
          const days = Math.max(
            1,
            (new Date(s.rentalEndDate) - new Date(s.rentalStartDate)) / (1000 * 60 * 60 * 24)
          )
          return sum + s.pricePerDay * days
        }, 0)
    }
  }

  const stats = calculateStats()

  const getSlotTypeIcon = (type) => {
    const icons = {
      pallet: 'P',
      shelf: 'S',
      cold_storage: 'C'
    }
    return icons[type] || 'S'
  }

  const getSlotTypeColor = (type) => {
    const colors = {
      pallet: 'bg-blue-100 text-blue-800',
      shelf: 'bg-green-100 text-green-800',
      cold_storage: 'bg-purple-100 text-purple-800'
    }
    return colors[type] || 'bg-gray-100 text-gray-800'
  }

  const getSlotTypeLabel = (type) => {
    const labels = {
      pallet: 'Pallet Space',
      shelf: 'Shelf Space',
      cold_storage: 'Cold Storage'
    }
    return labels[type] || type
  }

  const handleRentSlot = (slot) => {
    setSelectedSlot(slot)
    setRentalForm({
      renterName: '',
      renterEmail: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    })
    setShowRentalModal(true)
  }

  const handleReleaseSlot = (slotId) => {
    if (window.confirm('Are you sure you want to release this rental?')) {
      storage.releaseMarketplaceSlot(slotId)
      loadData()
    }
  }

  const submitRental = (e) => {
    e.preventDefault()

    storage.rentMarketplaceSlot(
      selectedSlot.id,
      `renter-${Date.now()}`,
      rentalForm.renterName,
      rentalForm.renterEmail,
      rentalForm.startDate,
      rentalForm.endDate
    )

    setShowRentalModal(false)
    setSelectedSlot(null)
    loadData()
  }

  const calculateRentalCost = () => {
    if (!selectedSlot || !rentalForm.startDate || !rentalForm.endDate) return 0

    const days = Math.max(
      1,
      (new Date(rentalForm.endDate) - new Date(rentalForm.startDate)) / (1000 * 60 * 60 * 24)
    )
    const subtotal = selectedSlot.pricePerDay * days
    const commission = subtotal * (selectedSlot.commission / 100)
    return {
      days,
      subtotal: subtotal.toFixed(2),
      commission: commission.toFixed(2),
      total: (subtotal + commission).toFixed(2)
    }
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Marketplace</h1>
        <p className="text-gray-600">Browse and rent warehouse space for your business</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Total Slots</h3>
            <Package className="h-5 w-5 text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Available</h3>
            <CheckCircle className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.available}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Rented</h3>
            <Package className="h-5 w-5 text-purple-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.rented}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Avg Price/Day</h3>
            <DollarSign className="h-5 w-5 text-orange-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {stats.avgPrice} <span className="text-sm text-gray-500">OMR</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by warehouse or slot type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Warehouses</option>
              {warehouses.map(warehouse => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="available">Available</option>
              <option value="rented">Rented</option>
            </select>
          </div>
        </div>
      </div>

      {/* Slots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSlots.length === 0 ? (
          <div className="col-span-full bg-white rounded-lg shadow p-12 text-center">
            <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No slots found</p>
          </div>
        ) : (
          filteredSlots.map((slot) => (
            <div key={slot.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-lg ${getSlotTypeColor(
                        slot.slotType
                      )} flex items-center justify-center text-xl font-bold`}
                    >
                      {getSlotTypeIcon(slot.slotType)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {getSlotTypeLabel(slot.slotType)}
                      </h3>
                      <p className="text-xs text-gray-500">Slot ID: {slot.id}</p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      slot.status === 'available'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {slot.status === 'available' ? 'Available' : 'Rented'}
                  </span>
                </div>

                {/* Warehouse */}
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                  <MapPin className="h-4 w-4" />
                  <span>{slot.warehouseName}</span>
                </div>

                {/* Specifications */}
                <div className="space-y-2 mb-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Size:</span>
                    <span className="font-medium text-gray-900">{slot.size}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium text-gray-900">{slot.capacity}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Price/Day:</span>
                    <span className="font-semibold text-blue-600">{slot.pricePerDay} OMR</span>
                  </div>
                </div>

                {/* Features */}
                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2">Features:</p>
                  <div className="flex flex-wrap gap-1">
                    {slot.features.map((feature, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rental Info or Action Button */}
                {slot.status === 'rented' ? (
                  <div className="space-y-2">
                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Renter: {slot.renterName}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {new Date(slot.rentalStartDate).toLocaleDateString()} -{' '}
                          {new Date(slot.rentalEndDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleReleaseSlot(slot.id)}
                      className="w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
                    >
                      Release Rental
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleRentSlot(slot)}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    Rent This Space
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Rental Modal */}
      {showRentalModal && selectedSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Rent Warehouse Space</h2>
            </div>

            <form onSubmit={submitRental} className="p-6 space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">
                  {getSlotTypeLabel(selectedSlot.slotType)}
                </h3>
                <p className="text-sm text-gray-600">{selectedSlot.warehouseName}</p>
                <p className="text-sm text-gray-600">
                  Size: {selectedSlot.size} | Capacity: {selectedSlot.capacity}
                </p>
                <p className="text-lg font-bold text-blue-600 mt-2">
                  {selectedSlot.pricePerDay} OMR/day
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  value={rentalForm.renterName}
                  onChange={(e) => setRentalForm({ ...rentalForm, renterName: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={rentalForm.renterEmail}
                  onChange={(e) => setRentalForm({ ...rentalForm, renterEmail: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={rentalForm.startDate}
                    onChange={(e) => setRentalForm({ ...rentalForm, startDate: e.target.value })}
                    required
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    value={rentalForm.endDate}
                    onChange={(e) => setRentalForm({ ...rentalForm, endDate: e.target.value })}
                    required
                    min={rentalForm.startDate}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Cost Breakdown */}
              {rentalForm.startDate && rentalForm.endDate && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                  <h4 className="font-semibold text-gray-900 mb-2">Cost Breakdown</h4>
                  <div className="flex justify-between text-sm">
                    <span>Duration:</span>
                    <span className="font-medium">{calculateRentalCost().days} days</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span className="font-medium">{calculateRentalCost().subtotal} OMR</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Commission ({selectedSlot.commission}%):</span>
                    <span className="font-medium">{calculateRentalCost().commission} OMR</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-blue-600 pt-2 border-t border-blue-300">
                    <span>Total:</span>
                    <span>{calculateRentalCost().total} OMR</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Confirm Rental
                </button>
                <button
                  type="button"
                  onClick={() => setShowRentalModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Marketplace
