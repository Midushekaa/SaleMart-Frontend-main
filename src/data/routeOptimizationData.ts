export interface RouteWaypoint {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  order: number;
  estimatedTime: string;
}

export interface RouteOptimizationResult {
  routeId: string;
  driverName: string;
  vehicleId: string;
  originalWaypoints: RouteWaypoint[];
  optimizedWaypoints: RouteWaypoint[];
  originalDistance: number;
  optimizedDistance: number;
  originalTime: number;
  optimizedTime: number;
  fuelSaved: number;
  co2Reduced: number;
}

const routeWaypointData: Record<
  string,
  {original: RouteWaypoint[];optimized: RouteWaypoint[];}> =
{
  'ds-1': {
    original: [
    {
      id: 'w1-1',
      name: 'Cebu RDC Warehouse',
      address: 'Mandaue City, Cebu',
      lat: 10.3236,
      lng: 123.9223,
      order: 1,
      estimatedTime: '08:00'
    },
    {
      id: 'w1-2',
      name: 'Lapu-Lapu Drop Point',
      address: 'Lapu-Lapu City, Cebu',
      lat: 10.3103,
      lng: 123.9494,
      order: 2,
      estimatedTime: '09:15'
    },
    {
      id: 'w1-3',
      name: 'Talisay Depot',
      address: 'Talisay City, Cebu',
      lat: 10.2447,
      lng: 123.8494,
      order: 3,
      estimatedTime: '10:45'
    },
    {
      id: 'w1-4',
      name: 'Villa Mini Mart',
      address: 'Cebu City Center',
      lat: 10.3157,
      lng: 123.8854,
      order: 4,
      estimatedTime: '14:30'
    }],

    optimized: [
    {
      id: 'w1-1',
      name: 'Cebu RDC Warehouse',
      address: 'Mandaue City, Cebu',
      lat: 10.3236,
      lng: 123.9223,
      order: 1,
      estimatedTime: '08:00'
    },
    {
      id: 'w1-3',
      name: 'Talisay Depot',
      address: 'Talisay City, Cebu',
      lat: 10.2447,
      lng: 123.8494,
      order: 2,
      estimatedTime: '08:50'
    },
    {
      id: 'w1-4',
      name: 'Villa Mini Mart',
      address: 'Cebu City Center',
      lat: 10.3157,
      lng: 123.8854,
      order: 3,
      estimatedTime: '09:35'
    },
    {
      id: 'w1-2',
      name: 'Lapu-Lapu Drop Point',
      address: 'Lapu-Lapu City, Cebu',
      lat: 10.3103,
      lng: 123.9494,
      order: 4,
      estimatedTime: '10:20'
    }]

  },
  'ds-2': {
    original: [
    {
      id: 'w2-1',
      name: 'Davao RDC Warehouse',
      address: 'Buhangin, Davao City',
      lat: 7.1075,
      lng: 125.6279,
      order: 1,
      estimatedTime: '07:00'
    },
    {
      id: 'w2-2',
      name: 'Toril Branch',
      address: 'Toril, Davao City',
      lat: 7.0134,
      lng: 125.5012,
      order: 2,
      estimatedTime: '08:30'
    },
    {
      id: 'w2-3',
      name: 'Matina Crossing',
      address: 'Matina, Davao City',
      lat: 7.0556,
      lng: 125.5778,
      order: 3,
      estimatedTime: '09:45'
    },
    {
      id: 'w2-4',
      name: "Elena's General Merchandise",
      address: 'Davao City Downtown',
      lat: 7.0731,
      lng: 125.6128,
      order: 4,
      estimatedTime: '10:00'
    }],

    optimized: [
    {
      id: 'w2-1',
      name: 'Davao RDC Warehouse',
      address: 'Buhangin, Davao City',
      lat: 7.1075,
      lng: 125.6279,
      order: 1,
      estimatedTime: '07:00'
    },
    {
      id: 'w2-4',
      name: "Elena's General Merchandise",
      address: 'Davao City Downtown',
      lat: 7.0731,
      lng: 125.6128,
      order: 2,
      estimatedTime: '07:35'
    },
    {
      id: 'w2-3',
      name: 'Matina Crossing',
      address: 'Matina, Davao City',
      lat: 7.0556,
      lng: 125.5778,
      order: 3,
      estimatedTime: '08:10'
    },
    {
      id: 'w2-2',
      name: 'Toril Branch',
      address: 'Toril, Davao City',
      lat: 7.0134,
      lng: 125.5012,
      order: 4,
      estimatedTime: '09:00'
    }]

  },
  'ds-3': {
    original: [
    {
      id: 'w3-1',
      name: 'Iloilo RDC Warehouse',
      address: 'Mandurriao, Iloilo City',
      lat: 10.7202,
      lng: 122.5621,
      order: 1,
      estimatedTime: '07:30'
    },
    {
      id: 'w3-2',
      name: 'Jaro Distribution Hub',
      address: 'Jaro, Iloilo City',
      lat: 10.7284,
      lng: 122.5644,
      order: 2,
      estimatedTime: '08:15'
    },
    {
      id: 'w3-3',
      name: 'La Paz Market Area',
      address: 'La Paz, Iloilo City',
      lat: 10.7156,
      lng: 122.5711,
      order: 3,
      estimatedTime: '09:30'
    },
    {
      id: 'w3-4',
      name: 'JG Convenience Store',
      address: 'Iloilo City Center',
      lat: 10.6969,
      lng: 122.5644,
      order: 4,
      estimatedTime: '11:00'
    }],

    optimized: [
    {
      id: 'w3-1',
      name: 'Iloilo RDC Warehouse',
      address: 'Mandurriao, Iloilo City',
      lat: 10.7202,
      lng: 122.5621,
      order: 1,
      estimatedTime: '07:30'
    },
    {
      id: 'w3-3',
      name: 'La Paz Market Area',
      address: 'La Paz, Iloilo City',
      lat: 10.7156,
      lng: 122.5711,
      order: 2,
      estimatedTime: '08:00'
    },
    {
      id: 'w3-2',
      name: 'Jaro Distribution Hub',
      address: 'Jaro, Iloilo City',
      lat: 10.7284,
      lng: 122.5644,
      order: 3,
      estimatedTime: '08:35'
    },
    {
      id: 'w3-4',
      name: 'JG Convenience Store',
      address: 'Iloilo City Center',
      lat: 10.6969,
      lng: 122.5644,
      order: 4,
      estimatedTime: '09:15'
    }]

  },
  'ds-4': {
    original: [
    {
      id: 'w4-1',
      name: 'CDO RDC Warehouse',
      address: 'Bulua, Cagayan de Oro',
      lat: 8.4822,
      lng: 124.6472,
      order: 1,
      estimatedTime: '06:30'
    },
    {
      id: 'w4-2',
      name: 'Uptown CDO Hub',
      address: 'Uptown, Cagayan de Oro',
      lat: 8.4542,
      lng: 124.6319,
      order: 2,
      estimatedTime: '07:20'
    },
    {
      id: 'w4-3',
      name: 'Cogon Market Area',
      address: 'Cogon, Cagayan de Oro',
      lat: 8.4833,
      lng: 124.65,
      order: 3,
      estimatedTime: '08:15'
    },
    {
      id: 'w4-4',
      name: 'Reyes Trading',
      address: 'CDO City Center',
      lat: 8.4769,
      lng: 124.6453,
      order: 4,
      estimatedTime: '09:30'
    }],

    optimized: [
    {
      id: 'w4-1',
      name: 'CDO RDC Warehouse',
      address: 'Bulua, Cagayan de Oro',
      lat: 8.4822,
      lng: 124.6472,
      order: 1,
      estimatedTime: '06:30'
    },
    {
      id: 'w4-3',
      name: 'Cogon Market Area',
      address: 'Cogon, Cagayan de Oro',
      lat: 8.4833,
      lng: 124.65,
      order: 2,
      estimatedTime: '06:45'
    },
    {
      id: 'w4-4',
      name: 'Reyes Trading',
      address: 'CDO City Center',
      lat: 8.4769,
      lng: 124.6453,
      order: 3,
      estimatedTime: '07:15'
    },
    {
      id: 'w4-2',
      name: 'Uptown CDO Hub',
      address: 'Uptown, Cagayan de Oro',
      lat: 8.4542,
      lng: 124.6319,
      order: 4,
      estimatedTime: '07:55'
    }]

  },
  'ds-5': {
    original: [
    {
      id: 'w5-1',
      name: 'Manila RDC Warehouse',
      address: 'Tondo, Manila',
      lat: 14.6091,
      lng: 120.9762,
      order: 1,
      estimatedTime: '08:00'
    },
    {
      id: 'w5-2',
      name: 'Caloocan Drop Point',
      address: 'Caloocan City',
      lat: 14.6488,
      lng: 120.984,
      order: 2,
      estimatedTime: '09:00'
    },
    {
      id: 'w5-3',
      name: 'Novaliches Hub',
      address: 'Novaliches, Quezon City',
      lat: 14.73,
      lng: 121.0437,
      order: 3,
      estimatedTime: '10:30'
    },
    {
      id: 'w5-4',
      name: 'Tan Sari-Sari Store',
      address: 'Quezon City',
      lat: 14.676,
      lng: 121.0437,
      order: 4,
      estimatedTime: '15:00'
    }],

    optimized: [
    {
      id: 'w5-1',
      name: 'Manila RDC Warehouse',
      address: 'Tondo, Manila',
      lat: 14.6091,
      lng: 120.9762,
      order: 1,
      estimatedTime: '08:00'
    },
    {
      id: 'w5-2',
      name: 'Caloocan Drop Point',
      address: 'Caloocan City',
      lat: 14.6488,
      lng: 120.984,
      order: 2,
      estimatedTime: '08:40'
    },
    {
      id: 'w5-4',
      name: 'Tan Sari-Sari Store',
      address: 'Quezon City',
      lat: 14.676,
      lng: 121.0437,
      order: 3,
      estimatedTime: '09:25'
    },
    {
      id: 'w5-3',
      name: 'Novaliches Hub',
      address: 'Novaliches, Quezon City',
      lat: 14.73,
      lng: 121.0437,
      order: 4,
      estimatedTime: '10:05'
    }]

  },
  'ds-6': {
    original: [
    {
      id: 'w6-1',
      name: 'CDO RDC Warehouse',
      address: 'Bulua, Cagayan de Oro',
      lat: 8.4822,
      lng: 124.6472,
      order: 1,
      estimatedTime: '10:00'
    },
    {
      id: 'w6-2',
      name: 'Carmen Market',
      address: 'Carmen, Cagayan de Oro',
      lat: 8.4861,
      lng: 124.6389,
      order: 2,
      estimatedTime: '11:00'
    },
    {
      id: 'w6-3',
      name: 'Divisoria CDO',
      address: 'Divisoria, Cagayan de Oro',
      lat: 8.4803,
      lng: 124.6458,
      order: 3,
      estimatedTime: '12:30'
    },
    {
      id: 'w6-4',
      name: 'Reyes Trading',
      address: 'CDO City Center',
      lat: 8.4769,
      lng: 124.6453,
      order: 4,
      estimatedTime: '14:00'
    }],

    optimized: [
    {
      id: 'w6-1',
      name: 'CDO RDC Warehouse',
      address: 'Bulua, Cagayan de Oro',
      lat: 8.4822,
      lng: 124.6472,
      order: 1,
      estimatedTime: '10:00'
    },
    {
      id: 'w6-3',
      name: 'Divisoria CDO',
      address: 'Divisoria, Cagayan de Oro',
      lat: 8.4803,
      lng: 124.6458,
      order: 2,
      estimatedTime: '10:20'
    },
    {
      id: 'w6-4',
      name: 'Reyes Trading',
      address: 'CDO City Center',
      lat: 8.4769,
      lng: 124.6453,
      order: 3,
      estimatedTime: '10:45'
    },
    {
      id: 'w6-2',
      name: 'Carmen Market',
      address: 'Carmen, Cagayan de Oro',
      lat: 8.4861,
      lng: 124.6389,
      order: 4,
      estimatedTime: '11:15'
    }]

  },
  'ds-7': {
    original: [
    {
      id: 'w7-1',
      name: 'Manila RDC Warehouse',
      address: 'Tondo, Manila',
      lat: 14.6091,
      lng: 120.9762,
      order: 1,
      estimatedTime: '07:00'
    },
    {
      id: 'w7-2',
      name: 'Pasay Transfer Hub',
      address: 'Pasay City',
      lat: 14.5378,
      lng: 121.0014,
      order: 2,
      estimatedTime: '08:15'
    },
    {
      id: 'w7-3',
      name: 'BGC Logistics Point',
      address: 'Taguig City',
      lat: 14.5547,
      lng: 121.0509,
      order: 3,
      estimatedTime: '09:30'
    },
    {
      id: 'w7-4',
      name: 'Cruz Grocery',
      address: 'Makati City',
      lat: 14.5547,
      lng: 121.0244,
      order: 4,
      estimatedTime: '10:00'
    }],

    optimized: [
    {
      id: 'w7-1',
      name: 'Manila RDC Warehouse',
      address: 'Tondo, Manila',
      lat: 14.6091,
      lng: 120.9762,
      order: 1,
      estimatedTime: '07:00'
    },
    {
      id: 'w7-2',
      name: 'Pasay Transfer Hub',
      address: 'Pasay City',
      lat: 14.5378,
      lng: 121.0014,
      order: 2,
      estimatedTime: '07:45'
    },
    {
      id: 'w7-4',
      name: 'Cruz Grocery',
      address: 'Makati City',
      lat: 14.5547,
      lng: 121.0244,
      order: 3,
      estimatedTime: '08:20'
    },
    {
      id: 'w7-3',
      name: 'BGC Logistics Point',
      address: 'Taguig City',
      lat: 14.5547,
      lng: 121.0509,
      order: 4,
      estimatedTime: '08:55'
    }]

  }
};

