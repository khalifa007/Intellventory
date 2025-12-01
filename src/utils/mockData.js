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

// Oman warehouse locations with types and shelves (12 warehouses across Oman)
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
  },
  {
    id: '5',
    name: 'Sur Coastal Warehouse',
    type: 'Dry Storage',
    location: { lat: 22.5667, lng: 59.5289 },
    address: 'Sur, Ash Sharqiyah, Oman',
    capacity: 6000,
    createdAt: new Date('2024-04-15').toISOString()
  },
  {
    id: '6',
    name: 'Rustaq Storage Facility',
    type: 'Ambient',
    location: { lat: 23.3914, lng: 57.4244 },
    address: 'Rustaq, South Batinah, Oman',
    capacity: 4500,
    createdAt: new Date('2024-05-01').toISOString()
  },
  {
    id: '7',
    name: 'Buraimi Border Depot',
    type: 'Dry Storage',
    location: { lat: 24.2502, lng: 55.7931 },
    address: 'Buraimi, Al Buraimi, Oman',
    capacity: 8000,
    createdAt: new Date('2024-05-10').toISOString()
  },
  {
    id: '8',
    name: 'Ibri Regional Center',
    type: 'Ambient',
    location: { lat: 23.2256, lng: 56.5157 },
    address: 'Ibri, Ad Dhahirah, Oman',
    capacity: 5500,
    createdAt: new Date('2024-05-20').toISOString()
  },
  {
    id: '9',
    name: 'Bahla Heritage Warehouse',
    type: 'Dry Storage',
    location: { lat: 22.9656, lng: 57.3000 },
    address: 'Bahla, Ad Dakhiliyah, Oman',
    capacity: 4000,
    createdAt: new Date('2024-06-01').toISOString()
  },
  {
    id: '10',
    name: 'Khasab Northern Hub',
    type: 'Refrigerated',
    location: { lat: 26.1799, lng: 56.2403 },
    address: 'Khasab, Musandam, Oman',
    capacity: 3500,
    createdAt: new Date('2024-06-10').toISOString()
  },
  {
    id: '11',
    name: 'Ibra Eastern Depot',
    type: 'Cold Storage',
    location: { lat: 22.6892, lng: 58.5339 },
    address: 'Ibra, Ash Sharqiyah, Oman',
    capacity: 6500,
    createdAt: new Date('2024-06-20').toISOString()
  },
  {
    id: '12',
    name: 'Duqm Port Logistics Center',
    type: 'Ambient',
    location: { lat: 19.6746, lng: 57.7103 },
    address: 'Duqm, Al Wusta, Oman',
    capacity: 9000,
    createdAt: new Date('2024-07-01').toISOString()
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
    quantity: 245,
    minStockLevel: 50,
    price: 899.99,
    stockByWarehouse: { '1': 60, '2': 25, '3': 40, '4': 20, '5': 15, '6': 18, '7': 22, '8': 12, '9': 10, '10': 8, '11': 10, '12': 5 },
    expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
    createdAt: new Date('2024-05-01').toISOString()
  },
  {
    id: '102',
    sku: 'ELEC-MON-002',
    name: 'Samsung 27" Monitor',
    category: 'Electronics',
    quantity: 150,
    minStockLevel: 40,
    price: 299.99,
    stockByWarehouse: { '1': 35, '2': 20, '3': 25, '4': 9, '5': 12, '6': 10, '7': 15, '8': 8, '9': 6, '10': 4, '11': 4, '12': 2 },
    expirationDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 6 months from now
    createdAt: new Date('2024-05-05').toISOString()
  },
  {
    id: '103',
    sku: 'FURN-DESK-001',
    name: 'Ergonomic Office Desk',
    category: 'Furniture',
    quantity: 95,
    minStockLevel: 30,
    price: 449.99,
    stockByWarehouse: { '1': 20, '2': 12, '3': 15, '4': 5, '5': 8, '6': 7, '7': 10, '8': 6, '9': 4, '10': 3, '11': 3, '12': 2 },
    expirationDate: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000).toISOString(), // 2 years from now
    createdAt: new Date('2024-05-10').toISOString()
  },
  {
    id: '104',
    sku: 'FURN-CHAIR-002',
    name: 'Herman Miller Aeron Chair',
    category: 'Furniture',
    quantity: 48,
    minStockLevel: 25,
    price: 1299.99,
    stockByWarehouse: { '1': 10, '2': 5, '3': 8, '4': 5, '5': 4, '6': 3, '7': 5, '8': 3, '9': 2, '10': 1, '11': 1, '12': 1 },
    expirationDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(), // 25 days from now - NEAR EXPIRATION
    createdAt: new Date('2024-05-12').toISOString()
  },
  {
    id: '105',
    sku: 'STAT-PEN-001',
    name: 'Premium Ballpoint Pens (Box of 50)',
    category: 'Stationery',
    quantity: 550,
    minStockLevel: 100,
    price: 24.99,
    stockByWarehouse: { '1': 120, '2': 80, '3': 90, '4': 30, '5': 40, '6': 35, '7': 50, '8': 30, '9': 25, '10': 20, '11': 20, '12': 10 },
    expirationDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 days from now
    createdAt: new Date('2024-05-15').toISOString()
  },
  {
    id: '106',
    sku: 'STAT-PAPER-002',
    name: 'A4 Copy Paper (Ream)',
    category: 'Stationery',
    quantity: 180,
    minStockLevel: 50,
    price: 5.99,
    stockByWarehouse: { '1': 15, '2': 58, '3': 12, '4': 42, '5': 5, '6': 3, '7': 8, '8': 2, '9': 10, '10': 2, '11': 20, '12': 3 },
    expirationDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(), // 12 days from now - CRITICAL
    createdAt: new Date('2024-05-18').toISOString()
  },
  {
    id: '107',
    sku: 'ELEC-PRINT-003',
    name: 'HP LaserJet Pro Printer',
    category: 'Electronics',
    quantity: 130,
    minStockLevel: 30,
    price: 349.99,
    stockByWarehouse: { '1': 30, '2': 15, '3': 20, '4': 10, '5': 12, '6': 10, '7': 14, '8': 8, '9': 5, '10': 2, '11': 3, '12': 1 },
    expirationDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days from now
    createdAt: new Date('2024-05-20').toISOString()
  },
  {
    id: '108',
    sku: 'ELEC-KEYB-004',
    name: 'Logitech Wireless Keyboard',
    category: 'Electronics',
    quantity: 340,
    minStockLevel: 80,
    price: 49.99,
    stockByWarehouse: { '1': 15, '2': 8, '3': 85, '4': 5, '5': 68, '6': 6, '7': 12, '8': 55, '9': 8, '10': 42, '11': 18, '12': 18 },
    expirationDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now - URGENT
    createdAt: new Date('2024-05-22').toISOString()
  },
  {
    id: '109',
    sku: 'FURN-SHELF-003',
    name: 'Metal Storage Shelving Unit',
    category: 'Furniture',
    quantity: 75,
    minStockLevel: 20,
    price: 179.99,
    stockByWarehouse: { '1': 18, '2': 8, '3': 12, '4': 4, '5': 7, '6': 5, '7': 8, '8': 4, '9': 3, '10': 2, '11': 3, '12': 1 },
    expirationDate: new Date(Date.now() + 540 * 24 * 60 * 60 * 1000).toISOString(), // 18 months from now
    createdAt: new Date('2024-05-25').toISOString()
  },
  {
    id: '110',
    sku: 'ELEC-MOUSE-005',
    name: 'Microsoft Wireless Mouse',
    category: 'Electronics',
    quantity: 120,
    minStockLevel: 50,
    price: 29.99,
    stockByWarehouse: { '1': 65, '2': 3, '3': 28, '4': 2, '5': 1, '6': 1, '7': 15, '8': 1, '9': 1, '10': 1, '11': 1, '12': 1 },
    expirationDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days from now
    createdAt: new Date('2024-05-28').toISOString()
  }
]

