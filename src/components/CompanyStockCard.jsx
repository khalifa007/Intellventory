import { Truck, Users, Tag, Building2, AlertTriangle } from 'lucide-react'

const CompanyStockCard = ({ company }) => {
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical':
        return 'border-red-500 bg-red-50'
      case 'high':
        return 'border-orange-500 bg-orange-50'
      case 'medium':
        return 'border-blue-500 bg-blue-50'
      default:
        return 'border-green-500 bg-green-50'
    }
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'supplier':
        return <Truck className="h-5 w-5 text-indigo-600" />
      case 'customer_renter':
        return <Users className="h-5 w-5 text-purple-600" />
      case 'brand_manufacturer':
        return <Tag className="h-5 w-5 text-pink-600" />
      default:
        return <Building2 className="h-5 w-5" />
    }
  }

  const getTypeLabel = (type) => {
    switch (type) {
      case 'supplier':
        return 'Supplier'
      case 'customer_renter':
        return 'Customer/Renter'
      case 'brand_manufacturer':
        return 'Brand'
      default:
        return 'Company'
    }
  }

  return (
    <div
      className={`border-l-4 bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow ${getPriorityColor(
        company.priority
      )}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          {getTypeIcon(company.type)}
          <div>
            <h3 className="font-bold text-gray-900 text-sm">{company.name}</h3>
            <span className="text-xs text-gray-600">{getTypeLabel(company.type)}</span>
          </div>
        </div>
        <span
          className={`px-2 py-1 text-xs font-semibold rounded-full ${
            company.priority === 'critical'
              ? 'bg-red-200 text-red-800'
              : company.priority === 'high'
              ? 'bg-orange-200 text-orange-800'
              : company.priority === 'medium'
              ? 'bg-blue-200 text-blue-800'
              : 'bg-green-200 text-green-800'
          }`}
        >
          {company.priority.toUpperCase()}
        </span>
      </div>

      {/* Stock Metrics - Different for each type */}
      <div className="space-y-2 mb-3">
        {company.type === 'supplier' && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Products:</span>
              <span className="font-semibold">
                {company.stockTracking.suppliedProducts.length}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Value:</span>
              <span className="font-semibold">
                {company.stockTracking.totalValue.toFixed(2)} OMR
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Utilization:</span>
              <span
                className={`font-semibold ${
                  company.stockTracking.utilizationRate > 110
                    ? 'text-red-600'
                    : company.stockTracking.utilizationRate < 50
                    ? 'text-orange-600'
                    : 'text-green-600'
                }`}
              >
                {company.stockTracking.utilizationRate}%
              </span>
            </div>
          </>
        )}

        {company.type === 'customer_renter' && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Items Stored:</span>
              <span className="font-semibold">
                {company.stockTracking.storedItems.length}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Storage Value:</span>
              <span className="font-semibold">
                {company.stockTracking.totalValue.toFixed(2)} OMR
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Capacity:</span>
              <span className="font-semibold">
                {company.stockTracking.capacityUsed}/{company.stockTracking.capacityLimit} kg (
                {company.stockTracking.utilizationRate}%)
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Monthly Revenue:</span>
              <span className="font-semibold text-green-600">
                {company.rentalInfo.monthlyRate} OMR
              </span>
            </div>
          </>
        )}

        {company.type === 'brand_manufacturer' && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Products:</span>
              <span className="font-semibold">{company.stockTracking.totalProducts}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Stock:</span>
              <span className="font-semibold">{company.stockTracking.totalQuantity} units</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Value:</span>
              <span className="font-semibold">
                {company.stockTracking.totalValue.toFixed(2)} OMR
              </span>
            </div>
          </>
        )}
      </div>

      {/* Issues */}
      {company.priorityFactors.issues && company.priorityFactors.issues.length > 0 && (
        <div className="pt-3 border-t border-gray-200">
          <p className="text-xs font-semibold text-gray-700 mb-1">Issues:</p>
          <ul className="space-y-1">
            {company.priorityFactors.issues.slice(0, 3).map((issue, idx) => (
              <li key={idx} className="text-xs text-gray-600 flex items-start">
                <AlertTriangle className="h-3 w-3 text-orange-500 mr-1 mt-0.5 flex-shrink-0" />
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default CompanyStockCard
