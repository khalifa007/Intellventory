import React from 'react';
import { Thermometer, Gauge, AlertTriangle, CheckCircle, TrendingUp, TrendingDown } from 'lucide-react';

const EnvironmentalMonitoring = ({ shelves, warehouseName, warehouseType }) => {
  if (!shelves || shelves.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Environmental Monitoring</h3>
        <p className="text-gray-500 text-sm">No sensor data available for this warehouse.</p>
      </div>
    );
  }

  const getTemperatureStatus = (temp, threshold) => {
    if (temp < threshold.min || temp > threshold.max) {
      return {
        status: 'critical',
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        icon: AlertTriangle,
        message: 'Outside safe range'
      };
    }
    if (temp < threshold.min + 1 || temp > threshold.max - 1) {
      return {
        status: 'warning',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
        icon: AlertTriangle,
        message: 'Near threshold'
      };
    }
    return {
      status: 'normal',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      icon: CheckCircle,
      message: 'Normal'
    };
  };

  const getPressureStatus = (pressure) => {
    const normalPressure = 101.3;
    const deviation = Math.abs(pressure - normalPressure);

    if (deviation > 0.5) {
      return { status: 'warning', color: 'text-orange-600', icon: TrendingDown };
    }
    return { status: 'normal', color: 'text-green-600', icon: CheckCircle };
  };

  const criticalShelves = shelves.filter(
    shelf => getTemperatureStatus(shelf.temperature, shelf.temperatureThreshold).status === 'critical'
  );

  const warningShelves = shelves.filter(
    shelf => getTemperatureStatus(shelf.temperature, shelf.temperatureThreshold).status === 'warning'
  );

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Environmental Monitoring - {warehouseName}</h3>
          <span className="text-sm px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-medium">
            {warehouseType}
          </span>
        </div>

        {/* Alert Summary */}
        {(criticalShelves.length > 0 || warningShelves.length > 0) && (
          <div className="mb-4 space-y-2">
            {criticalShelves.length > 0 && (
              <div className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-900">
                    Critical Alert: {criticalShelves.length} shelf(es) outside safe temperature range
                  </p>
                  <p className="text-xs text-red-700 mt-1">
                    Immediate action required to prevent merchandise spoilage
                  </p>
                </div>
              </div>
            )}
            {warningShelves.length > 0 && (
              <div className="flex items-start space-x-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-orange-900">
                    Warning: {warningShelves.length} shelf(es) near temperature threshold
                  </p>
                  <p className="text-xs text-orange-700 mt-1">
                    Monitor closely - temperature approaching unsafe levels
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Status Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shelves.map(shelf => {
            const tempStatus = getTemperatureStatus(shelf.temperature, shelf.temperatureThreshold);
            const pressureStatus = getPressureStatus(shelf.pressure);
            const Icon = tempStatus.icon;

            return (
              <div
                key={shelf.id}
                className={`p-4 rounded-lg border-2 ${
                  tempStatus.status === 'critical'
                    ? 'border-red-300 bg-red-50'
                    : tempStatus.status === 'warning'
                    ? 'border-orange-300 bg-orange-50'
                    : 'border-green-200 bg-green-50'
                }`}
              >
                {/* Shelf Header */}
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">{shelf.name}</h4>
                  <Icon className={`h-5 w-5 ${tempStatus.color}`} />
                </div>

                {/* Temperature */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Thermometer className="h-4 w-4 text-gray-600" />
                      <span className="text-sm text-gray-700">Temperature</span>
                    </div>
                    <span className={`text-lg font-bold ${tempStatus.color}`}>
                      {shelf.temperature}°C
                    </span>
                  </div>
                  <div className="text-xs text-gray-600">
                    Safe range: {shelf.temperatureThreshold.min}°C - {shelf.temperatureThreshold.max}°C
                  </div>
                  <div className={`text-xs font-medium ${tempStatus.color}`}>
                    {tempStatus.message}
                  </div>
                </div>

                {/* Pressure */}
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Gauge className="h-4 w-4 text-gray-600" />
                      <span className="text-sm text-gray-700">Pressure</span>
                    </div>
                    <span className={`text-sm font-semibold ${pressureStatus.color}`}>
                      {shelf.pressure} kPa
                    </span>
                  </div>
                </div>

                {/* Last Updated */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Updated: {new Date(shelf.lastUpdated).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EnvironmentalMonitoring;