// Mock Suppliers
const mockSuppliers = [
  {
    id: 'sup-1',
    name: 'Oman Tech Distributors',
    contactPerson: 'Ali Al-Maamari',
    email: 'ali@omantech.om',
    phone: '+968 2451 1234',
    address: 'Ruwi, Muscat, Oman',
    products: ['101', '102', '107', '108', '110'], // Electronics
    leadTime: 7, // days
    reliabilityRating: 95, // percentage
    currency: 'OMR',
    paymentTerms: 'Net 30',
    createdAt: new Date('2024-01-10').toISOString()
  },
  {
    id: 'sup-2',
    name: 'Gulf Furniture Supplies',
    contactPerson: 'Fatima Al-Said',
    email: 'fatima@gulffurniture.com',
    phone: '+968 2452 5678',
    address: 'Al Khuwair, Muscat, Oman',
    products: ['103', '104', '109'], // Furniture
    leadTime: 14, // days
    reliabilityRating: 88,
    currency: 'OMR',
    paymentTerms: 'Net 45',
    createdAt: new Date('2024-01-15').toISOString()
  },
  {
    id: 'sup-3',
    name: 'Arabian Stationery Co.',
    contactPerson: 'Mohammed Al-Balushi',
    email: 'mohammed@arabianstat.om',
    phone: '+968 2453 9012',
    address: 'Sohar Industrial Area, Sohar, Oman',
    products: ['105', '106'], // Stationery
    leadTime: 5, // days
    reliabilityRating: 92,
    currency: 'OMR',
    paymentTerms: 'Net 15',
    createdAt: new Date('2024-02-01').toISOString()
  },
  {
    id: 'sup-4',
    name: 'Global Tech Imports LLC',
    contactPerson: 'Ahmed Al-Hinai',
    email: 'ahmed@globaltech.om',
    phone: '+968 2454 3456',
    address: 'Salalah Free Zone, Salalah, Oman',
    products: ['101', '102', '107', '108', '110'], // Electronics
    leadTime: 10, // days
    reliabilityRating: 90,
    currency: 'OMR',
    paymentTerms: 'Net 30',
    createdAt: new Date('2024-02-15').toISOString()
  }
]

