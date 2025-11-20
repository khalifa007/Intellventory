import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Home, MapPin, Package, Calendar, Truck, CheckCircle, XCircle, Clock } from 'lucide-react'
import { storage } from '../utils/storage'
import { QRCodeSVG } from 'react-qr-code'

const WarehouseToHouse = () => {
  const [deliveries, setDeliveries] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingDelivery, setEditingDelivery] = useState(null)
  const [selectedDelivery, setSelectedDelivery] = useState(null)
  const [showQRModal, setShowQRModal] = useState(false)
  const [formData, setFormData] = useState({
    warehouseId: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    deliveryAddress: '',
    city: '',
    lat: '',
    lng: '',
    items: [],
    deliveryDate: '',
    deliveryTime: '',
    notes: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    setDeliveries(storage.getWarehouseToHouseDeliveries())
    setWarehouses(storage.getWarehouses())
    setItems(storage.getItems())
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const warehouse = warehouses.find(w => w.id === formData.warehouseId)

    const deliveryData = {
      ...formData,
      warehouseName: warehouse?.name,
      location: {
        lat: parseFloat(formData.lat),
        lng: parseFloat(formData.lng)
      },
      estimatedDelivery: `${formData.deliveryDate}T${formData.deliveryTime}:00.000Z`,
      totalAmount: formData.items.reduce((sum, item) => {
        const itemData = items.find(i => i.id === item.itemId)
        return sum + (itemData?.price || 0) * item.quantity
      }, 0)
    }

    if (editingDelivery) {
      storage.updateWarehouseToHouseDelivery(editingDelivery.id, deliveryData)
    } else {
      storage.addWarehouseToHouseDelivery(deliveryData)
    }

    resetForm()
    loadData()
  }

  const handleEdit = (delivery) => {
    setEditingDelivery(delivery)
    const estimatedDate = new Date(delivery.estimatedDelivery)
    setFormData({
      warehouseId: delivery.warehouseId,
      customerName: delivery.customerName,
      customerPhone: delivery.customerPhone,
      customerEmail: delivery.customerEmail,
      deliveryAddress: delivery.deliveryAddress,
      city: delivery.city,
      lat: delivery.location.lat.toString(),
      lng: delivery.location.lng.toString(),
      items: delivery.items,
      deliveryDate: estimatedDate.toISOString().split('T')[0],
      deliveryTime: estimatedDate.toTimeString().substring(0, 5),
      notes: delivery.notes || ''
    })
    setShowForm(true)
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this delivery?')) {
      storage.deleteWarehouseToHouseDelivery(id)
      loadData()
    }
  }

  const handleStatusUpdate = (id, newStatus) => {
    const updates = { status: newStatus }
    if (newStatus === 'delivered') {
      updates.deliveredAt = new Date().toISOString()

      // Update inventory when delivered
      const delivery = deliveries.find(d => d.id === id)
      if (delivery) {
        delivery.items.forEach(item => {
          storage.updateItemStock(item.itemId, delivery.warehouseId, -item.quantity)
          storage.addMovement({
            itemId: item.itemId,
            itemName: item.itemName,
            warehouseId: delivery.warehouseId,
            warehouseName: delivery.warehouseName,
            type: 'out',
            quantity: item.quantity,
            reason: 'Customer Delivery',
            user: 'System'
          })
        })
      }
    }
    storage.updateWarehouseToHouseDelivery(id, updates)
    loadData()
  }

  const resetForm = () => {
    setFormData({
      warehouseId: '',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      deliveryAddress: '',
      city: '',
      lat: '',
      lng: '',
      items: [],
      deliveryDate: '',
      deliveryTime: '',
      notes: ''
    })
    setEditingDelivery(null)
    setShowForm(false)
  }

  const addItemToDelivery = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { itemId: '', itemName: '', quantity: 1 }]
    })
  }

  const removeItemFromDelivery = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index)
    setFormData({ ...formData, items: newItems })
  }

  const updateDeliveryItem = (index, field, value) => {
    const newItems = [...formData.items]
    newItems[index][field] = value

    if (field === 'itemId') {
      const item = items.find(i => i.id === value)
      newItems[index].itemName = item?.name || ''
    }

    setFormData({ ...formData, items: newItems })
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'assigned': return 'bg-blue-100 text-blue-800'
      case 'in_transit': return 'bg-purple-100 text-purple-800'
      case 'delivered': return 'bg-green-100 text-green-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />
      case 'assigned': return <Truck className="h-4 w-4" />
      case 'in_transit': return <Package className="h-4 w-4" />
      case 'delivered': return <CheckCircle className="h-4 w-4" />
      case 'cancelled': return <XCircle className="h-4 w-4" />
      default: return <Package className="h-4 w-4" />
    }
  }

  const downloadQR = (delivery) => {
    const svg = document.getElementById(`qr-${delivery.id}`)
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
      downloadLink.download = `delivery-${delivery.id}.png`
      downloadLink.href = pngFile
      downloadLink.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const omanCities = [
    { name: 'Muscat', lat: 23.5880, lng: 58.3829 },
    { name: 'Salalah', lat: 17.0151, lng: 54.0924 },
    { name: 'Sohar', lat: 24.3473, lng: 56.7085 },
    { name: 'Nizwa', lat: 22.9333, lng: 57.5333 },
    { name: 'Sur', lat: 22.5667, lng: 59.5289 },
    { name: 'Rustaq', lat: 23.3914, lng: 57.4244 },
    { name: 'Buraimi', lat: 24.2502, lng: 55.7931 },
    { name: 'Ibri', lat: 23.2256, lng: 56.5157 },
    { name: 'Bahla', lat: 22.9656, lng: 57.3000 },
    { name: 'Khasab', lat: 26.1799, lng: 56.2403 }
  ]

  const handleCitySelect = (city) => {
    setFormData({
      ...formData,
      city: city.name,
      lat: city.lat.toString(),
      lng: city.lng.toString()
    })
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Warehouse to House Deliveries</h1>
            <p className="text-gray-600 mt-1">Manage last-mile deliveries to customers</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-5 w-5" />
            New Delivery
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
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
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">
                {deliveries.filter(d => d.status === 'pending').length}
              </p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-lg">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">In Transit</p>
              <p className="text-2xl font-bold text-purple-600">
                {deliveries.filter(d => d.status === 'in_transit').length}
              </p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <Truck className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Delivered</p>
              <p className="text-2xl font-bold text-green-600">
                {deliveries.filter(d => d.status === 'delivered').length}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Value</p>
              <p className="text-2xl font-bold text-gray-900">
                {deliveries.reduce((sum, d) => sum + (d.totalAmount || 0), 0).toFixed(2)} OMR
              </p>
            </div>
            <div className="bg-gray-100 p-3 rounded-lg">
              <Home className="h-6 w-6 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {editingDelivery ? 'Edit Delivery' : 'New Delivery'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Warehouse *
                </label>
                <select
                  required
                  value={formData.warehouseId}
                  onChange={(e) => setFormData({ ...formData, warehouseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Select warehouse</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  placeholder="+968 XXXX XXXX"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.customerEmail}
                  onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  value={formData.deliveryAddress}
                  onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City *
                </label>
                <select
                  required
                  value={formData.city}
                  onChange={(e) => {
                    const selectedCity = omanCities.find(c => c.name === e.target.value)
                    if (selectedCity) handleCitySelect(selectedCity)
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Select city</option>
                  {omanCities.map(city => (
                    <option key={city.name} value={city.name}>{city.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Latitude *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Longitude *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lng}
                    onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.deliveryDate}
                  onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Time *
                </label>
                <input
                  type="time"
                  required
                  value={formData.deliveryTime}
                  onChange={(e) => setFormData({ ...formData, deliveryTime: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Items Section */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Items *
                </label>
                <button
                  type="button"
                  onClick={addItemToDelivery}
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Item
                </button>
              </div>

              {formData.items.map((item, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <select
                    required
                    value={item.itemId}
                    onChange={(e) => updateDeliveryItem(index, 'itemId', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select item</option>
                    {items.map(i => (
                      <option key={i.id} value={i.id}>{i.name} (Stock: {i.quantity})</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateDeliveryItem(index, 'quantity', parseInt(e.target.value))}
                    placeholder="Qty"
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeItemFromDelivery(index)}
                    className="px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                {editingDelivery ? 'Update Delivery' : 'Create Delivery'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deliveries List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Delivery ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Address
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Warehouse
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    <Home className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No deliveries found. Create your first warehouse-to-house delivery.</p>
                  </td>
                </tr>
              ) : (
                deliveries.map(delivery => (
                  <tr key={delivery.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {delivery.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{delivery.customerName}</div>
                      <div className="text-sm text-gray-500">{delivery.customerPhone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{delivery.deliveryAddress}</div>
                      <div className="text-sm text-gray-500">{delivery.city}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {delivery.warehouseName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {delivery.items?.length || 0} items
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {delivery.totalAmount?.toFixed(2)} OMR
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(delivery.status)}`}>
                        <span className="flex items-center gap-1">
                          {getStatusIcon(delivery.status)}
                          {delivery.status.replace('_', ' ')}
                        </span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex gap-2">
                        {delivery.status === 'pending' && (
                          <button
                            onClick={() => handleStatusUpdate(delivery.id, 'assigned')}
                            className="text-blue-600 hover:text-blue-900"
                            title="Assign to truck"
                          >
                            <Truck className="h-4 w-4" />
                          </button>
                        )}
                        {delivery.status === 'assigned' && (
                          <button
                            onClick={() => handleStatusUpdate(delivery.id, 'in_transit')}
                            className="text-purple-600 hover:text-purple-900"
                            title="Mark in transit"
                          >
                            <Package className="h-4 w-4" />
                          </button>
                        )}
                        {delivery.status === 'in_transit' && (
                          <button
                            onClick={() => handleStatusUpdate(delivery.id, 'delivered')}
                            className="text-green-600 hover:text-green-900"
                            title="Mark delivered"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedDelivery(delivery)
                            setShowQRModal(true)
                          }}
                          className="text-gray-600 hover:text-gray-900"
                          title="Show QR code"
                        >
                          <MapPin className="h-4 w-4" />
                        </button>
                        {delivery.status !== 'delivered' && (
                          <>
                            <button
                              onClick={() => handleEdit(delivery)}
                              className="text-primary-600 hover:text-primary-900"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(delivery.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQRModal && selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Delivery QR Code</h3>
            <div className="flex justify-center mb-4 p-4 bg-white rounded">
              <QRCodeSVG
                id={`qr-${selectedDelivery.id}`}
                value={JSON.stringify({
                  id: selectedDelivery.id,
                  customer: selectedDelivery.customerName,
                  address: selectedDelivery.deliveryAddress,
                  phone: selectedDelivery.customerPhone,
                  location: selectedDelivery.location
                })}
                size={256}
                level="H"
              />
            </div>
            <div className="text-sm text-gray-600 mb-4">
              <p><strong>Delivery ID:</strong> {selectedDelivery.id}</p>
              <p><strong>Customer:</strong> {selectedDelivery.customerName}</p>
              <p><strong>Address:</strong> {selectedDelivery.deliveryAddress}, {selectedDelivery.city}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadQR(selectedDelivery)}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Download QR
              </button>
              <button
                onClick={() => {
                  setShowQRModal(false)
                  setSelectedDelivery(null)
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

export default WarehouseToHouse
