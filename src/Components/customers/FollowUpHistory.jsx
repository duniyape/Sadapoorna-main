
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getDatabase, ref, onValue } from "firebase/database";
// Import the form component (assuming its file name is FollowUpForm.jsx)
import FollowUpForm from './FollowUpForm'; 

const FollowUpHistory = ({ customerId: propCustomerId, user }) => {
    // Determine the customer ID
    const { customerId: paramId } = useParams();
    const customerId = propCustomerId || paramId;

    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFormVisible, setIsFormVisible] = useState(false);

    // Function to reload history after submission (passed to the form)
    const handleFormSubmitSuccess = () => {
        setIsFormVisible(false);
    };

    useEffect(() => {
        if (!customerId) return;
        setLoading(true);

        const db = getDatabase();
        const historyRef = ref(db, `followups/${customerId}`); 
        
        const unsubscribe = onValue(historyRef, (snapshot) => {
            const data = snapshot.val();
            let formatted = [];
            if (data) {
                formatted = Object.entries(data).map(([id, val]) => ({
                    id,
                    ...val,
                    dateObj: new Date(val.createdAt || val.date), 
                }))
                .sort((a, b) => b.dateObj - a.dateObj);
            }
            setHistory(formatted);
            setLoading(false);
        }, (error) => {
            console.error("Firebase follow-up history error:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [customerId]);

    const getStatusStyles = (status) => {
        switch (status) {
            case "Interested":
                return { color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-800' };
            case "Not Interested":
                return { color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-800' };
            case "Follow-up Later":
                return { color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-800' };
            default:
                return { color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-700' };
        }
    };

    if (loading) {
        return <div className="p-4 sm:p-8 text-center text-gray-500">Loading follow-up history...</div>;
    }

    return (
        <div className="flex flex-col gap-4 sm:gap-6">

            {/* --- ADD FOLLOW-UP SECTION --- */}
            {isFormVisible ? (
                // Padding adjusted: p-4 on mobile, p-6 on small+
                <div className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-blue-400">
                    <div className="flex justify-end mb-4">
                        <button
                            onClick={() => setIsFormVisible(false)}
                            className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>
                    <FollowUpForm 
                        user={user} 
                        customerId={customerId} 
                        onSuccess={handleFormSubmitSuccess} 
                    />
                </div>
            ) : (
                // Button padding is fine
                <button
                    onClick={() => setIsFormVisible(true)}
                    className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-lg shadow-xl hover:bg-blue-700 transition duration-150 flex items-center justify-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                    Add New Follow-up
                </button>
            )}
            
            {/* --- HISTORY TIMELINE --- */}
            {/* Padding adjusted: p-4 on mobile, p-6 on small+ */}
            <div className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-6 sm:mb-8 border-b pb-3">
                  Follow-up Timeline
                </h2>

                {history.length === 0 ? (
                    <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                        No recorded interactions yet. Click "Add New Follow-up" to start.
                    </div>
                ) : (
                    // KEY ADJUSTMENT: Reduced left margin on mobile (ml-2) and increase on medium+ (md:ml-12)
                    <div className="relative border-l border-gray-300 dark:border-gray-700 ml-2 sm:ml-4 md:ml-12">
                        {history.map((item, index) => {
                            const statusStyles = getStatusStyles(item.status);
                            const formattedDate = new Date(item.createdAt || item.date).toLocaleDateString('en-IN', {
                                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                            });

                            return (
                                // Individual item offset also adjusted: ml-4 on mobile, ml-6 on small+
                                <div key={item.id} className="mb-6 sm:mb-8 ml-4 sm:ml-6 md:ml-10">
                                    {/* Timeline Circle */}
                                    <span className={`absolute flex items-center justify-center w-6 h-6 rounded-full -left-3 ring-8 ring-white dark:ring-gray-800 ${statusStyles.bg}`}>
                                        <svg className={`w-3 h-3 ${statusStyles.color}`} fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"></path></svg>
                                    </span>
                                    
                                    {/* Card Content: Reduced padding on mobile (p-4) */}
                                    <div className="p-4 sm:p-5 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md border border-gray-200 dark:border-gray-600 transition hover:shadow-lg duration-150">
                                        
                                        <div className="flex justify-between items-start mb-3 border-b border-gray-200 dark:border-gray-600 pb-2">
                                            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusStyles.bg} ${statusStyles.color}`}>
                                                {item.status}
                                            </span>
                                            <time className="block text-xs font-normal leading-none text-gray-500 dark:text-gray-400">
                                                📅 {formattedDate}
                                            </time>
                                        </div>
                                        
                                        <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                                            **Notes:** {item.notes}
                                        </p>
                                        
                                        <footer className="pt-3 mt-3 border-t border-gray-200 dark:border-gray-600 text-xs text-gray-500 dark:text-gray-400">
                                            Logged by Associate ID: {item.associateId}
                                            {item.location && <span> | Location tracked</span>}
                                        </footer>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FollowUpHistory;