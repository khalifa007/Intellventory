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

// Mock Company Stock Data (for AI Recommendations)
const generateCompanyStockData = () => {
  const companies = []

  // ========== SUPPLIERS (8 total) ==========

  // CRITICAL (2)
  companies.push({
    id: 'sup-stock-1',
    name: 'Electronics Express Oman',
    type: 'supplier',
    contactPerson: 'Khalid Al-Harthy',
    email: 'khalid@electronicsexpress.om',
    phone: '+968 2456 7890',
    stockTracking: {
      suppliedProducts: ['108', '110', '102'],
      inventory: {
        '108': { quantity: 25, minStock: 150, maxStock: 800, unitPrice: 35.00, itemName: 'Logitech Wireless Keyboard' },
        '110': { quantity: 1500, minStock: 100, maxStock: 800, unitPrice: 20.00, itemName: 'Microsoft Wireless Mouse' },
        '102': { quantity: 150, minStock: 40, maxStock: 200, unitPrice: 299.99, itemName: 'Samsung 27" Monitor' }
      },
      totalValue: 71375.00,
      utilizationRate: 125.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      valueAtRisk: 18500.00,
      issues: [
        'Critical shortage: Wireless Keyboard (25/150)',
        'Major overstock: Wireless Mouse (1500/800)',
        '18,500.00 OMR at risk'
      ]
    },
    priority: 'critical',
    stockStatus: 'critical'
  })

  companies.push({
    id: 'sup-stock-2',
    name: 'TechGear Distributors LLC',
    type: 'supplier',
    contactPerson: 'Ahmed Al-Maskari',
    email: 'ahmed@techgear.om',
    phone: '+968 2457 1234',
    stockTracking: {
      suppliedProducts: ['107', '109'],
      inventory: {
        '107': { quantity: 15, minStock: 100, maxStock: 500, unitPrice: 45.00, itemName: 'Ergonomic Office Chair' },
        '109': { quantity: 850, minStock: 80, maxStock: 400, unitPrice: 18.50, itemName: 'USB-C Cable (2m)' }
      },
      totalValue: 16400.00,
      utilizationRate: 142.3,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      valueAtRisk: 12200.00,
      issues: [
        'Critical shortage: Office Chair (15/100)',
        'Severe overstock: USB-C Cable (850/400)',
        '12,200.00 OMR at risk'
      ]
    },
    priority: 'critical',
    stockStatus: 'critical'
  })

  // HIGH (2)
  companies.push({
    id: 'sup-stock-3',
    name: 'Office Furniture Plus',
    type: 'supplier',
    contactPerson: 'Sara Al-Hinai',
    email: 'sara@officefurniture.om',
    phone: '+968 2458 5678',
    stockTracking: {
      suppliedProducts: ['103', '104'],
      inventory: {
        '103': { quantity: 180, minStock: 50, maxStock: 150, unitPrice: 499.99, itemName: 'Executive Desk' },
        '104': { quantity: 25, minStock: 60, maxStock: 250, unitPrice: 12.99, itemName: 'A4 Paper Ream (500 sheets)' }
      },
      totalValue: 90323.00,
      utilizationRate: 118.2,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      valueAtRisk: 7800.00,
      issues: [
        'Overstock: Executive Desk (180/150)',
        'Understock: A4 Paper (25/60)',
        '7,800.00 OMR at risk'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'sup-stock-4',
    name: 'Stationery World Oman',
    type: 'supplier',
    contactPerson: 'Mohammed Al-Siyabi',
    email: 'mohammed@stationeryworld.om',
    phone: '+968 2459 9012',
    stockTracking: {
      suppliedProducts: ['105', '106'],
      inventory: {
        '105': { quantity: 320, minStock: 100, maxStock: 250, unitPrice: 8.50, itemName: 'Premium Ballpoint Pens (Box of 50)' },
        '106': { quantity: 45, minStock: 80, maxStock: 300, unitPrice: 15.99, itemName: 'Spiral Notebooks (Pack of 10)' }
      },
      totalValue: 3439.55,
      utilizationRate: 112.8,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      valueAtRisk: 1850.00,
      issues: [
        'Overstock: Pens (320/250)',
        'Understock: Notebooks (45/80)',
        '1,850.00 OMR at risk'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  // MEDIUM (2)
  companies.push({
    id: 'sup-stock-5',
    name: 'Digital Supplies Co.',
    type: 'supplier',
    contactPerson: 'Laila Al-Balushi',
    email: 'laila@digitalsupplies.om',
    phone: '+968 2460 3456',
    stockTracking: {
      suppliedProducts: ['108', '109'],
      inventory: {
        '108': { quantity: 420, minStock: 150, maxStock: 800, unitPrice: 35.00, itemName: 'Logitech Wireless Keyboard' },
        '109': { quantity: 260, minStock: 80, maxStock: 400, unitPrice: 18.50, itemName: 'USB-C Cable (2m)' }
      },
      totalValue: 19510.00,
      utilizationRate: 95.2,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      valueAtRisk: 890.00,
      issues: ['Minor stock variance in Keyboards']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'sup-stock-6',
    name: 'Industrial Equipment LLC',
    type: 'supplier',
    contactPerson: 'Hassan Al-Rawahi',
    email: 'hassan@industrial-eq.om',
    phone: '+968 2461 7890',
    stockTracking: {
      suppliedProducts: ['107', '103'],
      inventory: {
        '107': { quantity: 280, minStock: 100, maxStock: 500, unitPrice: 45.00, itemName: 'Ergonomic Office Chair' },
        '103': { quantity: 85, minStock: 50, maxStock: 150, unitPrice: 499.99, itemName: 'Executive Desk' }
      },
      totalValue: 55099.15,
      utilizationRate: 101.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      valueAtRisk: 625.00,
      issues: ['Slightly above optimal stock levels']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  // LOW (2)
  companies.push({
    id: 'sup-stock-7',
    name: 'Premium Tech Imports',
    type: 'supplier',
    contactPerson: 'Rashid Al-Kindi',
    email: 'rashid@premiumtech.om',
    phone: '+968 2462 2345',
    stockTracking: {
      suppliedProducts: ['102', '110'],
      inventory: {
        '102': { quantity: 120, minStock: 40, maxStock: 200, unitPrice: 299.99, itemName: 'Samsung 27" Monitor' },
        '110': { quantity: 240, minStock: 100, maxStock: 800, unitPrice: 20.00, itemName: 'Microsoft Wireless Mouse' }
      },
      totalValue: 40798.80,
      utilizationRate: 98.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      valueAtRisk: 0,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  companies.push({
    id: 'sup-stock-8',
    name: 'Quality Electronics Trading',
    type: 'supplier',
    contactPerson: 'Mariam Al-Habsi',
    email: 'mariam@qualityelec.om',
    phone: '+968 2463 6789',
    stockTracking: {
      suppliedProducts: ['108', '106'],
      inventory: {
        '108': { quantity: 475, minStock: 150, maxStock: 800, unitPrice: 35.00, itemName: 'Logitech Wireless Keyboard' },
        '106': { quantity: 190, minStock: 80, maxStock: 300, unitPrice: 15.99, itemName: 'Spiral Notebooks (Pack of 10)' }
      },
      totalValue: 19666.10,
      utilizationRate: 99.2,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      valueAtRisk: 0,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  // ========== CUSTOMERS/RENTERS (12 total) ==========

  const today = new Date()
  const fiveDaysFromNow = new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000)
  const tenDaysFromNow = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000)
  const twentyDaysFromNow = new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000)

  // CRITICAL (2)
  companies.push({
    id: 'renter-stock-1',
    name: 'Muscat Dairy Products Co.',
    type: 'customer_renter',
    email: 'operations@muscatdairy.om',
    phone: '+968 2470 1234',
    rentalInfo: {
      slotId: 'slot-1205',
      warehouseId: '3',
      warehouseName: 'Sohar Industrial Warehouse',
      slotType: 'cold_storage',
      capacity: '1000 kg',
      rentalStartDate: '2024-10-01',
      rentalEndDate: '2025-04-01',
      monthlyRate: 90.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-dairy-1',
          itemName: 'Fresh Milk (1L bottles)',
          category: 'Dairy',
          quantity: 850,
          minStock: 200,
          maxStock: 600,
          unitValue: 1.80,
          expirationDate: fiveDaysFromNow.toISOString()
        },
        {
          itemId: 'renter-dairy-2',
          itemName: 'Yogurt Cups',
          category: 'Dairy',
          quantity: 95,
          minStock: 150,
          maxStock: 400,
          unitValue: 1.20,
          expirationDate: tenDaysFromNow.toISOString()
        }
      ],
      totalValue: 1644.00,
      capacityUsed: 980,
      capacityLimit: 1000,
      utilizationRate: 98.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      expiringItemsCount: 2,
      capacityIssue: true,
      issues: [
        '850 units expiring in 5 days (Fresh Milk)',
        'Near capacity limit (98%)',
        'Yogurt understocked (95/150)'
      ]
    },
    priority: 'critical',
    stockStatus: 'critical'
  })

  companies.push({
    id: 'renter-stock-2',
    name: 'Al-Batinah Fresh Produce',
    type: 'customer_renter',
    email: 'info@albatinah-fresh.om',
    phone: '+968 2471 5678',
    rentalInfo: {
      slotId: 'slot-2103',
      warehouseId: '2',
      warehouseName: 'Salalah Distribution Center',
      slotType: 'cold_storage',
      capacity: '800 kg',
      rentalStartDate: '2024-11-01',
      rentalEndDate: '2025-05-01',
      monthlyRate: 75.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-produce-1',
          itemName: 'Fresh Tomatoes (boxes)',
          category: 'Produce',
          quantity: 680,
          minStock: 100,
          maxStock: 500,
          unitValue: 3.50,
          expirationDate: fiveDaysFromNow.toISOString()
        },
        {
          itemId: 'renter-produce-2',
          itemName: 'Lettuce (crates)',
          category: 'Produce',
          quantity: 45,
          minStock: 80,
          maxStock: 300,
          unitValue: 2.20,
          expirationDate: tenDaysFromNow.toISOString()
        }
      ],
      totalValue: 2479.00,
      capacityUsed: 760,
      capacityLimit: 800,
      utilizationRate: 95.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      expiringItemsCount: 2,
      capacityIssue: true,
      issues: [
        'Overstock: Tomatoes expiring in 5 days (680/500)',
        'Near capacity (95%)',
        'Lettuce understocked (45/80)'
      ]
    },
    priority: 'critical',
    stockStatus: 'critical'
  })

  // HIGH (3)
  companies.push({
    id: 'renter-stock-3',
    name: 'Dhofar Food Trading',
    type: 'customer_renter',
    email: 'contact@dhofarfood.om',
    phone: '+968 2472 9012',
    rentalInfo: {
      slotId: 'slot-3205',
      warehouseId: '1',
      warehouseName: 'Muscat Central Warehouse',
      slotType: 'pallet',
      capacity: '1200 kg',
      rentalStartDate: '2024-09-15',
      rentalEndDate: '2025-03-15',
      monthlyRate: 110.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-food-1',
          itemName: 'Canned Goods (pallets)',
          category: 'Food',
          quantity: 550,
          minStock: 200,
          maxStock: 600,
          unitValue: 8.50,
          expirationDate: twentyDaysFromNow.toISOString()
        },
        {
          itemId: 'renter-food-2',
          itemName: 'Rice Bags (50kg)',
          category: 'Food',
          quantity: 85,
          minStock: 150,
          maxStock: 400,
          unitValue: 25.00,
          expirationDate: new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 6800.00,
      capacityUsed: 1050,
      capacityLimit: 1200,
      utilizationRate: 87.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 1,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: [
        'Rice bags understocked (85/150)',
        'Moderate capacity usage (87.5%)'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'renter-stock-4',
    name: 'Nizwa Agricultural Supplies',
    type: 'customer_renter',
    email: 'supplies@nizwa-ag.om',
    phone: '+968 2473 3456',
    rentalInfo: {
      slotId: 'slot-4107',
      warehouseId: '4',
      warehouseName: 'Nizwa Regional Hub',
      slotType: 'shelf',
      capacity: '500 kg',
      rentalStartDate: '2024-10-10',
      rentalEndDate: '2025-04-10',
      monthlyRate: 65.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-ag-1',
          itemName: 'Seeds (packages)',
          category: 'Agriculture',
          quantity: 320,
          minStock: 100,
          maxStock: 250,
          unitValue: 4.50,
          expirationDate: new Date(today.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          itemId: 'renter-ag-2',
          itemName: 'Fertilizer (bags)',
          category: 'Agriculture',
          quantity: 55,
          minStock: 100,
          maxStock: 300,
          unitValue: 12.00,
          expirationDate: new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 2100.00,
      capacityUsed: 410,
      capacityLimit: 500,
      utilizationRate: 82.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: [
        'Seeds overstocked (320/250)',
        'Fertilizer understocked (55/100)'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'renter-stock-5',
    name: 'Sohar SME Warehouse Rentals',
    type: 'customer_renter',
    email: 'rentals@sohar-sme.om',
    phone: '+968 2474 7890',
    rentalInfo: {
      slotId: 'slot-5208',
      warehouseId: '3',
      warehouseName: 'Sohar Industrial Warehouse',
      slotType: 'pallet',
      capacity: '1500 kg',
      rentalStartDate: '2024-08-20',
      rentalEndDate: '2025-02-20',
      monthlyRate: 125.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-sme-1',
          itemName: 'Office Supplies (boxes)',
          category: 'Supplies',
          quantity: 480,
          minStock: 150,
          maxStock: 400,
          unitValue: 15.00,
          expirationDate: new Date(today.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          itemId: 'renter-sme-2',
          itemName: 'Electronics (pallets)',
          category: 'Electronics',
          quantity: 95,
          minStock: 150,
          maxStock: 500,
          unitValue: 85.00,
          expirationDate: new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 15275.00,
      capacityUsed: 1280,
      capacityLimit: 1500,
      utilizationRate: 85.3,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: [
        'Office Supplies overstocked (480/400)',
        'Electronics understocked (95/150)'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  // MEDIUM (4)
  companies.push({
    id: 'renter-stock-6',
    name: 'Sur Trading Company',
    type: 'customer_renter',
    email: 'info@sur-trading.om',
    phone: '+968 2475 2345',
    rentalInfo: {
      slotId: 'slot-6109',
      warehouseId: '5',
      warehouseName: 'Sur Coastal Warehouse',
      slotType: 'shelf',
      capacity: '600 kg',
      rentalStartDate: '2024-11-05',
      rentalEndDate: '2025-05-05',
      monthlyRate: 70.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-sur-1',
          itemName: 'Fishing Equipment',
          category: 'Equipment',
          quantity: 280,
          minStock: 100,
          maxStock: 350,
          unitValue: 18.00,
          expirationDate: new Date(today.getTime() + 200 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 5040.00,
      capacityUsed: 480,
      capacityLimit: 600,
      utilizationRate: 80.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: ['Slight overstock in fishing equipment']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'renter-stock-7',
    name: 'Buraimi Export Hub',
    type: 'customer_renter',
    email: 'export@buraimi-hub.om',
    phone: '+968 2476 6789',
    rentalInfo: {
      slotId: 'slot-7210',
      warehouseId: '7',
      warehouseName: 'Buraimi Border Depot',
      slotType: 'pallet',
      capacity: '2000 kg',
      rentalStartDate: '2024-07-15',
      rentalEndDate: '2025-01-15',
      monthlyRate: 150.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-export-1',
          itemName: 'Dates (boxes)',
          category: 'Food',
          quantity: 420,
          minStock: 200,
          maxStock: 500,
          unitValue: 22.00,
          expirationDate: new Date(today.getTime() + 120 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          itemId: 'renter-export-2',
          itemName: 'Handicrafts (crates)',
          category: 'Goods',
          quantity: 180,
          minStock: 100,
          maxStock: 300,
          unitValue: 45.00,
          expirationDate: new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 17340.00,
      capacityUsed: 1680,
      capacityLimit: 2000,
      utilizationRate: 84.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: ['Minor stock variations']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'renter-stock-8',
    name: 'Ibri Local Traders',
    type: 'customer_renter',
    email: 'traders@ibri-local.om',
    phone: '+968 2477 1111',
    rentalInfo: {
      slotId: 'slot-8311',
      warehouseId: '8',
      warehouseName: 'Ibri Regional Storage',
      slotType: 'shelf',
      capacity: '450 kg',
      rentalStartDate: '2024-09-25',
      rentalEndDate: '2025-03-25',
      monthlyRate: 60.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-ibri-1',
          itemName: 'Textiles (rolls)',
          category: 'Textiles',
          quantity: 240,
          minStock: 100,
          maxStock: 300,
          unitValue: 28.00,
          expirationDate: new Date(today.getTime() + 300 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 6720.00,
      capacityUsed: 380,
      capacityLimit: 450,
      utilizationRate: 84.4,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: ['Stock levels acceptable']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'renter-stock-9',
    name: 'Rustaq Retail Storage',
    type: 'customer_renter',
    email: 'storage@rustaq-retail.om',
    phone: '+968 2478 5555',
    rentalInfo: {
      slotId: 'slot-9412',
      warehouseId: '9',
      warehouseName: 'Rustaq Central Hub',
      slotType: 'pallet',
      capacity: '900 kg',
      rentalStartDate: '2024-10-20',
      rentalEndDate: '2025-04-20',
      monthlyRate: 85.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-rustaq-1',
          itemName: 'Consumer Goods (boxes)',
          category: 'Retail',
          quantity: 350,
          minStock: 150,
          maxStock: 450,
          unitValue: 12.50,
          expirationDate: new Date(today.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 4375.00,
      capacityUsed: 720,
      capacityLimit: 900,
      utilizationRate: 80.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: ['Minor stock variations']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  // LOW (3)
  companies.push({
    id: 'renter-stock-10',
    name: 'Khasab Import Services',
    type: 'customer_renter',
    email: 'imports@khasab-services.om',
    phone: '+968 2479 9999',
    rentalInfo: {
      slotId: 'slot-10513',
      warehouseId: '10',
      warehouseName: 'Khasab Northern Port',
      slotType: 'shelf',
      capacity: '700 kg',
      rentalStartDate: '2024-08-10',
      rentalEndDate: '2025-02-10',
      monthlyRate: 80.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-khasab-1',
          itemName: 'Import Goods (pallets)',
          category: 'Imports',
          quantity: 280,
          minStock: 100,
          maxStock: 400,
          unitValue: 32.00,
          expirationDate: new Date(today.getTime() + 250 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 8960.00,
      capacityUsed: 520,
      capacityLimit: 700,
      utilizationRate: 74.3,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  companies.push({
    id: 'renter-stock-11',
    name: 'Duqm Logistics Co.',
    type: 'customer_renter',
    email: 'logistics@duqm-log.om',
    phone: '+968 2480 3333',
    rentalInfo: {
      slotId: 'slot-11614',
      warehouseId: '11',
      warehouseName: 'Duqm Special Economic Zone',
      slotType: 'pallet',
      capacity: '1800 kg',
      rentalStartDate: '2024-09-01',
      rentalEndDate: '2025-03-01',
      monthlyRate: 140.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-duqm-1',
          itemName: 'Industrial Parts (crates)',
          category: 'Industrial',
          quantity: 320,
          minStock: 150,
          maxStock: 500,
          unitValue: 55.00,
          expirationDate: new Date(today.getTime() + 400 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 17600.00,
      capacityUsed: 1350,
      capacityLimit: 1800,
      utilizationRate: 75.0,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  companies.push({
    id: 'renter-stock-12',
    name: 'Bahla Heritage Crafts Storage',
    type: 'customer_renter',
    email: 'heritage@bahla-crafts.om',
    phone: '+968 2481 7777',
    rentalInfo: {
      slotId: 'slot-12715',
      warehouseId: '12',
      warehouseName: 'Bahla Heritage Center',
      slotType: 'shelf',
      capacity: '550 kg',
      rentalStartDate: '2024-10-05',
      rentalEndDate: '2025-04-05',
      monthlyRate: 72.00
    },
    stockTracking: {
      storedItems: [
        {
          itemId: 'renter-bahla-1',
          itemName: 'Pottery (boxes)',
          category: 'Crafts',
          quantity: 180,
          minStock: 80,
          maxStock: 300,
          unitValue: 38.00,
          expirationDate: new Date(today.getTime() + 500 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      totalValue: 6840.00,
      capacityUsed: 420,
      capacityLimit: 550,
      utilizationRate: 76.4,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      expiringItemsCount: 0,
      capacityIssue: false,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  // ========== BRANDS (8 total) ==========

  // CRITICAL (1)
  companies.push({
    id: 'brand-stock-1',
    name: 'HP Inc.',
    type: 'brand_manufacturer',
    category: 'Electronics',
    website: 'https://hp.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '102-hp',
          itemName: 'HP 24" Monitor',
          totalQuantity: 35,
          minStockLevel: 80,
          maxStockLevel: 300,
          unitPrice: 199.99
        },
        {
          itemId: '108-hp',
          itemName: 'HP Wireless Keyboard',
          totalQuantity: 520,
          minStockLevel: 100,
          maxStockLevel: 350,
          unitPrice: 32.00
        }
      ],
      totalProducts: 2,
      totalQuantity: 555,
      totalValue: 23639.65,
      lowStockProducts: 1,
      overstockProducts: 1,
      utilizationRate: 128.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      brandImportance: 'high',
      totalValue: 23639.65,
      issues: [
        'HP Monitor critically understocked (35/80)',
        'HP Keyboard overstocked (520/350)',
        'High-value brand with major stock issues'
      ]
    },
    priority: 'critical',
    stockStatus: 'critical'
  })

  // HIGH (2)
  companies.push({
    id: 'brand-stock-2',
    name: 'Samsung Electronics',
    type: 'brand_manufacturer',
    category: 'Electronics',
    website: 'https://samsung.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '102',
          itemName: 'Samsung 27" Monitor',
          totalQuantity: 150,
          minStockLevel: 40,
          maxStockLevel: 200,
          unitPrice: 299.99
        },
        {
          itemId: '102-b',
          itemName: 'Samsung 32" 4K Monitor',
          totalQuantity: 45,
          minStockLevel: 60,
          maxStockLevel: 180,
          unitPrice: 449.99
        },
        {
          itemId: '102-c',
          itemName: 'Samsung Curved Monitor 34"',
          totalQuantity: 220,
          minStockLevel: 40,
          maxStockLevel: 150,
          unitPrice: 599.99
        }
      ],
      totalProducts: 3,
      totalQuantity: 415,
      totalValue: 199446.85,
      lowStockProducts: 1,
      overstockProducts: 1,
      utilizationRate: 106.8,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      brandImportance: 'high',
      totalValue: 199446.85,
      issues: [
        '32" 4K Monitor understocked (45/60)',
        '34" Curved Monitor overstocked (220/150)'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'brand-stock-3',
    name: 'Logitech International',
    type: 'brand_manufacturer',
    category: 'Electronics',
    website: 'https://logitech.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '108',
          itemName: 'Logitech Wireless Keyboard',
          totalQuantity: 920,
          minStockLevel: 150,
          maxStockLevel: 800,
          unitPrice: 35.00
        },
        {
          itemId: '110',
          itemName: 'Logitech Mouse MX Master',
          totalQuantity: 65,
          minStockLevel: 100,
          maxStockLevel: 400,
          unitPrice: 89.99
        }
      ],
      totalProducts: 2,
      totalQuantity: 985,
      totalValue: 38049.35,
      lowStockProducts: 1,
      overstockProducts: 1,
      utilizationRate: 115.2,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 2,
      brandImportance: 'high',
      totalValue: 38049.35,
      issues: [
        'Keyboard overstocked (920/800)',
        'MX Master mouse understocked (65/100)'
      ]
    },
    priority: 'high',
    stockStatus: 'needs_attention'
  })

  // MEDIUM (3)
  companies.push({
    id: 'brand-stock-4',
    name: 'Microsoft Corporation',
    type: 'brand_manufacturer',
    category: 'Electronics',
    website: 'https://microsoft.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '110',
          itemName: 'Microsoft Wireless Mouse',
          totalQuantity: 2340,
          minStockLevel: 100,
          maxStockLevel: 800,
          unitPrice: 20.00
        }
      ],
      totalProducts: 1,
      totalQuantity: 2340,
      totalValue: 46800.00,
      lowStockProducts: 0,
      overstockProducts: 1,
      utilizationRate: 105.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 1,
      brandImportance: 'high',
      totalValue: 46800.00,
      issues: ['Moderate overstock on wireless mouse']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'brand-stock-5',
    name: 'Dell Technologies',
    type: 'brand_manufacturer',
    category: 'Electronics',
    website: 'https://dell.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '102-dell',
          itemName: 'Dell 27" Monitor',
          totalQuantity: 180,
          minStockLevel: 60,
          maxStockLevel: 250,
          unitPrice: 289.99
        },
        {
          itemId: '108-dell',
          itemName: 'Dell Wireless Keyboard',
          totalQuantity: 290,
          minStockLevel: 100,
          maxStockLevel: 400,
          unitPrice: 38.00
        }
      ],
      totalProducts: 2,
      totalQuantity: 470,
      totalValue: 63217.20,
      lowStockProducts: 0,
      overstockProducts: 0,
      utilizationRate: 102.3,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      brandImportance: 'medium',
      totalValue: 63217.20,
      issues: ['Minor stock variations']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  companies.push({
    id: 'brand-stock-6',
    name: 'Herman Miller',
    type: 'brand_manufacturer',
    category: 'Furniture',
    website: 'https://hermanmiller.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '107',
          itemName: 'Herman Miller Ergonomic Chair',
          totalQuantity: 340,
          minStockLevel: 100,
          maxStockLevel: 500,
          unitPrice: 845.00
        }
      ],
      totalProducts: 1,
      totalQuantity: 340,
      totalValue: 287300.00,
      lowStockProducts: 0,
      overstockProducts: 0,
      utilizationRate: 101.8,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      brandImportance: 'high',
      totalValue: 287300.00,
      issues: ['Slight overstock']
    },
    priority: 'medium',
    stockStatus: 'needs_attention'
  })

  // LOW (2)
  companies.push({
    id: 'brand-stock-7',
    name: 'IKEA',
    type: 'brand_manufacturer',
    category: 'Furniture',
    website: 'https://ikea.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '103',
          itemName: 'IKEA Executive Desk',
          totalQuantity: 95,
          minStockLevel: 50,
          maxStockLevel: 150,
          unitPrice: 399.99
        },
        {
          itemId: '107-ikea',
          itemName: 'IKEA Office Chair',
          totalQuantity: 220,
          minStockLevel: 100,
          maxStockLevel: 400,
          unitPrice: 149.99
        }
      ],
      totalProducts: 2,
      totalQuantity: 315,
      totalValue: 70997.85,
      lowStockProducts: 0,
      overstockProducts: 0,
      utilizationRate: 99.5,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      brandImportance: 'medium',
      totalValue: 70997.85,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  companies.push({
    id: 'brand-stock-8',
    name: 'Staples Brand',
    type: 'brand_manufacturer',
    category: 'Stationery',
    website: 'https://staples.com',
    stockTracking: {
      brandProducts: [
        {
          itemId: '104',
          itemName: 'Staples A4 Paper Ream',
          totalQuantity: 185,
          minStockLevel: 60,
          maxStockLevel: 250,
          unitPrice: 12.99
        },
        {
          itemId: '105',
          itemName: 'Staples Ballpoint Pens',
          totalQuantity: 420,
          minStockLevel: 100,
          maxStockLevel: 600,
          unitPrice: 8.50
        },
        {
          itemId: '106',
          itemName: 'Staples Spiral Notebooks',
          totalQuantity: 235,
          minStockLevel: 80,
          maxStockLevel: 300,
          unitPrice: 15.99
        }
      ],
      totalProducts: 3,
      totalQuantity: 840,
      totalValue: 10324.00,
      lowStockProducts: 0,
      overstockProducts: 0,
      utilizationRate: 98.8,
      lastUpdated: new Date().toISOString()
    },
    priorityFactors: {
      stockDeviations: 0,
      brandImportance: 'medium',
      totalValue: 10324.00,
      issues: []
    },
    priority: 'low',
    stockStatus: 'optimal'
  })

  return companies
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

  // Initialize company stocks
  const existingCompanyStocks = storage.getCompanyStocks()
  if (!existingCompanyStocks || existingCompanyStocks.length === 0) {
    storage.setCompanyStocks(generateCompanyStockData())
    console.log('✅ Company stocks initialized! 28 companies (8 suppliers, 12 renters, 8 brands)')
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
  console.log('🏭 Company Stocks: 28 (8 suppliers, 12 renters, 8 brands)')
}

export { temperatureRanges, mockSuppliers }
