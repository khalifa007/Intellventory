import { useState, useEffect } from 'react'
import { Plus, TrendingUp, TrendingDown, QrCode, Search } from 'lucide-react'
import { storage } from '../utils/storage'
import { Html5QrcodeScanner } from 'html5-qrcode'

const StockMovements = () => {
  const [movements, setMovements] = useState([])
  const [items, setItems] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [formData, setFormData] = useState({
    itemId: '',
    warehouseId: '',
    type: 'in',
    quantity: '',
    reason: ''
  })
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    let scanner = null

    if (showScanner) {
      scanner = new Html5QrcodeScanner('qr-reader', {
        qrbox: 250,
        fps: 10
      })

      scanner.render(onScanSuccess, onScanError)
    }

    return () => {
      if (scanner) {
        scanner.clear()
      }
    }
  }, [showScanner])

  const loadData = () => {
    setMovements(storage.getMovements())
    setItems(storage.getItems())
    setWarehouses(storage.getWarehouses())
  }

  const onScanSuccess = (decodedText) => {
    try {
      const data = JSON.parse(decodedText)
      if (data.id) {
        setFormData({ ...formData, itemId: data.id })
        setShowScanner(false)
        setShowForm(true)
      }
    } catch (error) {
      alert('Invalid QR code format')
    }
  }

  const onScanError = (error) => {
    // Silent error handling for continuous scanning
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const item = items.find(i => i.id === formData.itemId)
    const warehouse = warehouses.find(w => w.id === formData.warehouseId)

    if (!item || !warehouse) {
      alert('Invalid item or warehouse selection')
      return
    }

    const movementData = {
      itemId: item.id,
      itemName: item.name,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      type: formData.type,
      quantity: parseInt(formData.quantity),
      reason: formData.reason
    }

    storage.addMovement(movementData)
    resetForm()
    loadData()
  }

  const resetForm = () => {
    setFormData({ itemId: '', warehouseId: '', type: 'in', quantity: '', reason: '' })
    setShowForm(false)
  }

  const filteredMovements = movements.filter(movement =>
    movement.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    movement.warehouseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    movement.reason.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const reasons = {
    in: ['Purchase Order', 'Return', 'Transfer In', 'Restocking', 'Other'],
    out: ['Sales Order', 'Damage', 'Transfer Out', 'Customer Order', 'Other']
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock Movements</h1>
          <p className="text-gray-600 mt-1">Track inventory in and out transactions</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowScanner(!showScanner)}
            className="btn-secondary flex items-center space-x-2"
          >
            <QrCode className="h-5 w-5" />
            <span>Scan QR</span>
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Log Movement</span>
          </button>
        </div>
      </div>

      {/* QR Scanner */}
      {showScanner && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Scan Item QR Code</h2>
            <button onClick={() => setShowScanner(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
          <div id="qr-reader" className="w-full"></div>
          <p className="text-sm text-gray-600 mt-4 text-center">
            Or manually select an item from the form below
          </p>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Log Stock Movement</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Item</label>
                <select
                  required
                  className="input-field"
                  value={formData.itemId}
                  onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                >
                  <option value="">Select Item</option>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.sku}) - Stock: {item.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Warehouse</label>
                <select
                  required
                  className="input-field"
                  value={formData.warehouseId}
                  onChange={(e) => setFormData({ ...formData, warehouseId: e.target.value })}
                >
                  <option value="">Select Warehouse</option>
                  {warehouses.map(warehouse => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Movement Type</label>
                <select
                  required
                  className="input-field"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value, reason: '' })}
                >
                  <option value="in">Stock In (+)</option>
                  <option value="out">Stock Out (-)</option>
                </select>
              </div>

              <div>
                <label className="label">Quantity</label>
                <input
                  type="number"
                  required
                  min="1"
                  className="input-field"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="e.g., 10"
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Reason</label>
                <select
                  required
                  className="input-field"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                >
                  <option value="">Select Reason</option>
                  {reasons[formData.type].map(reason => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex space-x-3">
              <button type="submit" className="btn-primary">
                Log Movement
              </button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Search movements by item, warehouse, or reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Movements List */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Movement History</h2>
        <div className="space-y-3">
          {filteredMovements.map(movement => (
            <div
              key={movement.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-full ${
                  movement.type === 'in' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {movement.type === 'in' ? (
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  ) : (
                    <TrendingDown className="h-6 w-6 text-red-600" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{movement.itemName}</h3>
                  <p className="text-sm text-gray-600">{movement.warehouseName}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {movement.reason} • {new Date(movement.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-2xl font-bold ${
                  movement.type === 'in' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {movement.type === 'in' ? '+' : '-'}{movement.quantity}
                </span>
                <p className="text-xs text-gray-500 mt-1">units</p>
              </div>
            </div>
          ))}
        </div>

        {filteredMovements.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600">
              {searchTerm ? 'No movements found matching your search' : 'No movements yet'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default StockMovements