// Mock Purchase Orders
const generateMockPurchaseOrders = () => {
  const today = new Date()
  const futureDate = (days) => {
    const date = new Date(today)
    date.setDate(date.getDate() + days)
    return date.toISOString()
  }
  const pastDate = (days) => {
    const date = new Date(today)
    date.setDate(date.getDate() - days)
    return date.toISOString()
  }

  return [
    {
      id: 'po-1001',
      supplierId: 'sup-1',
      supplierName: 'Oman Tech Distributors',
      orderDate: pastDate(5),
      expectedDeliveryDate: futureDate(2),
      status: 'in_transit',
      warehouseId: '1',
      warehouseName: 'Muscat Central Warehouse',
      items: [
        { itemId: '101', itemName: 'Dell Latitude 5520 Laptop', quantity: 50, unitPrice: 750.00, total: 37500.00 },
        { itemId: '110', itemName: 'Microsoft Wireless Mouse', quantity: 100, unitPrice: 20.00, total: 2000.00 }
      ],
      totalAmount: 39500.00,
      currency: 'OMR',
      notes: 'Urgent restocking for laptops and mice',
      createdBy: 'Fatima Al-Balushi',
      createdAt: pastDate(5)
    },
    {
      id: 'po-1002',
      supplierId: 'sup-2',
      supplierName: 'Gulf Furniture Supplies',
      orderDate: pastDate(10),
      expectedDeliveryDate: futureDate(4),
      status: 'pending',
      warehouseId: '2',
      warehouseName: 'Salalah Distribution Center',
      items: [
        { itemId: '103', itemName: 'Ergonomic Office Desk', quantity: 30, unitPrice: 350.00, total: 10500.00 },
        { itemId: '104', itemName: 'Herman Miller Aeron Chair', quantity: 20, unitPrice: 1000.00, total: 20000.00 }
      ],
      totalAmount: 30500.00,
      currency: 'OMR',
      notes: 'New office setup for Salalah region',
      createdBy: 'Mohammed Al-Hinai',
      createdAt: pastDate(10)
    },
    {
      id: 'po-1003',
      supplierId: 'sup-3',
      supplierName: 'Arabian Stationery Co.',
      orderDate: pastDate(2),
      expectedDeliveryDate: futureDate(3),
      status: 'confirmed',
      warehouseId: '3',
      warehouseName: 'Sohar Industrial Warehouse',
      items: [
        { itemId: '105', itemName: 'Premium Ballpoint Pens (Box of 50)', quantity: 200, unitPrice: 15.00, total: 3000.00 },
        { itemId: '106', itemName: 'A4 Copy Paper (Ream)', quantity: 500, unitPrice: 4.00, total: 2000.00 }
      ],
      totalAmount: 5000.00,
      currency: 'OMR',
      notes: 'Bulk order for corporate clients',
      createdBy: 'Ahmed Al-Rashid',
      createdAt: pastDate(2)
    },
    {
      id: 'po-1004',
      supplierId: 'sup-4',
      supplierName: 'Global Tech Imports LLC',
      orderDate: pastDate(15),
      expectedDeliveryDate: pastDate(5),
      status: 'delivered',
      warehouseId: '1',
      warehouseName: 'Muscat Central Warehouse',
      items: [
        { itemId: '102', itemName: 'Samsung 27" Monitor', quantity: 80, unitPrice: 220.00, total: 17600.00 },
        { itemId: '108', itemName: 'Logitech Wireless Keyboard', quantity: 150, unitPrice: 35.00, total: 5250.00 }
      ],
      totalAmount: 22850.00,
      currency: 'OMR',
      notes: 'Delivered successfully',
      deliveredDate: pastDate(5),
      createdBy: 'Fatima Al-Balushi',
      createdAt: pastDate(15)
    }
  ]
}

