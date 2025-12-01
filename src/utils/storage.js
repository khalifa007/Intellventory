// Local Storage Helper Functions

export const storage = {
  // Warehouses
  getWarehouses: () => {
    const data = localStorage.getItem('warehouses')
    return data ? JSON.parse(data) : []
  },

  setWarehouses: (warehouses) => {
    localStorage.setItem('warehouses', JSON.stringify(warehouses))
  },

  addWarehouse: (warehouse) => {
    const warehouses = storage.getWarehouses()
    const newWarehouse = {
      ...warehouse,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    }
    warehouses.push(newWarehouse)
    storage.setWarehouses(warehouses)
    return newWarehouse
  },

  updateWarehouse: (id, updates) => {
    const warehouses = storage.getWarehouses()
    const index = warehouses.findIndex(w => w.id === id)
    if (index !== -1) {
      warehouses[index] = { ...warehouses[index], ...updates }
      storage.setWarehouses(warehouses)
      return warehouses[index]
    }
    return null
  },

  deleteWarehouse: (id) => {
    const warehouses = storage.getWarehouses().filter(w => w.id !== id)
    storage.setWarehouses(warehouses)
  },

  // Items
  getItems: () => {
    const data = localStorage.getItem('items')
    return data ? JSON.parse(data) : []
  },

  setItems: (items) => {
    localStorage.setItem('items', JSON.stringify(items))
  },

  addItem: (item) => {
    const items = storage.getItems()
    const newItem = {
      ...item,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    }
    items.push(newItem)
    storage.setItems(items)
    return newItem
  },

  updateItem: (id, updates) => {
    const items = storage.getItems()
    const index = items.findIndex(i => i.id === id)
    if (index !== -1) {
      items[index] = { ...items[index], ...updates }
      storage.setItems(items)
      return items[index]
    }
    return null
  },

  deleteItem: (id) => {
    const items = storage.getItems().filter(i => i.id !== id)
    storage.setItems(items)
  },

  // Stock Movements
  getMovements: () => {
    const data = localStorage.getItem('movements')
    return data ? JSON.parse(data) : []
  },

  setMovements: (movements) => {
    localStorage.setItem('movements', JSON.stringify(movements))
  },

  addMovement: (movement) => {
    const movements = storage.getMovements()
    const newMovement = {
      ...movement,
      id: Date.now().toString(),
      timestamp: new Date().toISOString()
    }
    movements.push(newMovement)
    storage.setMovements(movements)

    // Update item quantity in warehouse
    storage.updateItemStock(
      movement.itemId,
      movement.warehouseId,
      movement.type === 'in' ? movement.quantity : -movement.quantity
    )

    return newMovement
  },

  updateItemStock: (itemId, warehouseId, quantityChange) => {
    const items = storage.getItems()
    const item = items.find(i => i.id === itemId)

    if (item) {
      if (!item.stockByWarehouse) {
        item.stockByWarehouse = {}
      }

      const currentStock = item.stockByWarehouse[warehouseId] || 0
      item.stockByWarehouse[warehouseId] = Math.max(0, currentStock + quantityChange)

      // Update total quantity
      item.quantity = Object.values(item.stockByWarehouse).reduce((sum, qty) => sum + qty, 0)

      storage.setItems(items)
    }
  },

  // AI Recommendations
  getRecommendations: () => {
    const data = localStorage.getItem('recommendations')
    return data ? JSON.parse(data) : []
  },

  setRecommendations: (recommendations) => {
    localStorage.setItem('recommendations', JSON.stringify(recommendations))
  },

  // Shelves (Environmental Monitoring)
  getShelves: () => {
    const data = localStorage.getItem('shelves')
    return data ? JSON.parse(data) : []
  },

  setShelves: (shelves) => {
    localStorage.setItem('shelves', JSON.stringify(shelves))
  },

  getShelvesForWarehouse: (warehouseId) => {
    const shelves = storage.getShelves()
    return shelves.filter(s => s.warehouseId === warehouseId)
  },

  updateShelf: (shelfId, updates) => {
    const shelves = storage.getShelves()
    const index = shelves.findIndex(s => s.id === shelfId)
    if (index !== -1) {
      shelves[index] = { ...shelves[index], ...updates }
      storage.setShelves(shelves)
      return shelves[index]
    }
    return null
  },

  // Calculate inventory turnover for a warehouse
  // Turnover = (Total movements / Average stock) over a time period
  calculateWarehouseTurnover: (warehouseId, days = 30) => {
    const movements = storage.getMovements()
    const items = storage.getItems()

    // Filter movements for this warehouse in the last N days
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)

    const warehouseMovements = movements.filter(m => {
      const movementDate = new Date(m.timestamp)
      return m.warehouseId === warehouseId && movementDate >= cutoffDate
    })

    if (warehouseMovements.length === 0) {
      return {
        turnoverRate: 0,
        totalMovements: 0,
        averageStock: 0,
        speed: 'No Activity',
        speedClass: 'text-gray-500'
      }
    }

    // Calculate total movement quantity
    const totalMovements = warehouseMovements.reduce((sum, m) => sum + m.quantity, 0)

    // Calculate average stock for this warehouse
    const averageStock = items.reduce((sum, item) => {
      return sum + (item.stockByWarehouse?.[warehouseId] || 0)
    }, 0)

    if (averageStock === 0) {
      return {
        turnoverRate: 0,
        totalMovements,
        averageStock: 0,
        speed: 'Empty',
        speedClass: 'text-gray-500'
      }
    }

    // Turnover rate = (Total movements / Average stock) * (365 / days)
    // This normalizes to an annual rate
    const turnoverRate = (totalMovements / averageStock) * (365 / days)

    // Categorize speed
    let speed, speedClass
    if (turnoverRate > 12) {
      speed = 'Very Fast'
      speedClass = 'text-green-600 font-semibold'
    } else if (turnoverRate > 6) {
      speed = 'Fast'
      speedClass = 'text-green-500'
    } else if (turnoverRate > 3) {
      speed = 'Moderate'
      speedClass = 'text-blue-500'
    } else if (turnoverRate > 1) {
      speed = 'Slow'
      speedClass = 'text-orange-500'
    } else {
      speed = 'Very Slow'
      speedClass = 'text-red-500'
    }

    return {
      turnoverRate: turnoverRate.toFixed(2),
      totalMovements,
      averageStock,
      speed,
      speedClass
    }
  },

  // Reservations
  getReservations: () => {
    const data = localStorage.getItem('reservations')
    return data ? JSON.parse(data) : []
  },

  setReservations: (reservations) => {
    localStorage.setItem('reservations', JSON.stringify(reservations))
  },

  addReservation: (reservation) => {
    const reservations = storage.getReservations()
    const newReservation = {
      ...reservation,
      id: `res-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'active'
    }
    reservations.push(newReservation)
    storage.setReservations(reservations)
    return newReservation
  },

  updateReservation: (id, updates) => {
    const reservations = storage.getReservations()
    const index = reservations.findIndex(r => r.id === id)
    if (index !== -1) {
      reservations[index] = { ...reservations[index], ...updates }
      storage.setReservations(reservations)
      return reservations[index]
    }
    return null
  },

  cancelReservation: (id) => {
    const reservations = storage.getReservations()
    const index = reservations.findIndex(r => r.id === id)
    if (index !== -1) {
      reservations[index].status = 'cancelled'
      reservations[index].cancelledAt = new Date().toISOString()
      storage.setReservations(reservations)
      return reservations[index]
    }
    return null
  },

  // Get available shelves for a warehouse (not reserved)
  getAvailableShelves: (warehouseId, startDate, endDate) => {
    const allShelves = storage.getShelvesForWarehouse(warehouseId)
    const reservations = storage.getReservations()

    const start = new Date(startDate)
    const end = new Date(endDate)

    // Find shelves that are reserved during the requested time period
    const reservedShelfIds = reservations
      .filter(r => {
        if (r.reservationType !== 'shelf' || r.status !== 'active') return false
        if (r.warehouseId !== warehouseId) return false

        const resStart = new Date(r.startDate)
        const resEnd = new Date(r.endDate)

        // Check if date ranges overlap
        return (start <= resEnd && end >= resStart)
      })
      .map(r => r.shelfId)

    return allShelves.filter(shelf => !reservedShelfIds.includes(shelf.id))
  },

  // Get available capacity for a warehouse
  getAvailableCapacity: (warehouseId, startDate, endDate) => {
    const warehouses = storage.getWarehouses()
    const warehouse = warehouses.find(w => w.id === warehouseId)
    if (!warehouse) return 0

    const items = storage.getItems()
    const currentStock = items.reduce((sum, item) => {
      return sum + (item.stockByWarehouse?.[warehouseId] || 0)
    }, 0)

    const reservations = storage.getReservations()
    const start = new Date(startDate)
    const end = new Date(endDate)

    // Calculate reserved capacity during the requested time period
    const reservedCapacity = reservations
      .filter(r => {
        if (r.reservationType !== 'capacity' || r.status !== 'active') return false
        if (r.warehouseId !== warehouseId) return false

        const resStart = new Date(r.startDate)
        const resEnd = new Date(r.endDate)

        return (start <= resEnd && end >= resStart)
      })
      .reduce((sum, r) => sum + r.reservedCapacity, 0)

    return warehouse.capacity - currentStock - reservedCapacity
  },

  // Check if a reservation conflicts with existing reservations
  checkReservationConflicts: (reservation) => {
    const reservations = storage.getReservations()
    const start = new Date(reservation.startDate)
    const end = new Date(reservation.endDate)

    return reservations.filter(r => {
      if (r.status !== 'active') return false
      if (r.warehouseId !== reservation.warehouseId) return false

      const resStart = new Date(r.startDate)
      const resEnd = new Date(r.endDate)

      // Check date overlap
      if (!(start <= resEnd && end >= resStart)) return false

      // Check resource conflict
      if (reservation.reservationType === 'shelf' && r.reservationType === 'shelf') {
        return r.shelfId === reservation.shelfId
      }

      // Capacity reservations always need checking
      return true
    })
  },

  // Auto-expire old reservations
  expireOldReservations: () => {
    const reservations = storage.getReservations()
    const now = new Date()

    const updatedReservations = reservations.map(r => {
      if (r.status === 'active' && new Date(r.endDate) < now) {
        return { ...r, status: 'expired' }
      }
      return r
    })

    storage.setReservations(updatedReservations)
    return updatedReservations
  },

  // Suppliers
  getSuppliers: () => {
    const data = localStorage.getItem('suppliers')
    return data ? JSON.parse(data) : []
  },

  setSuppliers: (suppliers) => {
    localStorage.setItem('suppliers', JSON.stringify(suppliers))
  },

  addSupplier: (supplier) => {
    const suppliers = storage.getSuppliers()
    const newSupplier = {
      ...supplier,
      id: `sup-${Date.now()}`,
      createdAt: new Date().toISOString()
    }
    suppliers.push(newSupplier)
    storage.setSuppliers(suppliers)
    return newSupplier
  },

  updateSupplier: (id, updates) => {
    const suppliers = storage.getSuppliers()
    const index = suppliers.findIndex(s => s.id === id)
    if (index !== -1) {
      suppliers[index] = { ...suppliers[index], ...updates }
      storage.setSuppliers(suppliers)
      return suppliers[index]
    }
    return null
  },

  deleteSupplier: (id) => {
    const suppliers = storage.getSuppliers().filter(s => s.id !== id)
    storage.setSuppliers(suppliers)
  },

  // Purchase Orders
  getPurchaseOrders: () => {
    const data = localStorage.getItem('purchaseOrders')
    return data ? JSON.parse(data) : []
  },

  setPurchaseOrders: (orders) => {
    localStorage.setItem('purchaseOrders', JSON.stringify(orders))
  },

  addPurchaseOrder: (order) => {
    const orders = storage.getPurchaseOrders()
    const newOrder = {
      ...order,
      id: `po-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    }
    orders.push(newOrder)
    storage.setPurchaseOrders(orders)
    return newOrder
  },

  updatePurchaseOrder: (id, updates) => {
    const orders = storage.getPurchaseOrders()
    const index = orders.findIndex(o => o.id === id)
    if (index !== -1) {
      orders[index] = { ...orders[index], ...updates }
      storage.setPurchaseOrders(orders)
      return orders[index]
    }
    return null
  },

  deletePurchaseOrder: (id) => {
    const orders = storage.getPurchaseOrders().filter(o => o.id !== id)
    storage.setPurchaseOrders(orders)
  },

  // Marketplace Slots
  getMarketplaceSlots: () => {
    const data = localStorage.getItem('marketplaceSlots')
    return data ? JSON.parse(data) : []
  },

  setMarketplaceSlots: (slots) => {
    localStorage.setItem('marketplaceSlots', JSON.stringify(slots))
  },

  addMarketplaceSlot: (slot) => {
    const slots = storage.getMarketplaceSlots()
    const newSlot = {
      ...slot,
      id: `slot-${Date.now()}`,
      status: 'available',
      createdAt: new Date().toISOString()
    }
    slots.push(newSlot)
    storage.setMarketplaceSlots(slots)
    return newSlot
  },

  updateMarketplaceSlot: (id, updates) => {
    const slots = storage.getMarketplaceSlots()
    const index = slots.findIndex(s => s.id === id)
    if (index !== -1) {
      slots[index] = { ...slots[index], ...updates }
      storage.setMarketplaceSlots(slots)
      return slots[index]
    }
    return null
  },

  deleteMarketplaceSlot: (id) => {
    const slots = storage.getMarketplaceSlots().filter(s => s.id !== id)
    storage.setMarketplaceSlots(slots)
  },

  rentMarketplaceSlot: (slotId, renterId, renterName, renterEmail, startDate, endDate) => {
    const slots = storage.getMarketplaceSlots()
    const index = slots.findIndex(s => s.id === slotId)
    if (index !== -1 && slots[index].status === 'available') {
      slots[index] = {
        ...slots[index],
        status: 'rented',
        renterId,
        renterName,
        renterEmail,
        rentalStartDate: startDate,
        rentalEndDate: endDate
      }
      storage.setMarketplaceSlots(slots)
      return slots[index]
    }
    return null
  },

  releaseMarketplaceSlot: (slotId) => {
    const slots = storage.getMarketplaceSlots()
    const index = slots.findIndex(s => s.id === slotId)
    if (index !== -1) {
      const slot = slots[index]
      delete slot.renterId
      delete slot.renterName
      delete slot.renterEmail
      delete slot.rentalStartDate
      delete slot.rentalEndDate
      slot.status = 'available'
      storage.setMarketplaceSlots(slots)
      return slots[index]
    }
    return null
  },

  // Transfers
  getTransfers: () => {
    const data = localStorage.getItem('transfers')
    return data ? JSON.parse(data) : []
  },

  setTransfers: (transfers) => {
    localStorage.setItem('transfers', JSON.stringify(transfers))
  },

  addTransfer: (transfer) => {
    const transfers = storage.getTransfers()
    const newTransfer = {
      ...transfer,
      id: `txf-${Date.now()}`,
      status: 'pending',
      requestedDate: new Date().toISOString(),
      qrCode: `TXF${Date.now()}-${transfer.sourceWarehouseId}-${transfer.destinationWarehouseId}-${transfer.itemId}-${transfer.quantity}`,
      createdAt: new Date().toISOString()
    }
    transfers.push(newTransfer)
    storage.setTransfers(transfers)
    return newTransfer
  },

  updateTransfer: (id, updates) => {
    const transfers = storage.getTransfers()
    const index = transfers.findIndex(t => t.id === id)
    if (index !== -1) {
      transfers[index] = { ...transfers[index], ...updates }
      storage.setTransfers(transfers)
      return transfers[index]
    }
    return null
  },

  completeTransfer: (id) => {
    const transfers = storage.getTransfers()
    const index = transfers.findIndex(t => t.id === id)
    if (index !== -1) {
      const transfer = transfers[index]
      transfer.status = 'completed'
      transfer.completedDate = new Date().toISOString()

      // Update inventory: decrease source, increase destination
      storage.updateItemStock(transfer.itemId, transfer.sourceWarehouseId, -transfer.quantity)
      storage.updateItemStock(transfer.itemId, transfer.destinationWarehouseId, transfer.quantity)

      // Add movements
      storage.addMovement({
        itemId: transfer.itemId,
        itemName: transfer.itemName,
        warehouseId: transfer.sourceWarehouseId,
        warehouseName: transfer.sourceWarehouseName,
        type: 'out',
        quantity: transfer.quantity,
        reason: 'Transfer Out',
        user: transfer.requestedBy || 'System'
      })

      storage.addMovement({
        itemId: transfer.itemId,
        itemName: transfer.itemName,
        warehouseId: transfer.destinationWarehouseId,
        warehouseName: transfer.destinationWarehouseName,
        type: 'in',
        quantity: transfer.quantity,
        reason: 'Transfer In',
        user: transfer.requestedBy || 'System'
      })

      storage.setTransfers(transfers)
      return transfers[index]
    }
    return null
  },

  cancelTransfer: (id) => {
    const transfers = storage.getTransfers()
    const index = transfers.findIndex(t => t.id === id)
    if (index !== -1) {
      transfers[index].status = 'cancelled'
      transfers[index].cancelledDate = new Date().toISOString()
      storage.setTransfers(transfers)
      return transfers[index]
    }
    return null
  },

  // Event Logs
  getEventLogs: () => {
    const data = localStorage.getItem('eventLogs')
    return data ? JSON.parse(data) : []
  },

  setEventLogs: (logs) => {
    localStorage.setItem('eventLogs', JSON.stringify(logs))
  },

  addEventLog: (event) => {
    const logs = storage.getEventLogs()
    const newLog = {
      ...event,
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString()
    }
    logs.unshift(newLog) // Add to beginning for most recent first

    // Keep only last 1000 events
    if (logs.length > 1000) {
      logs.splice(1000)
    }

    storage.setEventLogs(logs)
    return newLog
  },

  clearEventLogs: () => {
    localStorage.setItem('eventLogs', JSON.stringify([]))
  },

  // Trucks
  getTrucks: () => {
    const data = localStorage.getItem('trucks')
    return data ? JSON.parse(data) : []
  },

  setTrucks: (trucks) => {
    localStorage.setItem('trucks', JSON.stringify(trucks))
  },

  addTruck: (truck) => {
    const trucks = storage.getTrucks()
    const newTruck = {
      ...truck,
      id: `TRK-${Date.now()}`,
      createdAt: new Date().toISOString()
    }
    trucks.push(newTruck)
    storage.setTrucks(trucks)
    return newTruck
  },

  updateTruck: (id, updates) => {
    const trucks = storage.getTrucks()
    const index = trucks.findIndex(t => t.id === id)
    if (index !== -1) {
      trucks[index] = { ...trucks[index], ...updates }
      storage.setTrucks(trucks)
      return trucks[index]
    }
    return null
  },

  deleteTruck: (id) => {
    const trucks = storage.getTrucks().filter(t => t.id !== id)
    storage.setTrucks(trucks)
  },

  // Warehouse to House Deliveries
  getWarehouseToHouseDeliveries: () => {
    const data = localStorage.getItem('warehouseToHouseDeliveries')
    return data ? JSON.parse(data) : []
  },

  setWarehouseToHouseDeliveries: (deliveries) => {
    localStorage.setItem('warehouseToHouseDeliveries', JSON.stringify(deliveries))
  },

  addWarehouseToHouseDelivery: (delivery) => {
    const deliveries = storage.getWarehouseToHouseDeliveries()
    const newDelivery = {
      ...delivery,
      id: `WHD-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    }
    deliveries.push(newDelivery)
    storage.setWarehouseToHouseDeliveries(deliveries)
    return newDelivery
  },

  updateWarehouseToHouseDelivery: (id, updates) => {
    const deliveries = storage.getWarehouseToHouseDeliveries()
    const index = deliveries.findIndex(d => d.id === id)
    if (index !== -1) {
      deliveries[index] = { ...deliveries[index], ...updates }
      storage.setWarehouseToHouseDeliveries(deliveries)
      return deliveries[index]
    }
    return null
  },

  deleteWarehouseToHouseDelivery: (id) => {
    const deliveries = storage.getWarehouseToHouseDeliveries().filter(d => d.id !== id)
    storage.setWarehouseToHouseDeliveries(deliveries)
  },

  // Shop Orders (B2C)
  getShopOrders: () => {
    const data = localStorage.getItem('shopOrders')
    return data ? JSON.parse(data) : []
  },

  setShopOrders: (orders) => {
    localStorage.setItem('shopOrders', JSON.stringify(orders))
  },

  addShopOrder: (order) => {
    const orders = storage.getShopOrders()
    const newOrder = {
      ...order,
      id: `ORD-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    }
    orders.push(newOrder)
    storage.setShopOrders(orders)
    return newOrder
  },

  updateShopOrder: (id, updates) => {
    const orders = storage.getShopOrders()
    const index = orders.findIndex(o => o.id === id)
    if (index !== -1) {
      orders[index] = { ...orders[index], ...updates }
      storage.setShopOrders(orders)
      return orders[index]
    }
    return null
  },

  deleteShopOrder: (id) => {
    const orders = storage.getShopOrders().filter(o => o.id !== id)
    storage.setShopOrders(orders)
  },

  // Company Stocks (for AI recommendations)
  getCompanyStocks: () => {
    const data = localStorage.getItem('companyStocks')
    return data ? JSON.parse(data) : []
  },

  setCompanyStocks: (companies) => {
    localStorage.setItem('companyStocks', JSON.stringify(companies))
  },

  addCompanyStock: (company) => {
    const companies = storage.getCompanyStocks()
    const newCompany = {
      ...company,
      id: `company-${Date.now()}`,
      createdAt: new Date().toISOString()
    }
    companies.push(newCompany)
    storage.setCompanyStocks(companies)
    return newCompany
  },

  updateCompanyStock: (id, updates) => {
    const companies = storage.getCompanyStocks()
    const index = companies.findIndex(c => c.id === id)
    if (index !== -1) {
      companies[index] = { ...companies[index], ...updates }
      storage.setCompanyStocks(companies)
      return companies[index]
    }
    return null
  }
}
