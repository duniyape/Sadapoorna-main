
// pages/FollowUpForm.jsx (Updated Tailwind Markup)
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDatabase, ref, push, update,get } from "firebase/database";
import { useLoader } from "../../loader/LoaderContext";
import Swal from "sweetalert2";

const FollowUpForm = ({ user, customerId: propCustomerId ,onSuccess }) => { // Accept customerId as a prop
    const { showLoader, hideLoader } = useLoader();
    // Use propCustomerId if available, otherwise fallback to useParams
    const { customerId: paramId } = useParams();
    const customerId = propCustomerId || paramId;
    
    const [status, setStatus] = useState("Follow-up Later");
    const [notes, setNotes] = useState("");
    const [Locat, setLocat] = useState(null);
    const navigate = useNavigate();

    // --- Geolocation Logic ---
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setLocat({
                        lat: pos.coords.latitude,
                        lng: pos.coords.longitude,
                    });
                    console.log('done')
                },
                (err) => {
                    if (err.code === 1) {
                        console.error("Location permission denied.");
                    } else {
                        console.error("Geolocation error:", err.message);
                    }
                },
                { enableHighAccuracy: true }
            );
        } else {
            console.log('Geolocation not supported.');
        }
    }, []);
    // --- End Geolocation Logic ---

    const getDistanceInMeters = (lat1, lng1, lat2, lng2) => {
  const R = 6371e3;
  const toRad = (v) => (v * Math.PI) / 180;

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lng2 - lng1);

  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

                const handleSubmit = async (e) => {
            e.preventDefault();
            showLoader();

            try {
                const db = getDatabase();
                const customerRef = ref(db, `customers/${customerId}`);
                const followupRef = ref(db, `followups/${customerId}`);

                const snapshot = await get(customerRef);
                if (!snapshot.exists()) {
                throw new Error("Customer not found");
                }

                const customerData = snapshot.val();
                const ALLOWED_RADIUS = 100; // meters

                // 🔴 Current location must exist
                if (!Locat) {
                Swal.fire({
                    icon: "warning",
                    title: "Location Required",
                    text: "Unable to fetch your current location"
                });
                return;
                }

                // 🟢 CASE 1: Customer location NOT set → save it
                if (!customerData.location) {
                await update(customerRef, {
                    location: Locat,
                    visit: new Date().toISOString(),
                });
                } 
                // 🔴 CASE 2: Customer location exists → validate distance
                else {
                const distance = getDistanceInMeters(
                    customerData.location.lat,
                    customerData.location.lng,
                    Locat.lat,
                    Locat.lng
                );

                if (distance > ALLOWED_RADIUS) {
                    Swal.fire({
                    icon: "error",
                    title: "Outside Customer Location",
                    text: `You are ${Math.round(distance)} meters away from customer`
                    });
                    return;
                }
                await update(customerRef, {
                    visit: new Date().toISOString(),
                });
                }

                // ✅ Follow-up allowed
                const data = {
                associateId: user,
                status,
                notes,
                location: Locat,
                date: new Date().toISOString().split("T")[0],
                createdAt: new Date().toISOString(),
                };

                await push(followupRef, data);

                Swal.fire({
                title: "Successful!",
                text: `✅ Follow-up logged for Customer ID: ${customerId}`,
                icon: "success",
                timer: 2000,
                showConfirmButton: false
                });

                setNotes("");
                onSuccess();

            } catch (error) {
                console.error("Follow-up error:", error);
                Swal.fire({
                title: "Error!",
                text: "Failed to submit follow-up",
                icon: "error"
                });
            } finally {
                hideLoader();
            }
            };


    // --- End Submission Logic ---

    return (
        <form 
            onSubmit={handleSubmit}
            className="p-6 max-w-2xl mx-auto bg-white rounded-xl shadow-2xl border border-gray-100 dark:bg-gray-800 dark:border-gray-700"
        >
            <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white mb-6 border-b pb-3 border-gray-200 dark:border-gray-700">
                Record Customer Follow-up
            </h2>
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-4">
                Logging interaction for Customer ID: <strong className="text-blue-600 dark:text-blue-400">{customerId}</strong>
            </p>

            {/* Status Field */}
            <div className="mb-4">
                <label htmlFor="status-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                </label>
                <select
                    id="status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                    <option value="Interested">👍 Interested - Likely to order soon</option>
                    <option value="Not Interested">👎 Not Interested - Needs marketing</option>
                    <option value="Follow-up Later">⏳ Follow-up Later - Next action needed</option>
                </select>
            </div>

            {/* Notes Field */}
            <div className="mb-6">
                <label htmlFor="notes-textarea" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Notes: <span className="text-red-500">*</span>
                </label>
                <textarea
                    id="notes-textarea"
                    placeholder="Enter detailed follow-up notes, next steps, and observations..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={5}
                    required
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out resize-none text-gray-800 dark:text-white dark:bg-gray-700"
                />
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Your current geolocation ({Locat ? 'Available' : 'Unavailable'}) will be saved with this record.
                </p>
            </div>

            {/* Submit Button */}
            <button
                type="submit"
                className="w-full py-3 bg-blue-600 text-white font-semibold text-lg rounded-lg shadow-xl hover:bg-blue-700 transition duration-200 focus:outline-none focus:ring-4 focus:ring-blue-500 focus:ring-opacity-50 disabled:bg-gray-400"
                disabled={!notes.trim()} // Disable if notes are empty
            >
                Submit Follow-up
            </button>
        </form>
    );
};

export default FollowUpForm;