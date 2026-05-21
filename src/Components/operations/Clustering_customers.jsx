
import axios from "axios";
import { get, ref, set, update } from "firebase/database";
import React, { useState, useEffect } from "react";
import { useLoader } from "../../loader/LoaderContext";
import { database } from "../../Database/firebase";
import Swal from "sweetalert2";

// Haversine distance in kilometers
function haversine([lat1, lng1], [lat2, lng2]) {
  const R = 6371; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// KMeans using fixed centroids (for reusing old clusters)
function assignToExistingClusters(data, centroids) {
  const clusters = new Array(data.length).fill(-1);

  for (let i = 0; i < data.length; i++) {
    const point = data[i];
    const distances = centroids.map((c) => haversine(c, point));
    const minIdx = distances.indexOf(Math.min(...distances));
    clusters[i] = minIdx;
  }
  return clusters;
}

// Balanced K-Means for fresh clustering
function kMeansGeo(data, k, maxIter = 100, balanceTolerance = 0.15) {
  let centroids = [];
  for (let i = 0; i < k; i++) {
    centroids.push(data[Math.floor(Math.random() * data.length)]);
  }

  let clusters = new Array(data.length).fill(-1);
  const idealSize = Math.floor(data.length / k);
  const maxSize = Math.ceil(idealSize * (1 + balanceTolerance));
  const minSize = Math.floor(idealSize * (1 - balanceTolerance));

  for (let iter = 0; iter < maxIter; iter++) {
    let clusterMembers = Array.from({ length: k }, () => []);

    for (let i = 0; i < data.length; i++) {
      const point = data[i];
      const distances = centroids.map((c) => haversine(c, point));
      const order = distances.map((d, idx) => [idx, d]).sort((a, b) => a[1] - b[1]);

      let assigned = false;
      for (const [idx] of order) {
        if (clusterMembers[idx].length < maxSize) {
          clusterMembers[idx].push(point);
          clusters[i] = idx;
          assigned = true;
          break;
        }
      }
      if (!assigned) {
        const [closestIdx] = order[0];
        clusterMembers[closestIdx].push(point);
        clusters[i] = closestIdx;
      }
    }

    for (let i = 0; i < k; i++) {
      const clusterPoints = clusterMembers[i];
      if (clusterPoints.length > 0) {
        centroids[i] = [
          clusterPoints.reduce((sum, p) => sum + p[0], 0) / clusterPoints.length,
          clusterPoints.reduce((sum, p) => sum + p[1], 0) / clusterPoints.length,
        ];
      }
    }
  }

  return { clusters, centroids };
}

const ClusteringCustomersGeo = () => {
  const { showLoader, hideLoader } = useLoader();
  const [customers, setCustomers] = useState({});

  const fetchCustomers = async () => {
    const customersRef = ref(database, "customers");
    const snapshot = await get(customersRef);
    if (snapshot.exists()) {
      const data = Object.values(snapshot.val());
      const groupedByAssociate = data.reduce((acc, customer) => {
        const key = customer.createdBy || "Unknown";
        if (!acc[key]) acc[key] = [];
        acc[key].push(customer);
        return acc;
      }, {});
      setCustomers(groupedByAssociate);
    }
  };

  useEffect(() => {
    if (customers && Object.keys(customers).length > 0) {
      updateAllAssociates();
    }
  }, [customers]);

  const updateAllAssociates = async () => {
    showLoader();
    try {
      const updates = {};
      const k = 6;
      const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

      // Fetch previous clusters (centroids)
      const prevRoutesSnap = await get(ref(database, "customer_routes"));
      const prevRoutes = prevRoutesSnap.exists() ? prevRoutesSnap.val() : {};

      for (const associateId in customers) {
        const associateCustomers = customers[associateId];
        if (!associateCustomers || associateCustomers.length === 0) continue;

        const validCustomers = associateCustomers.filter((c) => c.location);
        if (validCustomers.length === 0) continue;

        const data = validCustomers
          .map((c) => [c.location?.lat || null, c.location?.lng || null])
          .filter((coord) => coord[0] !== null && coord[1] !== null);

        let assignmentsByDay = daysOfWeek.reduce((acc, day) => {
          acc[day] = [];
          return acc;
        }, {});

        let centroids = [];

        // ✅ Reuse previous centroids if available
        if (prevRoutes[associateId]) {
          const prevRoutesList = prevRoutes[associateId].routes || [];
          centroids = prevRoutesList
            .map((r) => {
              const list = r.list || [];
              if (list.length === 0) return null;
              const avgLat = list.reduce((sum, c) => sum + c.location.lat, 0) / list.length;
              const avgLng = list.reduce((sum, c) => sum + c.location.lng, 0) / list.length;
              return [avgLat, avgLng];
            })
            .filter(Boolean);

          if (centroids.length === k) {
            const clusters = assignToExistingClusters(data, centroids);
            validCustomers.forEach((c, idx) => {
              const day = daysOfWeek[clusters[idx]];
              assignmentsByDay[day].push(c);
            });
          } else {
            // If centroids missing or invalid, run fresh clustering
            const { clusters, centroids: newCentroids } = kMeansGeo(data, k);
            centroids = newCentroids;
            validCustomers.forEach((c, idx) => {
              const day = daysOfWeek[clusters[idx]];
              assignmentsByDay[day].push(c);
            });
          }
        } else {
          // First-time clustering
          const { clusters, centroids: newCentroids } = kMeansGeo(data, k);
          centroids = newCentroids;
          validCustomers.forEach((c, idx) => {
            const day = daysOfWeek[clusters[idx]];
            assignmentsByDay[day].push(c);
          });
        }

        updates[associateId] = {
          created_at: new Date().toISOString(),
          routes: Object.entries(assignmentsByDay).map(([day, list]) => ({
            day,
            list,
          })),
        };
      }

      await set(ref(database, "customer_routes"), updates);

      Swal.fire({
        title: "Updated!",
        text: "Customer routes successfully updated (with reused clusters).",
        icon: "success",
        timer: 2000,
      });
    } catch (error) {
      console.error("Error updating associates:", error);
    } finally {
      hideLoader();
      window.location.reload();
    }
  };

  return (
    <button
      onClick={fetchCustomers}
      className="bg-teal-600 hover:bg-teal-700 text-white text-sm px-3 py-1 rounded-md transition"
    >
      Update
    </button>
  );
};


export default ClusteringCustomersGeo;
