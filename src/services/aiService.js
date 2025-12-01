import { storage } from '../utils/storage'

// Analyze shelf environmental conditions and generate alerts
export const analyzeEnvironmentalConditions = () => {
  const shelves = storage.getShelves()
  const warehouses = storage.getWarehouses()
  const alerts = []

  shelves.forEach(shelf => {
    const warehouse = warehouses.find(w => w.id === shelf.warehouseId)
    if (!warehouse) return

    const { temperature, pressure, temperatureThreshold } = shelf

    // Temperature anomaly detection
    if (temperature < temperatureThreshold.min || temperature > temperatureThreshold.max) {
      const deviation = temperature < temperatureThreshold.min
        ? (temperatureThreshold.min - temperature)
        : (temperature - temperatureThreshold.max)

      alerts.push({
        id: `temp-critical-${shelf.id}`,
        type: 'environmental',
        subType: 'temperature',
        priority: 'critical',
        title: `CRITICAL: Temperature Alert - ${warehouse.name}`,
        description: `${shelf.name} temperature (${temperature}°C) is ${deviation.toFixed(1)}°C ${
          temperature < temperatureThreshold.min ? 'below' : 'above'
        } safe range (${temperatureThreshold.min}°C - ${temperatureThreshold.max}°C). Immediate action required to prevent merchandise spoilage.`,
        warehouseId: warehouse.id,
        warehouseName: warehouse.name,
        warehouseType: warehouse.type,
        shelfId: shelf.id,
        shelfName: shelf.name,
        currentTemp: temperature,
        safeRange: temperatureThreshold,
        deviation: deviation.toFixed(1),
        recommendation: 'Check cooling/heating system immediately. Inspect merchandise for spoilage.',
        timestamp: new Date().toISOString()
      })
    } else if (
      temperature < temperatureThreshold.min + 1 ||
      temperature > temperatureThreshold.max - 1
    ) {
      // Warning: Near threshold
      alerts.push({
        id: `temp-warning-${shelf.id}`,
        type: 'environmental',
        subType: 'temperature',
        priority: 'high',
        title: `WARNING: Temperature Near Threshold - ${warehouse.name}`,
        description: `${shelf.name} temperature (${temperature}°C) is approaching ${
          temperature < temperatureThreshold.min + 1 ? 'lower' : 'upper'
        } threshold. Monitor closely to prevent spoilage.`,
        warehouseId: warehouse.id,
        warehouseName: warehouse.name,
        warehouseType: warehouse.type,
        shelfId: shelf.id,
        shelfName: shelf.name,
        currentTemp: temperature,
        safeRange: temperatureThreshold,
        recommendation: 'Increase monitoring frequency. Verify climate control system is functioning properly.',
        timestamp: new Date().toISOString()
      })
    }

    // Pressure anomaly detection
    const normalPressure = 101.3
    const pressureDeviation = Math.abs(pressure - normalPressure)

    if (pressureDeviation > 0.5) {
      alerts.push({
        id: `pressure-warning-${shelf.id}`,
        type: 'environmental',
        subType: 'pressure',
        priority: 'medium',
        title: `Pressure Anomaly - ${warehouse.name}`,
        description: `${shelf.name} pressure (${pressure} kPa) deviates from normal atmospheric pressure (${normalPressure} kPa) by ${pressureDeviation.toFixed(1)} kPa. This may indicate ventilation issues.`,
        warehouseId: warehouse.id,
        warehouseName: warehouse.name,
        warehouseType: warehouse.type,
        shelfId: shelf.id,
        shelfName: shelf.name,
        currentPressure: pressure,
        normalPressure: normalPressure,
        deviation: pressureDeviation.toFixed(1),
        recommendation: 'Check ventilation system and door seals.',
        timestamp: new Date().toISOString()
      })
    }
  })

  return alerts
}

