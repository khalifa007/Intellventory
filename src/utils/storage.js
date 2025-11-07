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
  }
}
