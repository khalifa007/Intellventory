import { storage } from './storage'

// Mock users with different roles
const mockUsers = [
  {
    id: '1',
    username: 'retailer',
    password: 'retailer123',
    name: 'Ahmed Al-Rashid',
    role: 'retailer',
    email: 'ahmed@retailer.com',
    assignedWarehouses: ['1', '2'], // Retailers see only assigned warehouses
    createdAt: new Date('2024-01-01').toISOString()
  },
  {
    id: '2',
    username: 'employee',
    password: 'employee123',
    name: 'Fatima Al-Balushi',
    role: 'employee',
    email: 'fatima@company.com',
    assignedWarehouses: [], // Empty means access to all
    createdAt: new Date('2024-01-01').toISOString()
  },
  {
    id: '3',
    username: 'owner',
    password: 'owner123',
    name: 'Mohammed Al-Hinai',
    role: 'warehouse_owner',
    email: 'mohammed@warehouse.com',
    assignedWarehouses: ['3', '4'], // Owners see their warehouses
    createdAt: new Date('2024-01-01').toISOString()
  }
]

// Temperature ranges by warehouse type (in Celsius)
const temperatureRanges = {
  'Cold Storage': { min: 0, max: 4, optimal: 2 },
  'Frozen': { min: -25, max: -18, optimal: -22 },
  'Refrigerated': { min: 2, max: 8, optimal: 5 },
  'Dry Storage': { min: 15, max: 25, optimal: 20 },
  'Ambient': { min: 18, max: 28, optimal: 23 }
}

// Generate mock sensor data for shelves
const generateShelvesForWarehouse = (warehouseId, warehouseType, shelfCount = 6) => {
  const shelves = []
  const tempRange = temperatureRanges[warehouseType]

  for (let i = 1; i <= shelfCount; i++) {
    // Add slight variation around optimal temperature
    const tempVariation = (Math.random() - 0.5) * 2 // ±1 degree
    const temperature = parseFloat((tempRange.optimal + tempVariation).toFixed(1))

    // Pressure in kPa (normal atmospheric is ~101.3)
    const pressure = parseFloat((101.0 + Math.random() * 0.6).toFixed(1))

    shelves.push({
      id: `shelf-${warehouseId}-${i}`,
      warehouseId,
      name: `Shelf ${String.fromCharCode(64 + i)}`, // A, B, C, etc.
      temperature,
      pressure,
      temperatureThreshold: { min: tempRange.min, max: tempRange.max },
      lastUpdated: new Date().toISOString(),
      items: [] // Will be populated with item IDs stored on this shelf
    })
  }

  return shelves
}

// Oman warehouse locations with types and shelves
const mockWarehouses = [
  {
    id: '1',
    name: 'Muscat Central Warehouse',
    type: 'Dry Storage',
    location: { lat: 23.5880, lng: 58.3829 },
    address: 'Al Qurum, Muscat, Oman',
    capacity: 10000,
    createdAt: new Date('2024-01-15').toISOString()
  },
  {
    id: '2',
    name: 'Salalah Distribution Center',
    type: 'Ambient',
    location: { lat: 17.0151, lng: 54.0924 },
    address: 'Salalah, Dhofar, Oman',
    capacity: 7500,
    createdAt: new Date('2024-02-20').toISOString()
  },
  {
    id: '3',
    name: 'Sohar Industrial Warehouse',
    type: 'Cold Storage',
    location: { lat: 24.3473, lng: 56.7085 },
    address: 'Sohar Industrial Area, Oman',
    capacity: 12000,
    createdAt: new Date('2024-03-10').toISOString()
  },
  {
    id: '4',
    name: 'Nizwa Regional Hub',
    type: 'Refrigerated',
    location: { lat: 22.9333, lng: 57.5333 },
    address: 'Nizwa, Ad Dakhiliyah, Oman',
    capacity: 5000,
    createdAt: new Date('2024-04-05').toISOString()
  }
]

// Initialize shelves for all warehouses
const mockShelves = mockWarehouses.flatMap(warehouse =>
  generateShelvesForWarehouse(warehouse.id, warehouse.type)
)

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
    expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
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
    expirationDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 6 months from now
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
    expirationDate: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000).toISOString(), // 2 years from now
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
    expirationDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(), // 25 days from now - NEAR EXPIRATION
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
    expirationDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 days from now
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
    expirationDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(), // 12 days from now - CRITICAL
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
    expirationDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days from now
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
    expirationDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now - URGENT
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
    expirationDate: new Date(Date.now() + 540 * 24 * 60 * 60 * 1000).toISOString(), // 18 months from now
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
    expirationDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days from now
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