// Mock Marketplace Slots (for SME rental)
const generateMockMarketplaceSlots = () => {
  const slots = []
  const slotTypes = ['pallet', 'shelf', 'cold_storage']
  const sizes = {
    pallet: '1.2m x 1.0m',
    shelf: '2.0m x 0.5m',
    cold_storage: '1.5m x 1.0m'
  }
  const capacities = {
    pallet: '1000 kg',
    shelf: '500 kg',
    cold_storage: '800 kg'
  }

  // Prices to achieve average of 2.23 OMR
  const priceRanges = [1.50, 1.80, 2.00, 2.20, 2.30, 2.50, 2.80, 3.00]

  const featureOptions = [
    ['Climate Controlled', '24/7 Access', 'Security Cameras'],
    ['Standard Storage', 'Daily Access'],
    ['Ambient Storage', 'Loading Dock Access'],
    ['Cold Storage 2-8°C', 'Temperature Monitoring', '24/7 Access'],
    ['Refrigerated Storage', 'Security'],
    ['Border Access', 'Customs Support', 'Standard Storage'],
    ['Fire Safety', 'CCTV', 'Access Control'],
    ['Pest Control', 'Regular Cleaning', 'Staff Support']
  ]

  const renterNames = [
    'Small Business LLC', 'Fresh Foods Trading', 'Tech Startup Co',
    'Local Retail Shop', 'E-commerce Venture', 'Import Export Ltd',
    'Family Business Est', 'Trading Company', 'Distribution Hub',
    'Wholesale Supplies'
  ]

  let slotId = 1

  // Generate 620 available slots
  for (let i = 0; i < 620; i++) {
    const warehouse = mockWarehouses[i % mockWarehouses.length]
    const slotType = slotTypes[Math.floor(Math.random() * slotTypes.length)]
    const pricePerDay = priceRanges[Math.floor(Math.random() * priceRanges.length)]

    slots.push({
      id: `slot-${slotId++}`,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      slotType,
      size: sizes[slotType],
      capacity: capacities[slotType],
      pricePerDay,
      status: 'available',
      features: featureOptions[Math.floor(Math.random() * featureOptions.length)],
      createdAt: new Date('2024-06-01').toISOString()
    })
  }

  // Generate 60 rented slots
  for (let i = 0; i < 60; i++) {
    const warehouse = mockWarehouses[i % mockWarehouses.length]
    const slotType = slotTypes[Math.floor(Math.random() * slotTypes.length)]
    const pricePerDay = priceRanges[Math.floor(Math.random() * priceRanges.length)]
    const renterName = renterNames[Math.floor(Math.random() * renterNames.length)]

    slots.push({
      id: `slot-${slotId++}`,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      slotType,
      size: sizes[slotType],
      capacity: capacities[slotType],
      pricePerDay,
      status: 'rented',
      renterId: `sme-${i + 1}`,
      renterName,
      renterEmail: `contact@${renterName.toLowerCase().replace(/\s+/g, '')}.om`,
      rentalStartDate: new Date(Date.now() - (Math.floor(Math.random() * 20) + 1) * 24 * 60 * 60 * 1000).toISOString(),
      rentalEndDate: new Date(Date.now() + (Math.floor(Math.random() * 30) + 10) * 24 * 60 * 60 * 1000).toISOString(),
      commission: 4,
      features: featureOptions[Math.floor(Math.random() * featureOptions.length)],
      createdAt: new Date('2024-06-01').toISOString()
    })
  }

  // Generate 2516 occupied/reserved slots (internal use, not listed in marketplace)
  for (let i = 0; i < 2516; i++) {
    const warehouse = mockWarehouses[i % mockWarehouses.length]
    const slotType = slotTypes[Math.floor(Math.random() * slotTypes.length)]
    const pricePerDay = priceRanges[Math.floor(Math.random() * priceRanges.length)]

    slots.push({
      id: `slot-${slotId++}`,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      slotType,
      size: sizes[slotType],
      capacity: capacities[slotType],
      pricePerDay,
      status: 'occupied', // Internal use, not available for marketplace
      features: featureOptions[Math.floor(Math.random() * featureOptions.length)],
      createdAt: new Date('2024-06-01').toISOString()
    })
  }

  return slots
}

