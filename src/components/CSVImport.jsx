import { useState } from 'react'
import { Upload, FileText, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { storage } from '../utils/storage'

const CSVImport = ({ onImportComplete }) => {
  const [importing, setImporting] = useState(false)
  const [results, setResults] = useState(null)
  const [showInstructions, setShowInstructions] = useState(false)

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setImporting(true)
    setResults(null)

    try {
      const text = await file.text()
      const rows = text.split('\n').map(row => row.split(','))

      // Skip header row
      const header = rows[0].map(h => h.trim().toLowerCase())
      const data = rows.slice(1).filter(row => row.length > 1 && row[0].trim())

      const imported = []
      const errors = []

      data.forEach((row, index) => {
        try {
          const item = {}

          header.forEach((col, i) => {
            const value = row[i]?.trim()
            switch (col) {
              case 'sku':
                item.sku = value
                break
              case 'name':
              case 'item name':
              case 'product name':
                item.name = value
                break
              case 'category':
                item.category = value
                break
              case 'quantity':
              case 'qty':
              case 'stock':
                item.quantity = parseInt(value) || 0
                break
              case 'price':
              case 'unit price':
                item.price = parseFloat(value) || 0
                break
              case 'min stock':
              case 'min stock level':
              case 'minimum stock':
                item.minStockLevel = parseInt(value) || 10
                break
              case 'expiration date':
              case 'expiry date':
                if (value) item.expirationDate = new Date(value).toISOString()
                break
            }
          })

          // Validate required fields
          if (!item.name || !item.sku) {
            errors.push({ row: index + 2, reason: 'Missing required fields (name or SKU)' })
            return
          }

          // Add item to storage
          const newItem = {
            ...item,
            stockByWarehouse: {},
            createdAt: new Date().toISOString()
          }

          storage.addItem(newItem)
          imported.push(newItem)
        } catch (error) {
          errors.push({ row: index + 2, reason: error.message })
        }
      })

      setResults({
        success: imported.length,
        errors: errors.length,
        errorDetails: errors
      })

      if (imported.length > 0 && onImportComplete) {
        onImportComplete()
      }
    } catch (error) {
      setResults({
        success: 0,
        errors: 1,
        errorDetails: [{ row: 0, reason: `Failed to parse file: ${error.message}` }]
      })
    } finally {
      setImporting(false)
      e.target.value = '' // Reset file input
    }
  }

  const downloadTemplate = () => {
    const template = `SKU,Name,Category,Quantity,Price,Min Stock,Expiration Date
ELEC-001,Sample Laptop,Electronics,100,899.99,20,2025-12-31
FURN-001,Office Chair,Furniture,50,299.99,10,2026-06-30
STAT-001,Printer Paper,Stationery,500,5.99,100,2025-03-31`

    const blob = new Blob([template], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'items_template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const downloadExcelTemplate = () => {
    // For Excel, we'll create a more structured CSV that Excel can open
    const template = `SKU,Name,Category,Quantity,Price,Min Stock,Expiration Date
ELEC-001,Sample Laptop,Electronics,100,899.99,20,2025-12-31
FURN-001,Office Chair,Furniture,50,299.99,10,2026-06-30
STAT-001,Printer Paper,Stationery,500,5.99,100,2025-03-31`

    const blob = new Blob([template], { type: 'application/vnd.ms-excel' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'items_template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Import Items from CSV/Excel</h2>
        <p className="text-sm text-gray-600">
          Upload a CSV or Excel file to bulk import inventory items
        </p>
      </div>

      {/* Instructions Toggle */}
      <button
        onClick={() => setShowInstructions(!showInstructions)}
        className="text-sm text-primary-600 hover:text-primary-700 mb-4 flex items-center gap-1"
      >
        <AlertCircle className="h-4 w-4" />
        {showInstructions ? 'Hide' : 'Show'} Instructions
      </button>

      {showInstructions && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold text-sm text-blue-900 mb-2">CSV/Excel Format Instructions:</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li><strong>Required columns:</strong> SKU, Name</li>
            <li><strong>Optional columns:</strong> Category, Quantity, Price, Min Stock, Expiration Date</li>
            <li>First row must be column headers</li>
            <li>Column names are case-insensitive</li>
            <li>Dates should be in YYYY-MM-DD format</li>
            <li>Download the template below for proper formatting</li>
          </ul>
        </div>
      )}

      {/* Download Templates */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={downloadTemplate}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2 text-sm"
        >
          <FileText className="h-4 w-4" />
          Download CSV Template
        </button>
        <button
          onClick={downloadExcelTemplate}
          className="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 flex items-center gap-2 text-sm"
        >
          <FileText className="h-4 w-4" />
          Download Excel Template
        </button>
      </div>

      {/* Upload Area */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileUpload}
          disabled={importing}
          className="hidden"
          id="csv-upload"
        />
        <label
          htmlFor="csv-upload"
          className={`cursor-pointer ${importing ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-sm font-medium text-gray-900 mb-1">
            {importing ? 'Importing...' : 'Click to upload or drag and drop'}
          </p>
          <p className="text-xs text-gray-500">CSV or Excel files only</p>
        </label>
      </div>

      {/* Results */}
      {results && (
        <div className="mt-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Import Results</h3>

            <div className="space-y-2">
              {results.success > 0 && (
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  <span className="text-sm">
                    Successfully imported {results.success} item{results.success !== 1 ? 's' : ''}
                  </span>
                </div>
              )}

              {results.errors > 0 && (
                <div className="flex items-start gap-2 text-red-700">
                  <XCircle className="h-5 w-5 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-sm font-medium">
                      {results.errors} error{results.errors !== 1 ? 's' : ''} encountered
                    </span>
                    {results.errorDetails && results.errorDetails.length > 0 && (
                      <ul className="mt-2 text-xs space-y-1">
                        {results.errorDetails.slice(0, 5).map((error, idx) => (
                          <li key={idx} className="text-red-600">
                            Row {error.row}: {error.reason}
                          </li>
                        ))}
                        {results.errorDetails.length > 5 && (
                          <li className="text-red-500 italic">
                            ...and {results.errorDetails.length - 5} more errors
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CSVImport