// Function to update sensor readings (simulates real-time data)
export const updateSensorReadings = () => {
  const shelves = storage.getShelves()

  const updatedShelves = shelves.map(shelf => {
    const warehouse = mockWarehouses.find(w => w.id === shelf.warehouseId)
    if (!warehouse) return shelf

    const tempRange = temperatureRanges[warehouse.type]

    // Simulate small fluctuations in temperature and pressure
    let newTemp = shelf.temperature + (Math.random() - 0.5) * 0.5 // ±0.25 degrees
    let newPressure = shelf.pressure + (Math.random() - 0.5) * 0.1 // ±0.05 kPa

    // Keep within reasonable bounds
    newTemp = Math.max(tempRange.min - 2, Math.min(tempRange.max + 2, newTemp))
    newPressure = Math.max(100.5, Math.min(102.0, newPressure))

    return {
      ...shelf,
      temperature: parseFloat(newTemp.toFixed(1)),
      pressure: parseFloat(newPressure.toFixed(1)),
      lastUpdated: new Date().toISOString()
    }
  })

  storage.setShelves(updatedShelves)
  return updatedShelves
}

// Helper to initialize just users
export const initializeUsers = () => {
  const existingUsers = localStorage.getItem('users')
  if (!existingUsers) {
    localStorage.setItem('users', JSON.stringify(mockUsers))
    console.log('✅ Users initialized successfully!')
  }
}

