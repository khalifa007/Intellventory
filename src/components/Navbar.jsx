import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Package, Warehouse, TrendingUp, Activity, Brain, User, LogOut, Calendar, Truck, ShoppingCart, Store, QrCode } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, logout } = useAuth()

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
    { path: '/movements', label: 'Movements', icon: TrendingUp },
    { path: '/suppliers', label: 'Suppliers', icon: Truck },
    { path: '/purchase-orders', label: 'Orders', icon: ShoppingCart },
    { path: '/marketplace', label: 'Marketplace', icon: Store },
    { path: '/qr-transfers', label: 'QR Transfers', icon: QrCode },
    { path: '/reservations', label: 'Reservations', icon: Calendar },
    { path: '/ai-recommendations', label: 'AI Insights', icon: Brain }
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
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{label}</span>
                  </Link>
                )
              })}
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