// Predict spoilage risk based on temperature trends
export const predictSpoilageRisk = () => {
  const shelves = storage.getShelves()
  const warehouses = storage.getWarehouses()
  const predictions = []

  shelves.forEach(shelf => {
    const warehouse = warehouses.find(w => w.id === shelf.warehouseId)
    if (!warehouse) return

    const { temperature, temperatureThreshold } = shelf

    // Calculate risk score (0-100)
    let riskScore = 0
    let riskLevel = 'low'
    let message = ''

    if (temperature < temperatureThreshold.min || temperature > temperatureThreshold.max) {
      riskScore = 90
      riskLevel = 'critical'
      message = 'High risk of spoilage. Immediate action required.'
    } else if (temperature < temperatureThreshold.min + 1 || temperature > temperatureThreshold.max - 1) {
      riskScore = 65
      riskLevel = 'high'
      message = 'Elevated risk. Monitor closely and prepare for intervention.'
    } else {
      const midpoint = (temperatureThreshold.min + temperatureThreshold.max) / 2
      const range = temperatureThreshold.max - temperatureThreshold.min
      const deviation = Math.abs(temperature - midpoint)
      riskScore = (deviation / (range / 2)) * 30 // Max 30% risk when at edges
      riskLevel = riskScore > 20 ? 'medium' : 'low'
      message = riskScore > 20 ? 'Normal operation, but monitor regularly.' : 'Optimal conditions maintained.'
    }

    predictions.push({
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      warehouseType: warehouse.type,
      shelfId: shelf.id,
      shelfName: shelf.name,
      riskScore: Math.round(riskScore),
      riskLevel,
      message,
      currentTemp: temperature,
      safeRange: temperatureThreshold
    })
  })

  return predictions.sort((a, b) => b.riskScore - a.riskScore)
}

// Predict expiration and calculate savings from discount strategies
export const predictExpirationAndDiscounts = (items) => {
  const alerts = []
  const now = new Date()

  items.forEach(item => {
    if (!item.expirationDate) return

    const expirationDate = new Date(item.expirationDate)
    const daysUntilExpiration = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24))

    // Only alert if expiring within 60 days
    if (daysUntilExpiration <= 60 && daysUntilExpiration > 0) {
      // Calculate potential loss if item is destroyed
      const potentialLoss = item.quantity * item.price

      // Determine discount strategy based on urgency
      let discountPercentage, priority, urgencyLevel
      if (daysUntilExpiration <= 7) {
        discountPercentage = 60 // 60% discount
        priority = 'critical'
        urgencyLevel = 'URGENT'
      } else if (daysUntilExpiration <= 14) {
        discountPercentage = 40 // 40% discount
        priority = 'critical'
        urgencyLevel = 'CRITICAL'
      } else if (daysUntilExpiration <= 30) {
        discountPercentage = 25 // 25% discount
        priority = 'high'
        urgencyLevel = 'HIGH'
      } else {
        discountPercentage = 15 // 15% discount
        priority = 'medium'
        urgencyLevel = 'MEDIUM'
      }

      // Calculate revenue from discounted sales
      const discountedPrice = item.price * (1 - discountPercentage / 100)
      const estimatedRevenue = item.quantity * discountedPrice

      // Calculate savings (revenue from discount vs complete loss)
      const savingsAmount = estimatedRevenue
      const savingsPercentage = ((savingsAmount / potentialLoss) * 100).toFixed(0)

      // Format expiration date
      const expirationDateStr = expirationDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })

      // Recommended action date (a few days before expiration)
      const actionDate = new Date(expirationDate)
      actionDate.setDate(actionDate.getDate() - Math.ceil(daysUntilExpiration * 0.3))
      const actionDateStr = actionDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })

      alerts.push({
        id: `expiration-${item.id}`,
        type: 'expiration',
        priority: priority,
        urgencyLevel,
        title: `${urgencyLevel}: ${item.name} Expiring Soon`,
        description: `${item.quantity} units expiring on ${expirationDateStr} (${daysUntilExpiration} days). Offer ${discountPercentage}% discount to save ${savingsAmount.toFixed(2)} OMR instead of complete loss.`,
        itemId: item.id,
        itemName: item.name,
        quantity: item.quantity,
        expirationDate: item.expirationDate,
        expirationDateStr,
        daysUntilExpiration,
        actionDate: actionDateStr,

        // Financial calculations
        originalValue: potentialLoss,
        discountPercentage,
        discountedPrice: discountedPrice.toFixed(2),
        estimatedRevenue: estimatedRevenue.toFixed(2),
        savingsAmount: savingsAmount.toFixed(2),
        savingsPercentage,
        potentialLoss: potentialLoss.toFixed(2),

        // Recommendations
        recommendation: `Start ${discountPercentage}% off promotion by ${actionDateStr} to clear inventory before expiration`,
        actionRequired: `Create discount campaign: "${item.name} - ${discountPercentage}% OFF - Limited Time!"`,

        // Impact prediction
        impactPrediction: `By ${actionDateStr}, if ${discountPercentage}% discount is applied, you will save ${savingsAmount.toFixed(2)} OMR (${savingsPercentage}% recovery). Without action, risk ${potentialLoss.toFixed(2)} OMR total loss on ${expirationDateStr}.`,

        timestamp: new Date().toISOString()
      })
    } else if (daysUntilExpiration <= 0) {
      // Item has already expired
      const totalLoss = item.quantity * item.price

      alerts.push({
        id: `expired-${item.id}`,
        type: 'expiration',
        priority: 'critical',
        urgencyLevel: 'EXPIRED',
        title: `EXPIRED: ${item.name}`,
        description: `${item.quantity} units have expired. Immediate removal required. Total loss: ${totalLoss.toFixed(2)} OMR.`,
        itemId: item.id,
        itemName: item.name,
        quantity: item.quantity,
        potentialLoss: totalLoss.toFixed(2),
        recommendation: 'Remove expired stock immediately and adjust future ordering quantities',
        actionRequired: 'Dispose of expired inventory and update records',
        timestamp: new Date().toISOString()
      })
    }
  })

  return alerts
}

