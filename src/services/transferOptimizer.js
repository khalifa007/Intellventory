// Transfer Optimization Service
// Ported from lastUpdate.py

import { storage } from '../utils/storage'

// Haversine formula to calculate distance between two coordinates
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371 // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180)
  const dLng = (lng2 - lng1) * (Math.PI / 180)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c

  return Math.round(distance)
}

// Detect deficit and surplus warehouses for each item
export const detectDeficitSurplus = () => {
  const items = storage.getItems()
  const warehouses = storage.getWarehouses()
  const results = []

  items.forEach(item => {
    const totalStock = item.quantity
    const warehouseCount = warehouses.length
    const avgStockPerWarehouse = totalStock / warehouseCount
    // Use average stock as threshold if minStockLevel is unrealistically high
    const threshold = item.minStockLevel && item.minStockLevel < totalStock
      ? Math.min(item.minStockLevel, avgStockPerWarehouse * 1.5)
      : avgStockPerWarehouse * 0.8

    warehouses.forEach(warehouse => {
      const stock = item.stockByWarehouse?.[warehouse.id] || 0
      const deficit = threshold - stock
      const surplus = stock - threshold

      if (deficit > 5) { // Minimum deficit of 5 units to avoid micro-transfers
        results.push({
          type: 'deficit',
          warehouseId: warehouse.id,
          warehouseName: warehouse.name,
          warehouseLocation: warehouse.location,
          itemId: item.id,
          itemName: item.name,
          currentStock: stock,
          threshold: Math.round(threshold),
          amount: Math.round(deficit)
        })
      } else if (surplus > 5) { // Only need 5+ units above threshold to be surplus
        results.push({
          type: 'surplus',
          warehouseId: warehouse.id,
          warehouseName: warehouse.name,
          warehouseLocation: warehouse.location,
          itemId: item.id,
          itemName: item.name,
          currentStock: stock,
          threshold: Math.round(threshold),
          amount: Math.round(surplus)
        })
      }
    })
  })

  return results
}

// Optimize transfers using greedy nearest-donor algorithm
export const optimizeTransfers = () => {
  const deficitSurplus = detectDeficitSurplus()
  const recommendations = []

  // Group by item
  const itemGroups = {}
  deficitSurplus.forEach(ds => {
    if (!itemGroups[ds.itemId]) {
      itemGroups[ds.itemId] = { deficits: [], surpluses: [] }
    }
    if (ds.type === 'deficit') {
      itemGroups[ds.itemId].deficits.push(ds)
    } else {
      itemGroups[ds.itemId].surpluses.push(ds)
    }
  })

  // For each item, match deficits with nearest surpluses
  Object.entries(itemGroups).forEach(([itemId, group]) => {
    const { deficits, surpluses } = group

    // Sort deficits by amount (largest first)
    deficits.sort((a, b) => b.amount - a.amount)

    deficits.forEach(deficit => {
      if (surpluses.length === 0) return

      // Find nearest surplus warehouse
      const distances = surpluses.map(surplus => ({
        surplus,
        distance: calculateDistance(
          deficit.warehouseLocation.lat,
          deficit.warehouseLocation.lng,
          surplus.warehouseLocation.lat,
          surplus.warehouseLocation.lng
        )
      }))

      // Sort by distance (nearest first)
      distances.sort((a, b) => a.distance - b.distance)

      let remainingDeficit = deficit.amount

      // Fulfill deficit from nearest warehouses
      for (const { surplus, distance } of distances) {
        if (remainingDeficit <= 0) break
        if (surplus.amount <= 0) continue

        const transferQty = Math.min(remainingDeficit, surplus.amount)

        recommendations.push({
          id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: 'transfer',
          priority: remainingDeficit > deficit.amount * 0.7 ? 'high' : 'medium',
          sourceWarehouseId: surplus.warehouseId,
          sourceWarehouseName: surplus.warehouseName,
          sourceLocation: surplus.warehouseLocation,
          destinationWarehouseId: deficit.warehouseId,
          destinationWarehouseName: deficit.warehouseName,
          destinationLocation: deficit.warehouseLocation,
          itemId,
          itemName: deficit.itemName,
          quantity: transferQty,
          distance,
          reason: `Rebalancing stock - deficit at ${deficit.warehouseName}`,
          estimatedCost: calculateTransferCost(distance, transferQty),
          timestamp: new Date().toISOString()
        })

        // Update remaining amounts
        remainingDeficit -= transferQty
        surplus.amount -= transferQty
      }
    })
  })

  return recommendations
}

// Calculate transfer cost (simplified formula)
const calculateTransferCost = (distance, quantity) => {
  const baseCost = 10 // OMR base cost
  const perKmCost = 0.5 // OMR per km
  const perUnitCost = 0.2 // OMR per unit

  return Math.round((baseCost + (distance * perKmCost) + (quantity * perUnitCost)) * 100) / 100
}

