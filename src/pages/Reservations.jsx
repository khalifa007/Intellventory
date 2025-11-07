import { useState, useEffect } from 'react'
import { Calendar, Plus, X, CheckCircle, Clock, AlertCircle, Package } from 'lucide-react'
import { storage } from '../utils/storage'
import { useAuth } from '../context/AuthContext'

const Reservations = () => {
  const { currentUser } = useAuth()
  const [reservations, setReservations] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('active')
  const [formData, setFormData] = useState({
    reservationType: 'shelf',
    warehouseId: '',
    shelfId: '',
    reservedCapacity: '',
    purpose: 'incoming_shipment',
    itemId: '',
    itemName: '',
    quantity: '',
    startDate: '',
    endDate: '',
    notes: ''
  })
  const [availableShelves, setAvailableShelves] = useState([])
  const [availableCapacity, setAvailableCapacity] = useState(0)
  const [conflicts, setConflicts] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    const allReservations = storage.getReservations()
    // Filter based on user role
    if (currentUser.role === 'retailer' || currentUser.role === 'warehouse_owner') {
      const filtered = allReservations.filter(r =>
        currentUser.assignedWarehouses?.includes(r.warehouseId)
      )
      setReservations(filtered)
    } else {
      setReservations(allReservations)
    }
    setWarehouses(storage.getWarehouses())
    setItems(storage.getItems())
  }

  // Check availability when dates or warehouse change
  useEffect(() => {
    if (formData.warehouseId && formData.startDate && formData.endDate) {
      const shelves = storage.getAvailableShelves(
        formData.warehouseId,
        formData.startDate,
        formData.endDate
      )
      setAvailableShelves(shelves)

      const capacity = storage.getAvailableCapacity(
        formData.warehouseId,
        formData.startDate,
        formData.endDate
      )
      setAvailableCapacity(capacity)
    }
  }, [formData.warehouseId, formData.startDate, formData.endDate])

  const handleSubmit = (e) => {
    e.preventDefault()

    const reservation = {
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      reservationType: formData.reservationType,
      warehouseId: formData.warehouseId,
      warehouseName: warehouses.find(w => w.id === formData.warehouseId)?.name,
      ...(formData.reservationType === 'shelf' ? {
        shelfId: formData.shelfId,
        shelfName: availableShelves.find(s => s.id === formData.shelfId)?.name
      } : {
        reservedCapacity: parseInt(formData.reservedCapacity)
      }),
      purpose: formData.purpose,
      itemDetails: {
        ...(formData.itemId && { itemId: formData.itemId }),
        itemName: formData.itemName || items.find(i => i.id === formData.itemId)?.name,
        quantity: parseInt(formData.quantity)
      },
      startDate: formData.startDate,
      endDate: formData.endDate,
      notes: formData.notes
    }

    // Check conflicts
    const conflictList = storage.checkReservationConflicts(reservation)
    if (conflictList.length > 0) {
      setConflicts(conflictList)
      return
    }

    storage.addReservation(reservation)
    resetForm()
    loadData()
  }

  const handleCancel = (id) => {
    if (confirm('Are you sure you want to cancel this reservation?')) {
      storage.cancelReservation(id)
      loadData()
    }
  }

  const resetForm = () => {
    setFormData({
      reservationType: 'shelf',
      warehouseId: '',
      shelfId: '',
      reservedCapacity: '',
      purpose: 'incoming_shipment',
      itemId: '',
      itemName: '',
      quantity: '',
      startDate: '',
      endDate: '',
      notes: ''
    })
    setShowForm(false)
    setConflicts([])
  }

  const filteredReservations = filter === 'all'
    ? reservations
    : reservations.filter(r => r.status === filter)

  const getStatusBadge = (status) => {
    const badges = {
      active: { bg: 'bg-green-100', text: 'text-green-800', icon: <CheckCircle className="h-4 w-4" /> },
      completed: { bg: 'bg-blue-100', text: 'text-blue-800', icon: <CheckCircle className="h-4 w-4" /> },
      cancelled: { bg: 'bg-gray-100', text: 'text-gray-800', icon: <X className="h-4 w-4" /> },
      expired: { bg: 'bg-red-100', text: 'text-red-800', icon: <AlertCircle className="h-4 w-4" /> }
    }
    const badge = badges[status] || badges.active
    return (
      <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.icon}
        <span>{status.toUpperCase()}</span>
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-2">
            <Calendar className="h-8 w-8 text-primary-600" />
            <span>Shelf & Space Reservations</span>
          </h1>
          <p className="text-gray-600 mt-1">Reserve warehouse shelves and capacity in advance</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>New Reservation</span>
        </button>
      </div>

      {/* Reservation Form */}
      {showForm && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Create New Reservation</h2>
            <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          {conflicts.length > 0 && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-900">Reservation Conflict Detected</p>
                  <p className="text-xs text-red-700 mt-1">
                    {conflicts.length} existing reservation(s) conflict with your request. Please choose different dates or resources.
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Reservation Type */}
              <div>
                <label className="label">Reservation Type</label>
                <select
                  required
                  className="input-field"
                  value={formData.reservationType}
                  onChange={(e) => setFormData({ ...formData, reservationType: e.target.value })}
                >
                  <option value="shelf">Specific Shelf</option>
                  <option value="capacity">Warehouse Capacity</option>
                </select>
              </div>

              {/* Warehouse */}
              <div>
                <label className="label">Warehouse</label>
                <select
                  required
                  className="input-field"
                  value={formData.warehouseId}
                  onChange={(e) => setFormData({ ...formData, warehouseId: e.target.value, shelfId: '' })}
                >
                  <option value="">Select warehouse</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="label">Start Date</label>
                <input
                  type="date"
                  required
                  className="input-field"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              {/* End Date */}
              <div>
                <label className="label">End Date</label>
                <input
                  type="date"
                  required
                  className="input-field"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  min={formData.startDate || new Date().toISOString().split('T')[0]}
                />
              </div>

              {/* Conditional: Shelf Selection */}
              {formData.reservationType === 'shelf' && (
                <div>
                  <label className="label">Select Shelf ({availableShelves.length} available)</label>
                  <select
                    required
                    className="input-field"
                    value={formData.shelfId}
                    onChange={(e) => setFormData({ ...formData, shelfId: e.target.value })}
                    disabled={!formData.warehouseId || !formData.startDate}
                  >
                    <option value="">Choose a shelf</option>
                    {availableShelves.map(s => (
                      <option key={s.id} value={s.id}>{s.name} - {s.temperature}°C</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Conditional: Capacity Input */}
              {formData.reservationType === 'capacity' && (
                <div>
                  <label className="label">Reserved Capacity (Available: {availableCapacity} units)</label>
                  <input
                    type="number"
                    required
                    className="input-field"
                    value={formData.reservedCapacity}
                    onChange={(e) => setFormData({ ...formData, reservedCapacity: e.target.value })}
                    max={availableCapacity}
                    min="1"
                    placeholder="Enter capacity to reserve"
                  />
                </div>
              )}

              {/* Purpose */}
              <div>
                <label className="label">Purpose</label>
                <select
                  required
                  className="input-field"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                >
                  <option value="incoming_shipment">Incoming Shipment</option>
                  <option value="internal_transfer">Internal Transfer</option>
                </select>
              </div>

              {/* Item (optional selection) */}
              <div>
                <label className="label">Item (Optional)</label>
                <select
                  className="input-field"
                  value={formData.itemId}
                  onChange={(e) => setFormData({ ...formData, itemId: e.target.value, itemName: '' })}
                >
                  <option value="">Select item or enter manually</option>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>

              {/* Item Name (if not selected from list) */}
              {!formData.itemId && (
                <div>
                  <label className="label">Item Name</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={formData.itemName}
                    onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                    placeholder="Enter item description"
                  />
                </div>
              )}

              {/* Quantity */}
              <div>
                <label className="label">Quantity</label>
                <input
                  type="number"
                  required
                  className="input-field"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  min="1"
                  placeholder="Number of units"
                />
              </div>

              {/* Notes */}
              <div className="md:col-span-2">
                <label className="label">Notes (Optional)</label>
                <textarea
                  className="input-field"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows="3"
                  placeholder="Additional notes or special requirements"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button type="submit" className="btn-primary">
                Create Reservation
              </button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="card">
        <div className="flex space-x-2">
          {['all', 'active', 'completed', 'cancelled', 'expired'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              <span className="ml-2 text-sm">
                ({status === 'all' ? reservations.length : reservations.filter(r => r.status === status).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Reservations List */}
      <div className="space-y-4">
        {filteredReservations.map(res => (
          <div key={res.id} className="card hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <Package className="h-5 w-5 text-primary-600" />
                  <h3 className="text-lg font-bold text-gray-900">
                    {res.itemDetails.itemName}
                  </h3>
                  {getStatusBadge(res.status)}
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                    res.reservationType === 'shelf'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {res.reservationType === 'shelf' ? 'Shelf' : 'Capacity'}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                  <div>
                    <p className="text-gray-500">Warehouse</p>
                    <p className="font-semibold">{res.warehouseName}</p>
                  </div>
                  {res.reservationType === 'shelf' && (
                    <div>
                      <p className="text-gray-500">Shelf</p>
                      <p className="font-semibold">{res.shelfName}</p>
                    </div>
                  )}
                  {res.reservationType === 'capacity' && (
                    <div>
                      <p className="text-gray-500">Capacity</p>
                      <p className="font-semibold">{res.reservedCapacity} units</p>
                    </div>
                  )}
                  <div>
                    <p className="text-gray-500">Quantity</p>
                    <p className="font-semibold">{res.itemDetails.quantity} units</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Period</p>
                    <p className="font-semibold text-xs">
                      {new Date(res.startDate).toLocaleDateString()} - {new Date(res.endDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {res.notes && (
                  <p className="text-sm text-gray-600 mt-3 italic">{res.notes}</p>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  Reserved by {res.userName} ({res.userRole}) on {new Date(res.createdAt).toLocaleDateString()}
                </div>
              </div>

              {res.status === 'active' && (
                <button
                  onClick={() => handleCancel(res.id)}
                  className="ml-4 px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredReservations.length === 0 && (
        <div className="card text-center py-12">
          <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No reservations found for the selected filter.</p>
        </div>
      )}
    </div>
  )
}

export default Reservations
