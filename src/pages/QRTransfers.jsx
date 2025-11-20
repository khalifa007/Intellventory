import { useState, useEffect, useRef } from 'react'
import { storage } from '../utils/storage'
import QRCode from 'react-qr-code'
import { Html5Qrcode } from 'html5-qrcode'
import { QrCode, Scan, Plus, Download, ArrowRight, Package, MapPin, CheckCircle, Clock, XCircle } from 'lucide-react'

const QRTransfers = () => {
  const [transfers, setTransfers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showScanModal, setShowScanModal] = useState(false)
  const [selectedTransfer, setSelectedTransfer] = useState(null)
  const [showQRModal, setShowQRModal] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [formData, setFormData] = useState({
    sourceWarehouseId: '',
    destinationWarehouseId: '',
    itemId: '',
    quantity: 1,
    reason: '',
    requestedBy: 'System User'
  })

  const scannerRef = useRef(null)
  const html5QrCodeRef = useRef(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    setTransfers(storage.getTransfers())
    setWarehouses(storage.getWarehouses())
    setItems(storage.getItems())
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleCreateTransfer = (e) => {
    e.preventDefault()

    const sourceWarehouse = warehouses.find(w => w.id === formData.sourceWarehouseId)
    const destinationWarehouse = warehouses.find(w => w.id === formData.destinationWarehouseId)
    const item = items.find(i => i.id === formData.itemId)

    if (!sourceWarehouse || !destinationWarehouse || !item) {
      alert('Invalid transfer details')
      return
    }

    // Check if source warehouse has enough stock
    const availableStock = item.stockByWarehouse?.[formData.sourceWarehouseId] || 0
    if (availableStock < formData.quantity) {
      alert(`Insufficient stock at ${sourceWarehouse.name}. Available: ${availableStock}`)
      return
    }

    const transfer = storage.addTransfer({
      sourceWarehouseId: formData.sourceWarehouseId,
      sourceWarehouseName: sourceWarehouse.name,
      destinationWarehouseId: formData.destinationWarehouseId,
      destinationWarehouseName: destinationWarehouse.name,
      itemId: formData.itemId,
      itemName: item.name,
      quantity: parseInt(formData.quantity),
      reason: formData.reason,
      requestedBy: formData.requestedBy
    })

    setSelectedTransfer(transfer)
    setShowCreateModal(false)
    setShowQRModal(true)
    loadData()
  }

  const resetForm = () => {
    setFormData({
      sourceWarehouseId: '',
      destinationWarehouseId: '',
      itemId: '',
      quantity: 1,
      reason: '',
      requestedBy: 'System User'
    })
    setShowCreateModal(false)
  }

  const startScanning = async () => {
    setShowScanModal(true)
    setScanResult(null)

    setTimeout(async () => {
      try {
        if (html5QrCodeRef.current) {
          html5QrCodeRef.current.stop()
        }

        html5QrCodeRef.current = new Html5Qrcode('qr-reader')

        await html5QrCodeRef.current.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 }
          },
          (decodedText) => {
            handleScanSuccess(decodedText)
            stopScanning()
          },
          (errorMessage) => {
            // Ignore scan errors (happens frequently while scanning)
          }
        )
      } catch (error) {
        console.error('Error starting QR scanner:', error)
        alert('Error accessing camera. Please ensure camera permissions are granted.')
        setShowScanModal(false)
      }
    }, 100)
  }

  const stopScanning = () => {
    if (html5QrCodeRef.current) {
      html5QrCodeRef.current.stop().then(() => {
        html5QrCodeRef.current = null
      }).catch(err => {
        console.error('Error stopping scanner:', err)
      })
    }
  }

  const handleScanSuccess = (decodedText) => {
    try {
      // Parse QR code: format is "TXF{timestamp}-{source}-{dest}-{item}-{qty}"
      const parts = decodedText.split('-')
      if (parts.length >= 5) {
        const transferId = parts[0]
        const sourceId = parts[1]
        const destId = parts[2]
        const itemId = parts[3]
        const quantity = parseInt(parts[4])

        const transfer = transfers.find(t => t.qrCode === decodedText)

        if (transfer) {
          setScanResult({
            success: true,
            transfer,
            message: 'Transfer found! Ready to process.'
          })
        } else {
          setScanResult({
            success: false,
            message: 'Transfer not found in system. QR code may be invalid or transfer already processed.'
          })
        }
      } else {
        setScanResult({
          success: false,
          message: 'Invalid QR code format.'
        })
      }
    } catch (error) {
      setScanResult({
        success: false,
        message: 'Error parsing QR code: ' + error.message
      })
    }
  }

  const processScannedTransfer = () => {
    if (scanResult && scanResult.success && scanResult.transfer) {
      if (scanResult.transfer.status === 'completed') {
        alert('This transfer has already been completed.')
        return
      }

      storage.completeTransfer(scanResult.transfer.id)
      alert('Transfer completed successfully!')
      setScanResult(null)
      setShowScanModal(false)
      loadData()
    }
  }

  const downloadQR = (transferId) => {
    const svg = document.getElementById(`qr-${transferId}`)
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
      const pngFile = canvas.toDataURL('image/png')

      const downloadLink = document.createElement('a')
      downloadLink.download = `transfer-${transferId}-qr.png`
      downloadLink.href = pngFile
      downloadLink.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const getStatusConfig = (status) => {
    const configs = {
      pending: {
        label: 'Pending',
        icon: Clock,
        className: 'bg-yellow-50 text-yellow-700 border-yellow-200'
      },
      in_transit: {
        label: 'In Transit',
        icon: Package,
        className: 'bg-blue-50 text-blue-700 border-blue-200'
      },
      completed: {
        label: 'Completed',
        icon: CheckCircle,
        className: 'bg-green-50 text-green-700 border-green-200'
      },
      cancelled: {
        label: 'Cancelled',
        icon: XCircle,
        className: 'bg-red-50 text-red-700 border-red-200'
      }
    }
    return configs[status] || configs.pending
  }

  const viewQRCode = (transfer) => {
    setSelectedTransfer(transfer)
    setShowQRModal(true)
  }

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().catch(console.error)
      }
    }
  }, [])

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">QR Code Transfers</h1>
        <p className="text-gray-600">Generate and scan QR codes for warehouse transfers</p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Create Transfer
        </button>
        <button
          onClick={startScanning}
          className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          <Scan className="h-5 w-5" />
          Scan QR Code
        </button>
      </div>

      {/* Transfers List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Transfer History</h2>

          <div className="space-y-4">
            {transfers.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No transfers yet</p>
              </div>
            ) : (
              transfers.map((transfer) => {
                const statusConfig = getStatusConfig(transfer.status)
                const StatusIcon = statusConfig.icon

                return (
                  <div key={transfer.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{transfer.itemName}</h3>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusConfig.className}`}>
                            <StatusIcon className="h-3 w-3" />
                            {statusConfig.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            <span>{transfer.sourceWarehouseName}</span>
                          </div>
                          <ArrowRight className="h-4 w-4" />
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            <span>{transfer.destinationWarehouseName}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>Quantity: {transfer.quantity}</span>
                          <span>•</span>
                          <span>Requested: {new Date(transfer.requestedDate).toLocaleDateString()}</span>
                          {transfer.completedDate && (
                            <>
                              <span>•</span>
                              <span>Completed: {new Date(transfer.completedDate).toLocaleDateString()}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => viewQRCode(transfer)}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <QrCode className="h-4 w-4" />
                        View QR
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Create Transfer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Create New Transfer</h2>
            </div>

            <form onSubmit={handleCreateTransfer} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Source Warehouse *
                  </label>
                  <select
                    name="sourceWarehouseId"
                    value={formData.sourceWarehouseId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select source...</option>
                    {warehouses.map(warehouse => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Destination Warehouse *
                  </label>
                  <select
                    name="destinationWarehouseId"
                    value={formData.destinationWarehouseId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select destination...</option>
                    {warehouses.filter(w => w.id !== formData.sourceWarehouseId).map(warehouse => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Item *
                  </label>
                  <select
                    name="itemId"
                    value={formData.itemId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select item...</option>
                    {items.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name} {formData.sourceWarehouseId && `(Available: ${item.stockByWarehouse?.[formData.sourceWarehouseId] || 0})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    required
                    min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason *
                  </label>
                  <input
                    type="text"
                    name="reason"
                    value={formData.reason}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Stock rebalancing, urgent order"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Transfer & Generate QR
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Display Modal */}
      {showQRModal && selectedTransfer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Transfer QR Code</h2>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="bg-white p-6 rounded-lg inline-block">
                <QRCode
                  id={`qr-${selectedTransfer.id}`}
                  value={selectedTransfer.qrCode}
                  size={256}
                  level="H"
                />
              </div>

              <div className="text-left space-y-2 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm"><span className="font-medium">Transfer ID:</span> {selectedTransfer.id}</p>
                <p className="text-sm"><span className="font-medium">Item:</span> {selectedTransfer.itemName}</p>
                <p className="text-sm"><span className="font-medium">Quantity:</span> {selectedTransfer.quantity}</p>
                <p className="text-sm"><span className="font-medium">From:</span> {selectedTransfer.sourceWarehouseName}</p>
                <p className="text-sm"><span className="font-medium">To:</span> {selectedTransfer.destinationWarehouseName}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => downloadQR(selectedTransfer.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Download QR
                </button>
                <button
                  onClick={() => setShowQRModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Scanner Modal */}
      {showScanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Scan Transfer QR Code</h2>
            </div>

            <div className="p-6 space-y-4">
              <div id="qr-reader" className="w-full rounded-lg overflow-hidden"></div>

              {scanResult && (
                <div className={`p-4 rounded-lg ${scanResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                  <p className={`text-sm font-medium ${scanResult.success ? 'text-green-800' : 'text-red-800'} mb-2`}>
                    {scanResult.message}
                  </p>

                  {scanResult.success && scanResult.transfer && (
                    <div className="space-y-1 text-sm text-gray-700 mb-3">
                      <p><span className="font-medium">Item:</span> {scanResult.transfer.itemName}</p>
                      <p><span className="font-medium">Quantity:</span> {scanResult.transfer.quantity}</p>
                      <p><span className="font-medium">From:</span> {scanResult.transfer.sourceWarehouseName}</p>
                      <p><span className="font-medium">To:</span> {scanResult.transfer.destinationWarehouseName}</p>
                    </div>
                  )}

                  {scanResult.success && (
                    <button
                      onClick={processScannedTransfer}
                      className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Complete Transfer
                    </button>
                  )}
                </div>
              )}

              <button
                onClick={() => {
                  stopScanning()
                  setShowScanModal(false)
                  setScanResult(null)
                }}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default QRTransfers