const optimizationResults: Record<
  string,
  Omit<RouteOptimizationResult, 'routeId' | 'driverName' | 'vehicleId'>> =
{
  'ds-1': {
    originalWaypoints: routeWaypointData['ds-1'].original,
    optimizedWaypoints: routeWaypointData['ds-1'].optimized,
    originalDistance: 42.3,
    optimizedDistance: 31.7,
    originalTime: 155,
    optimizedTime: 120,
    fuelSaved: 185,
    co2Reduced: 2.8
  },
  'ds-2': {
    originalWaypoints: routeWaypointData['ds-2'].original,
    optimizedWaypoints: routeWaypointData['ds-2'].optimized,
    originalDistance: 38.1,
    optimizedDistance: 28.4,
    originalTime: 140,
    optimizedTime: 105,
    fuelSaved: 165,
    co2Reduced: 2.5
  },
  'ds-3': {
    originalWaypoints: routeWaypointData['ds-3'].original,
    optimizedWaypoints: routeWaypointData['ds-3'].optimized,
    originalDistance: 22.5,
    optimizedDistance: 17.8,
    originalTime: 105,
    optimizedTime: 78,
    fuelSaved: 82,
    co2Reduced: 1.2
  },
  'ds-4': {
    originalWaypoints: routeWaypointData['ds-4'].original,
    optimizedWaypoints: routeWaypointData['ds-4'].optimized,
    originalDistance: 28.7,
    optimizedDistance: 19.2,
    originalTime: 120,
    optimizedTime: 82,
    fuelSaved: 162,
    co2Reduced: 2.4
  },
  'ds-5': {
    originalWaypoints: routeWaypointData['ds-5'].original,
    optimizedWaypoints: routeWaypointData['ds-5'].optimized,
    originalDistance: 52.1,
    optimizedDistance: 38.6,
    originalTime: 180,
    optimizedTime: 130,
    fuelSaved: 230,
    co2Reduced: 3.5
  },
  'ds-6': {
    originalWaypoints: routeWaypointData['ds-6'].original,
    optimizedWaypoints: routeWaypointData['ds-6'].optimized,
    originalDistance: 18.4,
    optimizedDistance: 12.9,
    originalTime: 95,
    optimizedTime: 62,
    fuelSaved: 94,
    co2Reduced: 1.4
  },
  'ds-7': {
    originalWaypoints: routeWaypointData['ds-7'].original,
    optimizedWaypoints: routeWaypointData['ds-7'].optimized,
    originalDistance: 35.6,
    optimizedDistance: 26.1,
    originalTime: 130,
    optimizedTime: 95,
    fuelSaved: 162,
    co2Reduced: 2.4
  }
};