// Mock Transfer Records
const generateMockTransfers = () => {
  const today = new Date()
  const pastDate = (days) => {
    const date = new Date(today)
    date.setDate(date.getDate() - days)
    return date.toISOString()
  }

  return [
    {
      id: 'txf-1',
      sourceWarehouseId: '1',
      sourceWarehouseName: 'Muscat Central Warehouse',
      destinationWarehouseId: '5',
      destinationWarehouseName: 'Sur Coastal Warehouse',
      itemId: '110',
      itemName: 'Microsoft Wireless Mouse',
      quantity: 20,
      status: 'completed',
      requestedDate: pastDate(10),
      completedDate: pastDate(8),
      requestedBy: 'Ahmed Al-Rashid',
      reason: 'Stock rebalancing - deficit at Sur',
      notes: 'AI recommended transfer',
      qrCode: 'TXF1-1-5-110-20-' + Date.now(),
      createdAt: pastDate(10)
    },
    {
      id: 'txf-2',
      sourceWarehouseId: '3',
      sourceWarehouseName: 'Sohar Industrial Warehouse',
      destinationWarehouseId: '10',
      destinationWarehouseName: 'Khasab Northern Hub',
      itemId: '102',
      itemName: 'Samsung 27" Monitor',
      quantity: 15,
      status: 'in_transit',
      requestedDate: pastDate(3),
      estimatedArrival: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      requestedBy: 'Fatima Al-Balushi',
      reason: 'New office setup at Khasab',
      notes: 'Fragile items - handle with care',
      qrCode: 'TXF2-3-10-102-15-' + (Date.now() + 1000),
      createdAt: pastDate(3)
    },
    {
      id: 'txf-3',
      sourceWarehouseId: '2',
      sourceWarehouseName: 'Salalah Distribution Center',
      destinationWarehouseId: '12',
      destinationWarehouseName: 'Duqm Port Logistics Center',
      itemId: '105',
      itemName: 'Premium Ballpoint Pens (Box of 50)',
      quantity: 50,
      status: 'pending',
      requestedDate: pastDate(1),
      estimatedArrival: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      requestedBy: 'Mohammed Al-Hinai',
      reason: 'Supplier order consolidation',
      notes: 'Awaiting truck availability',
      qrCode: 'TXF3-2-12-105-50-' + (Date.now() + 2000),
      createdAt: pastDate(1)
    }
  ]
}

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

  // Initialize suppliers
  const existingSuppliers = storage.getSuppliers()
  if (!existingSuppliers || existingSuppliers.length === 0) {
    storage.setSuppliers(mockSuppliers)
    console.log('✅ Suppliers initialized!')
  }

  // Initialize purchase orders
  const existingPOs = storage.getPurchaseOrders()
  if (!existingPOs || existingPOs.length === 0) {
    storage.setPurchaseOrders(generateMockPurchaseOrders())
    console.log('✅ Purchase orders initialized!')
  }

  // Initialize marketplace slots (force regeneration to update slot counts)
  storage.setMarketplaceSlots(generateMockMarketplaceSlots())
  console.log('✅ Marketplace slots initialized! Total: 3196, Available: 620, Rented: 60')

  // Initialize transfers
  const existingTransfers = storage.getTransfers()
  if (!existingTransfers || existingTransfers.length === 0) {
    storage.setTransfers(generateMockTransfers())
    console.log('✅ Transfers initialized!')
  }

  console.log('✅ Mock data initialized successfully!')
  console.log('📦 Warehouses:', mockWarehouses.length)
  console.log('📊 Items:', mockItems.length)
  console.log('🔄 Movements:', 50)
  console.log('📏 Shelves:', mockShelves.length)
  console.log('👥 Users:', mockUsers.length)
  console.log('🏢 Suppliers:', mockSuppliers.length)
  console.log('📋 Purchase Orders:', 4)
  console.log('🏪 Marketplace Slots: 3196 (620 available, 60 rented, 2516 occupied)')
  console.log('🚚 Transfers:', 3)
}

export { temperatureRanges, mockSuppliers }