// Simulated AI Recommendation Engine
export const generateRecommendations = () => {
  const items = storage.getItems()
  const warehouses = storage.getWarehouses()
  const movements = storage.getMovements()
  const recommendations = []

  // Add environmental alerts to recommendations
  const environmentalAlerts = analyzeEnvironmentalConditions()
  recommendations.push(...environmentalAlerts)

  // Expiration and Discount Recommendations
  const expirationAlerts = predictExpirationAndDiscounts(items)
  recommendations.push(...expirationAlerts)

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

// Evaluate accuracy of completed recommendations
export const evaluateRecommendationAccuracy = (recommendation) => {
  if (!recommendation.actualResults || recommendation.status !== 'completed') {
    return null
  }

  const accuracyMetrics = {}
  let totalAccuracy = 0
  let metricsCount = 0

  // 1. Revenue Prediction Accuracy
  if (recommendation.estimatedRevenue && recommendation.actualResults.actualRevenue) {
    const predicted = parseFloat(recommendation.estimatedRevenue)
    const actual = parseFloat(recommendation.actualResults.actualRevenue)
    const accuracyPercent = 100 - Math.abs((predicted - actual) / predicted) * 100
    accuracyMetrics.revenueAccuracy = Math.max(0, Math.min(100, accuracyPercent)).toFixed(1)
    totalAccuracy += parseFloat(accuracyMetrics.revenueAccuracy)
    metricsCount++
  }

  // 2. Quantity Sold Accuracy
  if (recommendation.quantity && recommendation.actualResults.soldQuantity !== undefined) {
    const predicted = recommendation.quantity
    const actual = recommendation.actualResults.soldQuantity
    const accuracyPercent = 100 - Math.abs((predicted - actual) / predicted) * 100
    accuracyMetrics.quantityAccuracy = Math.max(0, Math.min(100, accuracyPercent)).toFixed(1)
    totalAccuracy += parseFloat(accuracyMetrics.quantityAccuracy)
    metricsCount++
  }

  // 3. Financial Impact Accuracy (Savings)
  if (recommendation.savingsAmount && recommendation.actualResults.actualSavings) {
    const predicted = parseFloat(recommendation.savingsAmount)
    const actual = parseFloat(recommendation.actualResults.actualSavings)
    const accuracyPercent = 100 - Math.abs((predicted - actual) / predicted) * 100
    accuracyMetrics.financialImpactAccuracy = Math.max(0, Math.min(100, accuracyPercent)).toFixed(1)
    totalAccuracy += parseFloat(accuracyMetrics.financialImpactAccuracy)
    metricsCount++
  }

  // 4. Overall Success (Did it achieve >70% of goals?)
  const avgAccuracy = metricsCount > 0 ? totalAccuracy / metricsCount : 0
  accuracyMetrics.successRate = avgAccuracy >= 70 ? 100 : (avgAccuracy / 70) * 100

  // Calculate overall accuracy score
  const overallAccuracyScore = metricsCount > 0 ? (totalAccuracy / metricsCount).toFixed(1) : 0

  return {
    ...accuracyMetrics,
    overallAccuracyScore: parseFloat(overallAccuracyScore),
    evaluatedAt: new Date().toISOString()
  }
}

// Check and evaluate recommendations that have passed their evaluation date
export const evaluatePendingRecommendations = () => {
  const items = storage.getItems()
  const movements = storage.getMovements()
  const recommendations = storage.getRecommendations()
  const now = new Date()

  const updatedRecommendations = recommendations.map(rec => {
    // Skip if already evaluated or not expiration type
    if (rec.status === 'evaluated' || rec.type !== 'expiration') {
      return rec
    }

    // Check if evaluation period has ended
    const expirationDate = new Date(rec.expirationDate)
    if (now < expirationDate) {
      return rec // Not yet time to evaluate
    }

    // Find the item
    const item = items.find(i => i.id === rec.itemId)
    if (!item) return rec

    // Calculate actual results from stock movements during the evaluation period
    const actionDate = rec.actionDate ? new Date(rec.actionDate) : new Date(rec.timestamp)

    const relevantMovements = movements.filter(m => {
      const movementDate = new Date(m.timestamp)
      return m.itemId === rec.itemId &&
             m.type === 'out' &&
             movementDate >= actionDate &&
             movementDate <= expirationDate
    })

    const soldQuantity = relevantMovements.reduce((sum, m) => sum + m.quantity, 0)
    const actualRevenue = soldQuantity * parseFloat(rec.discountedPrice || rec.price || 0)
    const actualSavings = actualRevenue // Money saved vs total loss

    // Update recommendation with actual results
    rec.actualResults = {
      soldQuantity,
      actualRevenue: actualRevenue.toFixed(2),
      actualSavings: actualSavings.toFixed(2)
    }

    rec.status = 'completed'

    // Calculate accuracy
    const accuracyData = evaluateRecommendationAccuracy(rec)
    if (accuracyData) {
      rec.accuracyMetrics = accuracyData
      rec.overallAccuracyScore = accuracyData.overallAccuracyScore
      rec.status = 'evaluated'
    }

    return rec
  })

  storage.setRecommendations(updatedRecommendations)
  return updatedRecommendations
}

// Calculate overall AI system accuracy from all evaluated recommendations
export const calculateOverallAccuracy = () => {
  const recommendations = storage.getRecommendations()
  const evaluatedRecs = recommendations.filter(r => r.status === 'evaluated' && r.overallAccuracyScore !== undefined)

  if (evaluatedRecs.length === 0) {
    return {
      overallAccuracy: 0,
      totalEvaluated: 0,
      breakdown: {
        revenueAccuracy: 0,
        quantityAccuracy: 0,
        financialImpactAccuracy: 0,
        successRate: 0
      },
      trend: 'neutral'
    }
  }

  // Calculate averages
  const totalAccuracy = evaluatedRecs.reduce((sum, r) => sum + r.overallAccuracyScore, 0)
  const overallAccuracy = (totalAccuracy / evaluatedRecs.length).toFixed(1)

  // Calculate breakdown by metric
  const breakdown = {
    revenueAccuracy: 0,
    quantityAccuracy: 0,
    financialImpactAccuracy: 0,
    successRate: 0
  }

  let revCount = 0, qtyCount = 0, finCount = 0, succCount = 0

  evaluatedRecs.forEach(r => {
    if (r.accuracyMetrics) {
      if (r.accuracyMetrics.revenueAccuracy) {
        breakdown.revenueAccuracy += parseFloat(r.accuracyMetrics.revenueAccuracy)
        revCount++
      }
      if (r.accuracyMetrics.quantityAccuracy) {
        breakdown.quantityAccuracy += parseFloat(r.accuracyMetrics.quantityAccuracy)
        qtyCount++
      }
      if (r.accuracyMetrics.financialImpactAccuracy) {
        breakdown.financialImpactAccuracy += parseFloat(r.accuracyMetrics.financialImpactAccuracy)
        finCount++
      }
      if (r.accuracyMetrics.successRate) {
        breakdown.successRate += parseFloat(r.accuracyMetrics.successRate)
        succCount++
      }
    }
  })

  if (revCount > 0) breakdown.revenueAccuracy = (breakdown.revenueAccuracy / revCount).toFixed(1)
  if (qtyCount > 0) breakdown.quantityAccuracy = (breakdown.quantityAccuracy / qtyCount).toFixed(1)
  if (finCount > 0) breakdown.financialImpactAccuracy = (breakdown.financialImpactAccuracy / finCount).toFixed(1)
  if (succCount > 0) breakdown.successRate = (breakdown.successRate / succCount).toFixed(1)

  // Determine trend (comparing recent 5 vs previous 5)
  let trend = 'neutral'
  if (evaluatedRecs.length >= 10) {
    const recent5 = evaluatedRecs.slice(-5)
    const previous5 = evaluatedRecs.slice(-10, -5)

    const recentAvg = recent5.reduce((sum, r) => sum + r.overallAccuracyScore, 0) / 5
    const previousAvg = previous5.reduce((sum, r) => sum + r.overallAccuracyScore, 0) / 5

    if (recentAvg > previousAvg + 2) trend = 'improving'
    else if (recentAvg < previousAvg - 2) trend = 'declining'
  }

  return {
    overallAccuracy: parseFloat(overallAccuracy),
    totalEvaluated: evaluatedRecs.length,
    breakdown,
    trend,
    lastUpdated: new Date().toISOString()
  }
}

// Calculate AI-driven business savings predictions
export const calculateBusinessSavings = () => {
  const items = storage.getItems()
  const recommendations = storage.getRecommendations()

  // 1. Calculate total inventory value (money tied up in inventory)
  const totalInventoryValue = items.reduce((sum, item) => {
    return sum + (item.quantity * item.price)
  }, 0)

  // 2. Calculate potential savings from expiration recommendations
  const expirationRecommendations = recommendations.filter(r => r.type === 'expiration' && r.savingsAmount)
  const expirationSavings = expirationRecommendations.reduce(
    (sum, rec) => sum + parseFloat(rec.savingsAmount || 0),
    0
  )

  // 3. Calculate overstocking costs (items above optimal stock level)
  const overstockingCost = items.reduce((sum, item) => {
    const optimalStock = item.minStockLevel * 1.5 // 50% buffer above minimum
    if (item.quantity > optimalStock) {
      const excessUnits = item.quantity - optimalStock
      return sum + (excessUnits * item.price)
    }
    return sum
  }, 0)

  // 4. Calculate potential savings from reallocation (10% of reallocation value as savings from reduced storage costs)
  const reallocationRecommendations = recommendations.filter(r => r.type === 'reallocation')
  const reallocationSavings = reallocationRecommendations.reduce((sum, rec) => {
    const item = items.find(i => i.id === rec.itemId)
    if (item && rec.transferQuantity) {
      // Assume 10% savings from optimized storage and reduced handling
      return sum + (rec.transferQuantity * item.price * 0.10)
    }
    return sum
  }, 0)

  // 5. Calculate cash flow improvement from better inventory turnover
  // Reducing inventory by 20% while maintaining service levels can free up cash
  const cashFlowImprovement = totalInventoryValue * 0.20

  // 6. Total AI-predicted savings
  const totalAISavings = expirationSavings + (overstockingCost * 0.30) + reallocationSavings

  // 7. Calculate inventory efficiency score (0-100)
  const slowMovingItems = recommendations.filter(r => r.type === 'slow-moving').length
  const totalItems = items.length
  const efficiencyScore = totalItems > 0
    ? Math.max(0, 100 - ((slowMovingItems / totalItems) * 100))
    : 100

  return {
    totalInventoryValue: totalInventoryValue.toFixed(2),
    totalAISavings: totalAISavings.toFixed(2),
    breakdown: {
      expirationSavings: expirationSavings.toFixed(2),
      overstockingSavings: (overstockingCost * 0.30).toFixed(2),
      reallocationSavings: reallocationSavings.toFixed(2)
    },
    cashFlowImprovement: cashFlowImprovement.toFixed(2),
    overstockingCost: overstockingCost.toFixed(2),
    efficiencyScore: efficiencyScore.toFixed(1),
    recommendationsCount: {
      expiration: expirationRecommendations.length,
      reallocation: reallocationRecommendations.length,
      slowMoving: slowMovingItems
    }
  }
}

// Get recommendations with AI-style insights
export const getAIInsights = () => {
  // First, evaluate any pending recommendations
  evaluatePendingRecommendations()

  const recommendations = generateRecommendations()

  // Calculate total potential savings from expiration recommendations
  const expirationRecommendations = recommendations.filter(r => r.type === 'expiration' && r.savingsAmount)
  const totalPotentialSavings = expirationRecommendations.reduce(
    (sum, rec) => sum + parseFloat(rec.savingsAmount || 0),
    0
  )

  // Calculate overall AI accuracy
  const accuracyData = calculateOverallAccuracy()

  // Calculate business savings predictions
  const businessSavings = calculateBusinessSavings()

  const summary = {
    totalRecommendations: recommendations.length,
    critical: recommendations.filter(r => r.priority === 'critical').length,
    high: recommendations.filter(r => r.priority === 'high').length,
    medium: recommendations.filter(r => r.priority === 'medium').length,
    low: recommendations.filter(r => r.priority === 'low').length,
    byType: {
      environmental: recommendations.filter(r => r.type === 'environmental').length,
      expiration: recommendations.filter(r => r.type === 'expiration').length,
      restock: recommendations.filter(r => r.type === 'restock').length,
      reallocation: recommendations.filter(r => r.type === 'reallocation').length,
      demand: recommendations.filter(r => r.type === 'demand').length,
      slowMoving: recommendations.filter(r => r.type === 'slow-moving').length
    },
    financialImpact: {
      totalPotentialSavings: totalPotentialSavings.toFixed(2),
      expiringItemsCount: expirationRecommendations.length
    },
    aiAccuracy: accuracyData,
    businessSavings: businessSavings
  }

  // Analyze company stock levels
  const companyStocks = analyzeCompanyStockLevels()

  // Add company stocks to summary
  summary.companyStocks = {
    total: companyStocks.length,
    critical: companyStocks.filter(c => c.priority === 'critical').length,
    high: companyStocks.filter(c => c.priority === 'high').length,
    medium: companyStocks.filter(c => c.priority === 'medium').length,
    low: companyStocks.filter(c => c.priority === 'low').length,
    byType: {
      suppliers: companyStocks.filter(c => c.type === 'supplier').length,
      renters: companyStocks.filter(c => c.type === 'customer_renter').length,
      brands: companyStocks.filter(c => c.type === 'brand_manufacturer').length
    }
  }

  return { recommendations, summary, companyStocks }
}

// Helper function to get company inventory
const getCompanyInventory = (company) => {
  const inventory = []

  if (company.type === 'supplier' && company.stockTracking?.inventory) {
    Object.values(company.stockTracking.inventory).forEach(item => {
      inventory.push({
        quantity: item.quantity,
        minStock: item.minStock,
        maxStock: item.maxStock,
        unitPrice: item.unitPrice,
        itemName: item.itemName
      })
    })
  } else if (company.type === 'customer_renter' && company.stockTracking?.storedItems) {
    company.stockTracking.storedItems.forEach(item => {
      inventory.push({
        quantity: item.quantity,
        minStock: item.minStock,
        maxStock: item.maxStock,
        unitPrice: item.unitValue,
        itemName: item.itemName,
        expirationDate: item.expirationDate
      })
    })
  } else if (company.type === 'brand_manufacturer' && company.stockTracking?.brandProducts) {
    company.stockTracking.brandProducts.forEach(item => {
      inventory.push({
        quantity: item.totalQuantity,
        minStock: item.minStockLevel,
        maxStock: item.maxStockLevel,
        unitPrice: item.unitPrice,
        itemName: item.itemName
      })
    })
  }

  return inventory
}

// Calculate company priority based on stock levels
const calculateCompanyPriority = (company) => {
  let score = 0
  const issues = []

  // Get inventory
  const inventory = getCompanyInventory(company)

  // 1. STOCK DEVIATION SCORE (0-40 points)
  let criticalCount = 0
  let highCount = 0
  let mediumCount = 0

  inventory.forEach(item => {
    const optimal = (item.minStock + item.maxStock) / 2
    const deviation = (item.quantity - optimal) / optimal

    if (deviation <= -0.5 || deviation >= 1.5) {
      criticalCount++ // 50%+ below min OR 150%+ above max
    } else if (deviation <= -0.3 || deviation >= 1.3) {
      highCount++ // 30%+ deviation
    } else if (deviation <= -0.1 || deviation >= 1.1) {
      mediumCount++ // 10%+ deviation
    }
  })

  if (criticalCount > 0) {
    score += 40
  } else if (highCount > 0) {
    score += 30
  } else if (mediumCount > 0) {
    score += 15
  }

  // 2. FINANCIAL IMPACT SCORE (0-30 points)
  let valueAtRisk = 0
  inventory.forEach(item => {
    const optimal = (item.minStock + item.maxStock) / 2
    const deviation = (item.quantity - optimal) / optimal

    if (deviation <= -0.3) {
      // Understocked - potential lost sales
      const shortage = item.minStock - item.quantity
      if (shortage > 0) {
        valueAtRisk += shortage * item.unitPrice * 0.7
      }
    } else if (deviation >= 1.3) {
      // Overstocked - tied up capital
      const excess = item.quantity - item.maxStock
      if (excess > 0) {
        valueAtRisk += excess * item.unitPrice * 0.3
      }
    }
  })

  if (valueAtRisk > 10000) {
    score += 30
  } else if (valueAtRisk > 5000) {
    score += 20
  } else if (valueAtRisk > 1000) {
    score += 10
  }

  // 3. URGENCY SCORE (0-20 points) - For renters with expiring items
  if (company.type === 'customer_renter' && company.stockTracking?.storedItems) {
    const now = new Date()
    const expiringItems = company.stockTracking.storedItems.filter(item => {
      if (!item.expirationDate) return false
      const expirationDate = new Date(item.expirationDate)
      const daysUntil = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24))
      return daysUntil <= 14 && daysUntil > 0
    })

    if (expiringItems.length > 0) {
      score += 20
    }
  }

  // 4. CAPACITY ISSUES (0-10 points) - For renters
  if (company.type === 'customer_renter' && company.stockTracking) {
    const utilization = company.stockTracking.capacityUsed / company.stockTracking.capacityLimit

    if (utilization > 0.95) {
      score += 10
    } else if (utilization < 0.3) {
      score += 5
    }
  }

  // DETERMINE FINAL PRIORITY
  let priority, stockStatus

  if (score >= 60) {
    priority = 'critical'
    stockStatus = 'critical'
  } else if (score >= 35) {
    priority = 'high'
    stockStatus = 'needs_attention'
  } else if (score >= 15) {
    priority = 'medium'
    stockStatus = 'needs_attention'
  } else {
    priority = 'low'
    stockStatus = 'optimal'
  }

  return { priority, stockStatus, score }
}

// Analyze company stock levels
export const analyzeCompanyStockLevels = () => {
  const companyStocks = storage.getCompanyStocks()

  const analyzedCompanies = companyStocks.map(company => {
    const analysis = calculateCompanyPriority(company)
    return { ...company, ...analysis }
  })

  // Sort by priority
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
  analyzedCompanies.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

  return analyzedCompanies
}
