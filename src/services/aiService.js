import { storage } from '../utils/storage'

// Simulated AI Recommendation Engine
export const generateRecommendations = () => {
  const items = storage.getItems()
  const warehouses = storage.getWarehouses()
  const movements = storage.getMovements()
  const recommendations = []

  // 1. Low Stock Alerts (Restock recommendations)
  items.forEach(item => {
    if (item.quantity < item.minStockLevel) {
      const deficit = item.minStockLevel - item.quantity
      recommendations.push({
        id: `restock-${item.id}`,
        type: 'restock',
        priority: item.quantity === 0 ? 'critical' : item.quantity < item.minStockLevel * 0.5 ? 'high' : 'medium',
        title: `Restock Alert: ${item.name}`,
        description: `Current stock (${item.quantity}) is below minimum level (${item.minStockLevel}). Recommend ordering ${deficit + 20} units.`,
        itemId: item.id,
        itemName: item.name,
        currentStock: item.quantity,
        minStock: item.minStockLevel,
        recommendedOrder: deficit + 20,
        estimatedCost: (deficit + 20) * item.price,
        timestamp: new Date().toISOString()
      })
    }
  })

  // 2. Reallocation Suggestions (Surplus to Shortage)
  items.forEach(item => {
    if (!item.stockByWarehouse) return

    const warehouseStocks = Object.entries(item.stockByWarehouse)
    const avgStockPerWarehouse = item.quantity / warehouseStocks.length

    warehouseStocks.forEach(([warehouseId, stock]) => {
      // Find warehouses with surplus (> 150% of average)
      if (stock > avgStockPerWarehouse * 1.5) {
        const surplus = Math.floor(stock - avgStockPerWarehouse)

        // Find warehouses with shortage (< 50% of average)
        const shortageWarehouses = warehouseStocks.filter(
          ([wId, s]) => wId !== warehouseId && s < avgStockPerWarehouse * 0.5
        )

        if (shortageWarehouses.length > 0) {
          const targetWarehouse = shortageWarehouses[0]
          const fromWarehouse = warehouses.find(w => w.id === warehouseId)
          const toWarehouse = warehouses.find(w => w.id === targetWarehouse[0])

          if (fromWarehouse && toWarehouse) {
            recommendations.push({
              id: `realloc-${item.id}-${warehouseId}-${targetWarehouse[0]}`,
              type: 'reallocation',
              priority: 'medium',
              title: `Reallocate ${item.name}`,
              description: `Transfer ${surplus} units from ${fromWarehouse.name} (surplus: ${stock}) to ${toWarehouse.name} (shortage: ${targetWarehouse[1]}) for better distribution.`,
              itemId: item.id,
              itemName: item.name,
              fromWarehouse: fromWarehouse.name,
              toWarehouse: toWarehouse.name,
              transferQuantity: surplus,
              currentFrom: stock,
              currentTo: targetWarehouse[1],
              timestamp: new Date().toISOString()
            })
          }
        }
      }
    })
  })

  // 3. Demand Predictions based on recent movements
  const recentMovements = movements.slice(0, 30) // Last 30 movements
  const itemMovementStats = {}

  recentMovements.forEach(movement => {
    if (!itemMovementStats[movement.itemId]) {
      itemMovementStats[movement.itemId] = { in: 0, out: 0 }
    }
    if (movement.type === 'out') {
      itemMovementStats[movement.itemId].out += movement.quantity
    } else {
      itemMovementStats[movement.itemId].in += movement.quantity
    }
  })

  Object.entries(itemMovementStats).forEach(([itemId, stats]) => {
    const item = items.find(i => i.id === itemId)
    if (!item) return

    const netFlow = stats.out - stats.in
    const turnoverRate = stats.out / (item.quantity || 1)

    if (turnoverRate > 0.3) { // High demand
      recommendations.push({
        id: `demand-${itemId}`,
        type: 'demand',
        priority: 'high',
        title: `High Demand Detected: ${item.name}`,
        description: `Recent activity shows ${stats.out} units moved out vs ${stats.in} units in. Turnover rate: ${(turnoverRate * 100).toFixed(1)}%. Consider increasing stock levels by 30%.`,
        itemId: item.id,
        itemName: item.name,
        outflow: stats.out,
        inflow: stats.in,
        turnoverRate: (turnoverRate * 100).toFixed(1),
        recommendedIncrease: Math.ceil(item.minStockLevel * 0.3),
        timestamp: new Date().toISOString()
      })
    }
  })

  // 4. Slow-moving inventory
  Object.entries(itemMovementStats).forEach(([itemId, stats]) => {
    const item = items.find(i => i.id === itemId)
    if (!item) return

    if (stats.out === 0 && item.quantity > item.minStockLevel) {
      recommendations.push({
        id: `slow-${itemId}`,
        type: 'slow-moving',
        priority: 'low',
        title: `Slow-Moving Inventory: ${item.name}`,
        description: `No outbound movements detected recently. Current stock (${item.quantity}) exceeds minimum (${item.minStockLevel}). Consider promotional activities or redistribution.`,
        itemId: item.id,
        itemName: item.name,
        currentStock: item.quantity,
        suggestedAction: 'Reduce ordering or run promotions',
        timestamp: new Date().toISOString()
      })
    }
  })

  // Sort by priority
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
  recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

  storage.setRecommendations(recommendations)
  return recommendations
}

// Get recommendations with AI-style insights
export const getAIInsights = () => {
  const recommendations = generateRecommendations()

  const summary = {
    totalRecommendations: recommendations.length,
    critical: recommendations.filter(r => r.priority === 'critical').length,
    high: recommendations.filter(r => r.priority === 'high').length,
    medium: recommendations.filter(r => r.priority === 'medium').length,
    low: recommendations.filter(r => r.priority === 'low').length,
    byType: {
      restock: recommendations.filter(r => r.type === 'restock').length,
      reallocation: recommendations.filter(r => r.type === 'reallocation').length,
      demand: recommendations.filter(r => r.type === 'demand').length,
      slowMoving: recommendations.filter(r => r.type === 'slow-moving').length
    }
  }

  return { recommendations, summary }
}