// Generate sample evaluated recommendations for demonstration
const generateSampleEvaluatedRecommendations = () => {
  const pastDate1 = new Date()
  pastDate1.setDate(pastDate1.getDate() - 30) // 30 days ago

  const pastDate2 = new Date()
  pastDate2.setDate(pastDate2.getDate() - 20) // 20 days ago

  const pastDate3 = new Date()
  pastDate3.setDate(pastDate3.getDate() - 15) // 15 days ago

  return [
    {
      id: 'eval-sample-1',
      type: 'expiration',
      priority: 'critical',
      urgencyLevel: 'URGENT',
      title: 'URGENT: Sample Item A Expiring Soon',
      description: 'Sample evaluated recommendation - 50 units with 60% discount',
      itemId: '101',
      itemName: 'Sample Item A',
      quantity: 50,
      expirationDate: pastDate1.toISOString(),
      discountPercentage: 60,
      discountedPrice: '15.99',
      estimatedRevenue: '799.50',
      savingsAmount: '799.50',
      potentialLoss: '1999.50',
      status: 'evaluated',
      timestamp: new Date(pastDate1.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      actualResults: {
        soldQuantity: 45, // Sold 45 out of 50
        actualRevenue: '719.55', // 45 * 15.99
        actualSavings: '719.55'
      },
      accuracyMetrics: {
        revenueAccuracy: '90.0', // Very close to prediction
        quantityAccuracy: '90.0', // 45 vs 50 predicted
        financialImpactAccuracy: '90.0',
        successRate: 100
      },
      overallAccuracyScore: 90.0,
      evaluatedAt: pastDate1.toISOString()
    },
    {
      id: 'eval-sample-2',
      type: 'expiration',
      priority: 'critical',
      urgencyLevel: 'CRITICAL',
      title: 'CRITICAL: Sample Item B Expiring Soon',
      description: 'Sample evaluated recommendation - 30 units with 40% discount',
      itemId: '102',
      itemName: 'Sample Item B',
      quantity: 30,
      expirationDate: pastDate2.toISOString(),
      discountPercentage: 40,
      discountedPrice: '23.99',
      estimatedRevenue: '719.70',
      savingsAmount: '719.70',
      potentialLoss: '1199.70',
      status: 'evaluated',
      timestamp: new Date(pastDate2.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      actualResults: {
        soldQuantity: 28, // Sold 28 out of 30
        actualRevenue: '671.72', // 28 * 23.99
        actualSavings: '671.72'
      },
      accuracyMetrics: {
        revenueAccuracy: '93.3',
        quantityAccuracy: '93.3',
        financialImpactAccuracy: '93.3',
        successRate: 100
      },
      overallAccuracyScore: 93.3,
      evaluatedAt: pastDate2.toISOString()
    },
    {
      id: 'eval-sample-3',
      type: 'expiration',
      priority: 'high',
      urgencyLevel: 'HIGH',
      title: 'HIGH: Sample Item C Expiring Soon',
      description: 'Sample evaluated recommendation - 100 units with 25% discount',
      itemId: '105',
      itemName: 'Sample Item C',
      quantity: 100,
      expirationDate: pastDate3.toISOString(),
      discountPercentage: 25,
      discountedPrice: '18.74',
      estimatedRevenue: '1874.00',
      savingsAmount: '1874.00',
      potentialLoss: '2499.00',
      status: 'evaluated',
      timestamp: new Date(pastDate3.getTime() - 12 * 24 * 60 * 60 * 1000).toISOString(),
      actualResults: {
        soldQuantity: 82, // Sold 82 out of 100
        actualRevenue: '1536.68', // 82 * 18.74
        actualSavings: '1536.68'
      },
      accuracyMetrics: {
        revenueAccuracy: '82.0',
        quantityAccuracy: '82.0',
        financialImpactAccuracy: '82.0',
        successRate: 100
      },
      overallAccuracyScore: 82.0,
      evaluatedAt: pastDate3.toISOString()
    }
  ]
}

// Generate sample reservations for demonstration
const generateSampleReservations = () => {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const nextWeek = new Date(today)
  nextWeek.setDate(nextWeek.getDate() + 7)

  const twoWeeksFromNow = new Date(today)
  twoWeeksFromNow.setDate(twoWeeksFromNow.getDate() + 14)

  const oneMonthFromNow = new Date(today)
  oneMonthFromNow.setDate(oneMonthFromNow.getDate() + 30)

  return [
    {
      id: 'res-1',
      userId: '1',
      userName: 'Ahmed Al-Rashid',
      userRole: 'retailer',
      reservationType: 'shelf',
      warehouseId: '1',
      warehouseName: 'Muscat Central Warehouse',
      shelfId: 'shelf-1-1',
      shelfName: 'Shelf A',
      purpose: 'incoming_shipment',
      itemDetails: {
        itemId: '101',
        itemName: 'Dell Latitude 5520 Laptop',
        quantity: 50
      },
      startDate: tomorrow.toISOString(),
      endDate: nextWeek.toISOString(),
      status: 'active',
      notes: 'New laptop shipment arriving from supplier',
      createdAt: today.toISOString()
    },
    {
      id: 'res-2',
      userId: '2',
      userName: 'Fatima Al-Balushi',
      userRole: 'employee',
      reservationType: 'capacity',
      warehouseId: '3',
      warehouseName: 'Sohar Industrial Warehouse',
      reservedCapacity: 500,
      purpose: 'incoming_shipment',
      itemDetails: {
        itemName: 'Mixed Electronics',
        quantity: 500
      },
      startDate: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
      endDate: twoWeeksFromNow.toISOString(),
      status: 'active',
      notes: 'Large shipment from international supplier - needs cold storage',
      createdAt: today.toISOString()
    },
    {
      id: 'res-3',
      userId: '3',
      userName: 'Mohammed Al-Hinai',
      userRole: 'warehouse_owner',
      reservationType: 'shelf',
      warehouseId: '4',
      warehouseName: 'Nizwa Regional Hub',
      shelfId: 'shelf-4-2',
      shelfName: 'Shelf B',
      purpose: 'internal_transfer',
      itemDetails: {
        itemId: '105',
        itemName: 'Premium Ballpoint Pens (Box of 50)',
        quantity: 200
      },
      startDate: new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days from now
      endDate: new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days from now
      status: 'active',
      notes: 'Transfer from Muscat warehouse - rebalancing inventory',
      createdAt: today.toISOString()
    },
    {
      id: 'res-4',
      userId: '2',
      userName: 'Fatima Al-Balushi',
      userRole: 'employee',
      reservationType: 'capacity',
      warehouseId: '2',
      warehouseName: 'Salalah Distribution Center',
      reservedCapacity: 300,
      purpose: 'incoming_shipment',
      itemDetails: {
        itemName: 'Furniture Items',
        quantity: 300
      },
      startDate: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: oneMonthFromNow.toISOString(),
      status: 'active',
      notes: 'Seasonal furniture stock for retail distribution',
      createdAt: today.toISOString()
    }
  ]
}

export const initializeData = () => {
  storage.setWarehouses(mockWarehouses)
  storage.setItems(mockItems)
  storage.setMovements(generateMockMovements())
  storage.setShelves(mockShelves)

  // Initialize users only if they don't exist
  initializeUsers()

  // Initialize sample evaluated recommendations for demonstration
  const existingRecs = storage.getRecommendations()
  if (!existingRecs || existingRecs.length === 0 || !existingRecs.some(r => r.status === 'evaluated')) {
    const sampleEvaluatedRecs = generateSampleEvaluatedRecommendations()
    storage.setRecommendations(sampleEvaluatedRecs)
    console.log('✅ Sample evaluated recommendations initialized!')
  }

  // Initialize sample reservations
  const existingReservations = storage.getReservations()
  if (!existingReservations || existingReservations.length === 0) {
    const sampleReservations = generateSampleReservations()
    storage.setReservations(sampleReservations)
    console.log('✅ Sample reservations initialized!')
  }

  console.log('✅ Mock data initialized successfully!')
  console.log('📦 Warehouses:', mockWarehouses.length)
  console.log('📊 Items:', mockItems.length)
  console.log('🔄 Movements:', 50)
  console.log('📏 Shelves:', mockShelves.length)
  console.log('👥 Users:', mockUsers.length)
}

export { temperatureRanges }