const driverVehicleMap: Record<
  string,
  {driverName: string;vehicleId: string;}> =
{
  'ds-1': { driverName: 'Fernando Bautista', vehicleId: 'v-1' },
  'ds-2': { driverName: 'Eduardo Mendoza', vehicleId: 'v-3' },
  'ds-3': { driverName: 'Ramon Dela Rosa', vehicleId: 'v-2' },
  'ds-4': { driverName: 'Gregorio Pascual', vehicleId: 'v-5' },
  'ds-5': { driverName: 'Fernando Bautista', vehicleId: 'v-1' },
  'ds-6': { driverName: 'Gregorio Pascual', vehicleId: 'v-5' },
  'ds-7': { driverName: 'Ramon Dela Rosa', vehicleId: 'v-2' }
};

export function getOptimizationForRoute(
deliveryId: string)
: RouteOptimizationResult | null {
  const result = optimizationResults[deliveryId];
  const meta = driverVehicleMap[deliveryId];
  if (!result || !meta) return null;
  return {
    routeId: deliveryId,
    driverName: meta.driverName,
    vehicleId: meta.vehicleId,
    ...result
  };
}

export function getOptimizationForAll(): RouteOptimizationResult[] {
  return Object.keys(optimizationResults).
  map((id) => getOptimizationForRoute(id)).
  filter((r): r is RouteOptimizationResult => r !== null);
}

export function getRouteEfficiency(deliveryId: string): number {
  const result = optimizationResults[deliveryId];
  if (!result) return 75;
  const ratio = result.optimizedDistance / result.originalDistance;
  return Math.round((1 - (1 - ratio) * 0.5) * 100);
}

export function getRouteDistance(deliveryId: string): number {
  const result = optimizationResults[deliveryId];
  return result?.originalDistance ?? 25;
}

export function getRouteTime(deliveryId: string): number {
  const result = optimizationResults[deliveryId];
  return result?.originalTime ?? 90;
}