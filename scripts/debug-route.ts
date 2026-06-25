import { getAllStations } from "../lib/db";
import { buildNodes } from "../lib/routing/graph";
import { getDistanceMatrix } from "../lib/routing/osrm";
import { findRoute } from "../lib/routing/search";
import { getVehicle } from "../lib/vehicles";
import { milesToEnergyKwh } from "../lib/routing/energy";

function metersToMiles(m: number) {
  return m / 1609.344;
}

async function debugTrip(
  label: string,
  origin: { name: string; latitude: number; longitude: number },
  dest: { name: string; latitude: number; longitude: number },
) {
  console.log(`\n=== ${label} ===`);
  const stations = getAllStations();
  const nodes = buildNodes(origin, dest, stations);
  const corridor = nodes.filter((n) => n.isStation);
  console.log("corridor stations:", corridor.map((n) => n.name));

  const matrix = await getDistanceMatrix(nodes);
  const vehicle = getVehicle("model-y-lr");
  const maxHopMiles =
    (vehicle.batteryKwh * 0.8) / ((vehicle.whPerMile * 1.1) / 1000);

  console.log(`max hop ~${maxHopMiles.toFixed(0)} mi from 90% to 10% reserve`);

  nodes.forEach((n, i) => console.log(`  [${i}] ${n.name}`));

  for (let j = 1; j < nodes.length; j++) {
    const leg = matrix[0][j];
    if (!leg) continue;
    const miles = metersToMiles(leg.distanceMeters);
    const arrive =
      90 -
      (milesToEnergyKwh(miles, vehicle) / vehicle.batteryKwh) * 100;
    console.log(
      `origin -> ${nodes[j].name}: ${miles.toFixed(0)} mi, arrive ${arrive.toFixed(0)}%`,
    );
  }

  const stationIdx = nodes.findIndex((n) => n.name.includes("New Braunfels") && n.isStation);
  const destIdx = nodes.length - 1;
  if (stationIdx >= 0) {
    const leg = matrix[stationIdx][destIdx];
    if (leg) {
      const miles = metersToMiles(leg.distanceMeters);
      console.log(
        `station -> dest: ${miles.toFixed(1)} mi (from idx ${stationIdx} to ${destIdx})`,
      );
    }
  }

  const path = findRoute(nodes, matrix, vehicle, 90, 15, 10);
  console.log("path steps:", path?.length ?? 0);
  if (path) {
    for (const [i, s] of path.entries()) {
      console.log(
        i + 1,
        nodes[s.fromIndex].name,
        "->",
        nodes[s.toIndex].name,
        `${s.distanceMiles.toFixed(1)}mi`,
        "arr",
        s.arrivalSoc.toFixed(1),
        "dep",
        s.departureSoc.toFixed(1),
      );
    }
  }
}

async function main() {
  await debugTrip("Dallas -> Atlanta", {
    name: "Dallas",
    latitude: 32.7767,
    longitude: -96.797,
  }, {
    name: "Atlanta",
    latitude: 33.749,
    longitude: -84.388,
  });

  await debugTrip("Austin -> New Braunfels", {
    name: "Austin",
    latitude: 30.2672,
    longitude: -97.7431,
  }, {
    name: "New Braunfels",
    latitude: 29.703,
    longitude: -98.1245,
  });

  await debugTrip("San Antonio -> Daytona Beach", {
    name: "San Antonio",
    latitude: 29.4241,
    longitude: -98.4936,
  }, {
    name: "Daytona Beach",
    latitude: 29.2108,
    longitude: -81.0228,
  });
}

main();