// Generate demand forecast (mock implementation based on historical sales)
export const forecastDemand = (itemId, warehouseId, daysAhead = 7) => {
  const movements = storage.getMovements()
  const items = storage.getItems()
  const item = items.find(i => i.id === itemId)

  if (!item) return null

  // Get historical sales (out movements) for this item and warehouse
  const salesHistory = movements
    .filter(m =>
      m.itemId === itemId &&
      m.warehouseId === warehouseId &&
      m.type === 'out' &&
      (m.reason === 'Sales Order' || m.reason === 'Customer Order')
    )
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))

  if (salesHistory.length < 3) {
    // Not enough data, use average stock level
    const currentStock = item.stockByWarehouse?.[warehouseId] || 0
    return {
      itemId,
      itemName: item.name,
      warehouseId,
      currentStock,
      forecastedDemand: Math.max(5, Math.round(currentStock * 0.1)),
      confidence: 'low',
      daysAhead,
      method: 'average_stock'
    }
  }

  // Calculate average daily sales
  const totalSales = salesHistory.reduce((sum, m) => sum + m.quantity, 0)
  const daysOfHistory = Math.max(1, (new Date() - new Date(salesHistory[0].timestamp)) / (1000 * 60 * 60 * 24))
  const avgDailySales = totalSales / daysOfHistory

  // Apply seasonal factor (mock - could be enhanced with real seasonal data)
  const seasonalFactor = 1.0 + (Math.sin(Date.now() / (1000 * 60 * 60 * 24 * 30)) * 0.2)

  // Apply trend (simple linear trend based on recent vs older sales)
  const midPoint = Math.floor(salesHistory.length / 2)
  const recentAvg = salesHistory.slice(midPoint).reduce((sum, m) => sum + m.quantity, 0) / (salesHistory.length - midPoint)
  const olderAvg = salesHistory.slice(0, midPoint).reduce((sum, m) => sum + m.quantity, 0) / midPoint
  const trendFactor = recentAvg > 0 ? recentAvg / (olderAvg || 1) : 1.0

  const forecastedDemand = Math.round(avgDailySales * daysAhead * seasonalFactor * trendFactor)
  const currentStock = item.stockByWarehouse?.[warehouseId] || 0

  return {
    itemId,
    itemName: item.name,
    warehouseId,
    currentStock,
    avgDailySales: Math.round(avgDailySales * 10) / 10,
    forecastedDemand,
    daysAhead,
    safetyStock: Math.round(avgDailySales * 3), // 3 days of buffer
    stockoutRisk: currentStock < forecastedDemand ? 'high' : 'low',
    confidence: salesHistory.length > 10 ? 'high' : 'medium',
    method: 'time_series'
  }
}

// Calculate optimal safety stock levels
export const calculateSafetyStock = (itemId, warehouseId) => {
  const forecast = forecastDemand(itemId, warehouseId, 7)

  if (!forecast) return null

  const serviceLevel = 0.95 // 95% service level
  const leadTime = 7 // days (average supplier lead time)

  // Z-score for 95% service level
  const zScore = 1.65

  // Standard deviation estimation (simplified)
  const stdDev = forecast.avgDailySales * 0.3 // Assume 30% variation

  const safetyStock = Math.round(zScore * stdDev * Math.sqrt(leadTime))
  const reorderPoint = Math.round((forecast.avgDailySales * leadTime) + safetyStock)

  return {
    itemId,
    itemName: forecast.itemName,
    warehouseId,
    currentStock: forecast.currentStock,
    safetyStock,
    reorderPoint,
    needsReorder: forecast.currentStock < reorderPoint,
    daysUntilStockout: forecast.avgDailySales > 0 ? Math.round(forecast.currentStock / forecast.avgDailySales) : 999
  }
}

// Generate comprehensive recommendations
export const generateRecommendations = () => {
  const transferRecs = optimizeTransfers()
  const items = storage.getItems()
  const warehouses = storage.getWarehouses()
  const allRecommendations = []

  // Add transfer recommendations
  allRecommendations.push(...transferRecs)

  // Add restock recommendations based on safety stock
  items.forEach(item => {
    warehouses.forEach(warehouse => {
      const safetyStock = calculateSafetyStock(item.id, warehouse.id)
      if (safetyStock && safetyStock.needsReorder) {
        allRecommendations.push({
          id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: 'restock',
          priority: safetyStock.daysUntilStockout < 3 ? 'critical' : 'medium',
          warehouseId: warehouse.id,
          warehouseName: warehouse.name,
          itemId: item.id,
          itemName: item.name,
          currentStock: safetyStock.currentStock,
          reorderPoint: safetyStock.reorderPoint,
          suggestedOrderQty: safetyStock.reorderPoint - safetyStock.currentStock + safetyStock.safetyStock,
          daysUntilStockout: safetyStock.daysUntilStockout,
          reason: `Stock below reorder point (${safetyStock.currentStock}/${safetyStock.reorderPoint})`,
          timestamp: new Date().toISOString()
        })
      }
    })
  })

  // Sort by priority
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
  allRecommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

  return allRecommendations
}
