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
  }
}
