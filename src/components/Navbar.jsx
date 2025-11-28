import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Package, Warehouse, TrendingUp, Activity, Brain, User, LogOut, Calendar, Truck, ShoppingCart, Store, QrCode, Navigation, Home, Merge, PlayCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

const Navbar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, logout } = useAuth()
  const [showLogisticsMenu, setShowLogisticsMenu] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'retailer':
        return 'bg-green-100 text-green-800'
      case 'employee':
        return 'bg-blue-100 text-blue-800'
      case 'warehouse_owner':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getRoleLabel = (role) => {
    switch (role) {
      case 'retailer':
        return 'Retailer'
      case 'employee':
        return 'Employee'
      case 'warehouse_owner':
        return 'Warehouse Owner'
      default:
        return role
    }
  }

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Activity },
    { path: '/warehouses', label: 'Warehouses', icon: Warehouse },
    { path: '/items', label: 'Items', icon: Package },
    // { path: '/shop', label: 'Shop', icon: Store },
    { path: '/marketplace', label: 'Marketplace', icon: ShoppingCart },
    { path: '/ai-recommendations', label: 'AI Insights', icon: Brain }
  ]

  const logisticsItems = [
    { path: '/truck-tracking', label: 'Truck Tracking', icon: Navigation },
    { path: '/warehouse-to-house', label: 'Home Delivery', icon: Home },
    { path: '/qr-transfers', label: 'QR Transfers', icon: QrCode },
    { path: '/order-merging', label: 'Order Merging', icon: Merge },
    { path: '/logistics-simulator', label: 'Simulator', icon: PlayCircle }
  ]

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <Package className="h-8 w-8 text-primary-600" />
            <span className="text-xl font-bold text-gray-900">
              Intellventory
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex space-x-1">
              {navItems.map(({ path, label, icon: Icon }) => {
                const isActive = location.pathname === path
                return (
                  <Link
                    key={path}
                    to={path}
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors text-sm ${
                      isActive
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-medium">{label}</span>
                  </Link>
                )
              })}

              {/* Logistics Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowLogisticsMenu(!showLogisticsMenu)}
                  onBlur={() => setTimeout(() => setShowLogisticsMenu(false), 200)}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors text-sm ${
                    logisticsItems.some(item => location.pathname === item.path)
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Truck className="h-4 w-4" />
                  <span className="font-medium">Logistics</span>
                  <span className="text-xs">▼</span>
                </button>

                {showLogisticsMenu && (
                  <div className="absolute top-full left-0 mt-1 bg-white shadow-lg rounded-lg border border-gray-200 py-1 min-w-[180px] z-50">
                    {logisticsItems.map(({ path, label, icon: Icon }) => {
                      const isActive = location.pathname === path
                      return (
                        <Link
                          key={path}
                          to={path}
                          className={`flex items-center space-x-2 px-4 py-2 hover:bg-gray-100 transition-colors ${
                            isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-700'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span className="text-sm">{label}</span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {currentUser && (
              <div className="flex items-center space-x-3 border-l pl-4">
                <div className="flex items-center space-x-2">
                  <User className="h-5 w-5 text-gray-600" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">{currentUser.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getRoleBadgeColor(currentUser.role)}`}>
                      {getRoleLabel(currentUser.role)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
