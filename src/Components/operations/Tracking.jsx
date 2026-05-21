
import { useEffect, useRef } from "react";
import { ref, push, set, get, remove } from "firebase/database";
import { database } from "../../Database/firebase";

// helper: calculate distance (Haversine formula)
const getDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371e3; // radius of earth in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // in meters
};

const Tracking = ({ userId }) => {
  const lastSaved = useRef({ lat: null, lng: null, timestamp: 0 });

  useEffect(() => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported!");
      return;
    }

    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const locRef = ref(database, `locations/${today}/${userId}`);

    // Cleanup function: remove data older than 7 days
    const cleanOldData = async () => {
      const now = new Date();
      const cutoff = new Date(now.setDate(now.getDate() - 2))
        .toISOString()
        .split("T")[0];
      const oldRef = ref(database, "locations");
      const snap = await get(oldRef);
      if (snap.exists()) {
        Object.keys(snap.val()).forEach(async (dateKey) => {
          if (dateKey < cutoff) {
            await remove(ref(database, `locations/${dateKey}`));
          }
        });
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const now = Date.now();

        const { lat, lng, timestamp } = lastSaved.current;

        let shouldSave = false;

        // If no previous save
        if (!lat || !lng) {
          shouldSave = true;
        } else {
          const dist = getDistance(lat, lng, latitude, longitude);
          const timeDiff = (now - timestamp) / 1000 / 60;
          if (dist >= 500 && timeDiff >= 10) {
              shouldSave = true;
          }
        }

        if (shouldSave) {
          const newEntryRef = push(locRef);
          await set(newEntryRef, {
            lat: latitude,
            lng: longitude,
            timestamp: now,
          });

          // update last saved ref
          lastSaved.current = { lat: latitude, lng: longitude, timestamp: now };
          cleanOldData();
        }
      },
      (err) => {
        console.error("Location error:", err);
        if (err.code === 1) alert("Permission denied! Please enable location.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    // cleanup on unmount
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [userId]);

  return null; // background tracking
};

export default Tracking;
