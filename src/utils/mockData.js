import { storage } from './storage'

// Oman warehouse locations
const mockWarehouses = [
  {
    id: '1',
    name: 'Muscat Central Warehouse',
    location: { lat: 23.5880, lng: 58.3829 },
    address: 'Al Qurum, Muscat, Oman',
    capacity: 10000,
    createdAt: new Date('2024-01-15').toISOString()
  },
  {
    id: '2',
    name: 'Salalah Distribution Center',
    location: { lat: 17.0151, lng: 54.0924 },
    address: 'Salalah, Dhofar, Oman',
    capacity: 7500,
    createdAt: new Date('2024-02-20').toISOString()
  },
  {
    id: '3',
    name: 'Sohar Industrial Warehouse',
    location: { lat: 24.3473, lng: 56.7085 },
    address: 'Sohar Industrial Area, Oman',
    capacity: 12000,
    createdAt: new Date('2024-03-10').toISOString()
  },
  {
    id: '4',
    name: 'Nizwa Regional Hub',
    location: { lat: 22.9333, lng: 57.5333 },
    address: 'Nizwa, Ad Dakhiliyah, Oman',
    capacity: 5000,
    createdAt: new Date('2024-04-05').toISOString()
  }
]

const mockItems = [
  {
    id: '101',
    sku: 'ELEC-LAP-001',
    name: 'Dell Latitude 5520 Laptop',
    category: 'Electronics',
    quantity: 145,
    minStockLevel: 50,
    price: 899.99,
    stockByWarehouse: { '1': 60, '2': 25, '3': 40, '4': 20 },
    createdAt: new Date('2024-05-01').toISOString()
  },
  {
    id: '102',
    sku: 'ELEC-MON-002',
    name: 'Samsung 27" Monitor',
    category: 'Electronics',
    quantity: 89,
    minStockLevel: 40,
    price: 299.99,
    stockByWarehouse: { '1': 35, '2': 20, '3': 25, '4': 9 },
    createdAt: new Date('2024-05-05').toISOString()
  },
  {
    id: '103',
    sku: 'FURN-DESK-001',
    name: 'Ergonomic Office Desk',
    category: 'Furniture',
    quantity: 52,
    minStockLevel: 30,
    price: 449.99,
    stockByWarehouse: { '1': 20, '2': 12, '3': 15, '4': 5 },
    createdAt: new Date('2024-05-10').toISOString()
  },
  {
    id: '104',
    sku: 'FURN-CHAIR-002',
    name: 'Herman Miller Aeron Chair',
    category: 'Furniture',
    quantity: 28,
    minStockLevel: 25,
    price: 1299.99,
    stockByWarehouse: { '1': 10, '2': 5, '3': 8, '4': 5 },
    createdAt: new Date('2024-05-12').toISOString()
  },
  {
    id: '105',
    sku: 'STAT-PEN-001',
    name: 'Premium Ballpoint Pens (Box of 50)',
    category: 'Stationery',
    quantity: 320,
    minStockLevel: 100,
    price: 24.99,
    stockByWarehouse: { '1': 120, '2': 80, '3': 90, '4': 30 },
    createdAt: new Date('2024-05-15').toISOString()
  },
  {
    id: '106',
    sku: 'STAT-PAPER-002',
    name: 'A4 Copy Paper (Ream)',
    category: 'Stationery',
    quantity: 18,
    minStockLevel: 50,
    price: 5.99,
    stockByWarehouse: { '1': 8, '2': 3, '3': 5, '4': 2 },
    createdAt: new Date('2024-05-18').toISOString()
  },
  {
    id: '107',
    sku: 'ELEC-PRINT-003',
    name: 'HP LaserJet Pro Printer',
    category: 'Electronics',
    quantity: 75,
    minStockLevel: 30,
    price: 349.99,
    stockByWarehouse: { '1': 30, '2': 15, '3': 20, '4': 10 },
    createdAt: new Date('2024-05-20').toISOString()
  },
  {
    id: '108',
    sku: 'ELEC-KEYB-004',
    name: 'Logitech Wireless Keyboard',
    category: 'Electronics',
    quantity: 198,
    minStockLevel: 80,
    price: 49.99,
    stockByWarehouse: { '1': 80, '2': 45, '3': 50, '4': 23 },
    createdAt: new Date('2024-05-22').toISOString()
  },
  {
    id: '109',
    sku: 'FURN-SHELF-003',
    name: 'Metal Storage Shelving Unit',
    category: 'Furniture',
    quantity: 42,
    minStockLevel: 20,
    price: 179.99,
    stockByWarehouse: { '1': 18, '2': 8, '3': 12, '4': 4 },
    createdAt: new Date('2024-05-25').toISOString()
  },
  {
    id: '110',
    sku: 'ELEC-MOUSE-005',
    name: 'Microsoft Wireless Mouse',
    category: 'Electronics',
    quantity: 8,
    minStockLevel: 50,
    price: 29.99,
    stockByWarehouse: { '1': 3, '2': 1, '3': 3, '4': 1 },
    createdAt: new Date('2024-05-28').toISOString()
  }
]

// Generate realistic stock movements
const generateMockMovements = () => {
  const movements = []
  const types = ['in', 'out']
  const reasons = {
    in: ['Purchase Order', 'Return', 'Transfer In', 'Restocking'],
    out: ['Sales Order', 'Damage', 'Transfer Out', 'Customer Order']
  }

  // Generate 50 random movements over the past 30 days
  for (let i = 0; i < 50; i++) {
    const item = mockItems[Math.floor(Math.random() * mockItems.length)]
    const warehouse = mockWarehouses[Math.floor(Math.random() * mockWarehouses.length)]
    const type = types[Math.floor(Math.random() * types.length)]
    const quantity = Math.floor(Math.random() * 20) + 1

    const daysAgo = Math.floor(Math.random() * 30)
    const timestamp = new Date()
    timestamp.setDate(timestamp.getDate() - daysAgo)

    movements.push({
      id: `mov-${1000 + i}`,
      itemId: item.id,
      itemName: item.name,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      type,
      quantity,
      reason: reasons[type][Math.floor(Math.random() * reasons[type].length)],
      timestamp: timestamp.toISOString(),
      user: 'System Demo'
    })
  }

  return movements.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
}

export const initializeData = () => {
  storage.setWarehouses(mockWarehouses)
  storage.setItems(mockItems)
  storage.setMovements(generateMockMovements())

  console.log('✅ Mock data initialized successfully!')
}
