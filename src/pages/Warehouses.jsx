import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, MapPin, Calendar, QrCode } from 'lucide-react'
import { storage } from '../utils/storage'
import { QRCodeSVG } from 'react-qr-code'

const Warehouses = () => {
  const [warehouses, setWarehouses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState(null)
  const [selectedWarehouse, setSelectedWarehouse] = useState(null)
  const [showQRModal, setShowQRModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    type: 'Dry Storage',
    address: '',
    lat: '',
    lng: '',
    capacity: ''
  })

  const warehouseTypes = ['Cold Storage', 'Frozen', 'Refrigerated', 'Dry Storage', 'Ambient']

  useEffect(() => {
    loadWarehouses()
  }, [])

  const loadWarehouses = () => {
    setWarehouses(storage.getWarehouses())
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const warehouseData = {
      name: formData.name,
      type: formData.type,
      address: formData.address,
      location: {
        lat: parseFloat(formData.lat),
        lng: parseFloat(formData.lng)
      },
      capacity: parseInt(formData.capacity)
    }

    if (editingWarehouse) {
      storage.updateWarehouse(editingWarehouse.id, warehouseData)
    } else {
      storage.addWarehouse(warehouseData)
    }

    resetForm()
    loadWarehouses()
  }

  const handleEdit = (warehouse) => {
    setEditingWarehouse(warehouse)
    setFormData({
      name: warehouse.name,
      type: warehouse.type || 'Dry Storage',
      address: warehouse.address,
      lat: warehouse.location.lat.toString(),
      lng: warehouse.location.lng.toString(),
      capacity: warehouse.capacity.toString()
    })
    setShowForm(true)
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this warehouse?')) {
      storage.deleteWarehouse(id)
      loadWarehouses()
    }
  }

  const resetForm = () => {
    setFormData({ name: '', type: 'Dry Storage', address: '', lat: '', lng: '', capacity: '' })
    setEditingWarehouse(null)
    setShowForm(false)
  }

  const getWarehouseStock = (warehouseId) => {
    const items = storage.getItems()
    return items.reduce((sum, item) => {
      return sum + (item.stockByWarehouse?.[warehouseId] || 0)
    }, 0)
  }

  const getReservedCapacity = (warehouseId) => {
    const reservations = storage.getReservations()
    const now = new Date()

    // Filter active reservations for this warehouse
    const activeReservations = reservations.filter(r =>
      r.warehouseId === warehouseId &&
      r.status === 'active' &&
      new Date(r.endDate) >= now
    )

    // Calculate total reserved capacity
    const totalReserved = activeReservations.reduce((sum, r) => {
      if (r.reservationType === 'capacity') {
        return sum + r.reservedCapacity
      }
      return sum
    }, 0)

    return {
      count: activeReservations.length,
      capacity: totalReserved
    }
  }

  const downloadQR = (warehouse) => {
    const svg = document.getElementById(`qr-${warehouse.id}`)
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)

      const pngFile = canvas.toDataURL('image/png')
      const downloadLink = document.createElement('a')
      downloadLink.download = `warehouse-${warehouse.id}-qr.png`
      downloadLink.href = pngFile
      downloadLink.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Warehouses</h1>
          <p className="text-gray-600 mt-1">Manage your warehouse locations</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Add Warehouse</span>
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card">
          <h2 className="text-xl font-bold mb-4">
            {editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Warehouse Name</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Muscat Central Warehouse"
                />
              </div>

              <div>
                <label className="label">Warehouse Type</label>
                <select
                  required
                  className="input-field"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  {warehouseTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Capacity</label>
                <input
                  type="number"
                  required
                  className="input-field"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  placeholder="e.g., 10000"
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Address</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g., Al Qurum, Muscat, Oman"
                />
              </div>

              <div>
                <label className="label">Latitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  className="input-field"
                  value={formData.lat}
                  onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                  placeholder="e.g., 23.5880"
                />
              </div>

              <div>
                <label className="label">Longitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  className="input-field"
                  value={formData.lng}
                  onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                  placeholder="e.g., 58.3829"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button type="submit" className="btn-primary">
                {editingWarehouse ? 'Update Warehouse' : 'Add Warehouse'}
              </button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Warehouses List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {warehouses.map(warehouse => {
          const stock = getWarehouseStock(warehouse.id)
          const reserved = getReservedCapacity(warehouse.id)
          const utilization = ((stock / warehouse.capacity) * 100).toFixed(1)

          return (
            <div key={warehouse.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{warehouse.name}</h3>
                  {warehouse.type && (
                    <span className="inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                      {warehouse.type}
                    </span>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      setSelectedWarehouse(warehouse)
                      setShowQRModal(true)
                    }}
                    className="text-purple-600 hover:text-purple-800"
                    title="Show QR Code"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleEdit(warehouse)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(warehouse.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-start space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                  <span className="text-gray-600">{warehouse.address}</span>
                </div>

                <div className="pt-3 border-t space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Current Stock:</span>
                    <span className="font-semibold">{stock} units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-semibold">{warehouse.capacity} units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Utilization:</span>
                    <span className={`font-semibold ${
                      utilization > 80 ? 'text-red-600' : utilization > 60 ? 'text-orange-600' : 'text-green-600'
                    }`}>
                      {utilization}%
                    </span>
                  </div>
                </div>

                {reserved.count > 0 && (
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4 text-indigo-600" />
                        <span className="text-gray-600">Active Reservations:</span>
                      </div>
                      <span className="font-semibold text-indigo-600">{reserved.count}</span>
                    </div>
                    {reserved.capacity > 0 && (
                      <div className="flex justify-between mt-1">
                        <span className="text-gray-600 text-xs">Reserved Capacity:</span>
                        <span className="font-semibold text-xs text-indigo-600">{reserved.capacity} units</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        utilization > 80 ? 'bg-red-600' : utilization > 60 ? 'bg-orange-600' : 'bg-green-600'
                      }`}
                      style={{ width: `${Math.min(utilization, 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="text-xs text-gray-500 pt-2">
                  Coordinates: {warehouse.location.lat}, {warehouse.location.lng}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {warehouses.length === 0 && !showForm && (
        <div className="card text-center py-12">
          <p className="text-gray-600">No warehouses yet. Add your first warehouse to get started!</p>
        </div>
      )}

      {/* QR Code Modal */}
      {showQRModal && selectedWarehouse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Warehouse QR Code</h3>
            <div className="flex justify-center mb-4 p-4 bg-white rounded">
              <QRCodeSVG
                id={`qr-${selectedWarehouse.id}`}
                value={JSON.stringify({
                  id: selectedWarehouse.id,
                  name: selectedWarehouse.name,
                  type: selectedWarehouse.type,
                  address: selectedWarehouse.address,
                  location: selectedWarehouse.location,
                  capacity: selectedWarehouse.capacity
                })}
                size={256}
                level="H"
              />
            </div>
            <div className="text-sm text-gray-600 mb-4 space-y-1">
              <p><strong>Warehouse:</strong> {selectedWarehouse.name}</p>
              <p><strong>Type:</strong> {selectedWarehouse.type}</p>
              <p><strong>Address:</strong> {selectedWarehouse.address}</p>
              <p><strong>Capacity:</strong> {selectedWarehouse.capacity} units</p>
              <p className="text-xs text-gray-500 mt-2">
                Scan this QR code to access warehouse information instantly
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadQR(selectedWarehouse)}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Download QR
              </button>
              <button
                onClick={() => {
                  setShowQRModal(false)
                  setSelectedWarehouse(null)
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Warehouses
