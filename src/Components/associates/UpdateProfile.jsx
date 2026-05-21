import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Swal from 'sweetalert2'; 
import { getDatabase, ref, update, get } from 'firebase/database'; // Real imports
const db = getDatabase();

// --- Icon Simulation (Reused) ---
const getIcon = (name, className) => {
    const icons = {
        Mail: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
        Phone: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>,
        Briefcase: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.5h-2.25V6.75A2.25 2.25 0 0016.5 4.5H7.5A2.25 2.25 0 005.25 6.75v6.75H3m18 0h-18m18 0v2.25A2.25 2.25 0 0118.75 18h-13.5A2.25 2.25 0 013 15.75V13.5m18 0h-18" /></svg>,
        Location: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
        Banknotes: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 2v8m0 0a2 2 0 100 4 2 2 0 000-4zM7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>,
        IdCard: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2v-3M10 6s2-2 4-2 6 2 6 2v2M10 6h4M5 10h2M5 14h2M17 14h2M17 10h2" /></svg>,
        Key: <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2v5.5a5.5 5.5 0 01-11 0V9a2 2 0 012-2h5m-5 6h.01M17 13h.01M17 11h.01" /></svg>
    };
    return icons[name] || icons.Mail;
};


// --- Custom Form Field Component (Enhanced styling) ---
const FormField = ({ iconName, label, name, value, type = 'text', onChange, disabled = false, options }) => (
    <div className="space-y-1">
        <label htmlFor={name} className="flex items-center text-sm font-medium text-gray-700">
            {getIcon(iconName, "w-4 h-4 mr-2 text-teal-600 flex-shrink-0")}
            {label}
        </label>
        {type === 'select' && options ? (
             <select
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className="w-full p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-teal-500 focus:border-teal-500 disabled:bg-gray-100 disabled:text-gray-500 transition duration-150"
            >
                {options.map(option => (
                    <option key={option} value={option}>{option}</option>
                ))}
            </select>
        ) : (
            <input
                id={name}
                name={name}
                type={type}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className="w-full p-2 border border-gray-300 rounded-lg shadow-sm focus:ring-teal-500 focus:border-teal-500 disabled:bg-gray-100 disabled:text-gray-500 transition duration-150"
                placeholder={label}
            />
        )}
       
    </div>
);


// --- Form Section Component (Wrapped in a Card) ---
const FormSection = ({ title, fields, formData, handleChange }) => (
    <div className="p-5 bg-white rounded-xl shadow-lg border border-gray-100 transition hover:shadow-xl">
        <h2 className="text-xl font-bold text-gray-800 border-b-2 border-teal-500 pb-2 mb-4 flex items-center">
            <span className="text-2xl mr-2">📑</span> {title}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {fields.map((field) => (
                <FormField
                    key={field.name}
                    {...field}
                    value={formData[field.name] || ''}
                    onChange={handleChange}
                    disabled={field.disabled}
                />
            ))}
        </div>
    </div>
);


// --- Main Component ---
const StaffDetailsUpdateForm = () => {
    
    // Get staffId from URL parameter named 'id'
    const { id } = useParams();

    const [formData, setFormData] = useState(null);
    const [initialData, setInitialData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Fetch data based on the ID from the URL
    useEffect(() => {
        const fetchStaffData = async () => {
            if (!id) return;
            setIsLoading(true);
            try {
                const userRef = ref(db, `users/${id}`); // Real Firebase reference
                const snapshot = await get(userRef); 
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    setFormData(data);
                    setInitialData(data); // Store original data for reset function
                } else {
                    Swal.fire('Error', `Staff ID ${id} not found in the database.`, 'error');
                }
            } catch (error) {
                console.error("Firebase Read Error:", error);
                Swal.fire('Error', 'Failed to load staff details from database.', 'error');
            } finally {
                setIsLoading(false);
            }
        };
        fetchStaffData();
    }, [id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevData => ({
            ...prevData,
            [name]: value,
        }));
    };

    /**
     * Handles the form submission and updates the Firebase Realtime Database.
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        
        try {
            const userRef = ref(db, `users/${id}`); // Real Firebase reference
            await update(userRef, formData); // Real Firebase update
       

            // Use SweetAlert2 for SUCCESS
            Swal.fire({
                icon: 'success',
                title: 'Saved!',
                text: `${formData.name}'s profile has been updated successfully.`,
                showConfirmButton: false,
                timer: 2000
            });
            setInitialData(formData); 
        } catch (error) {
            console.error("Firebase Update Error:", error);
            // Use SweetAlert2 for ERROR
            Swal.fire({
                icon: 'error',
                title: 'Update Failed',
                text: `Could not save changes. Details: ${error.message || 'Check console.'}`
            });
        } finally {
            setIsSaving(false);
        }
    };
    
    // --- Form Field Definitions (Reused) ---
    const professionalFields = [
        { label: "Job Title", name: "jobTitle", icon: "Briefcase" },
        { label: "Department", name: "department", icon: "Briefcase" },
        { label: "Manager", name: "manager", icon: "Briefcase" },
        { label: "Role", name: "role", icon: "Briefcase", type: "select", options: ["admin", "sales executive",'team lead', "supervisor"] },
        { label: "Salary", name: "salary", icon: "Briefcase", type: "number" },
    ];
    const contactFields = [
        { label: "Primary Email", name: "email", icon: "Mail" },
        { label: "Contact No.", name: "contact", icon: "Phone" },
        { label: "Emergency Contact", name: "emergencyContact", icon: "Phone" },
        { label: "Blood Group", name: "bloodgroup", icon: "Phone" },
        { label: "Address Line", name: "address", icon: "Location" },
        { label: "City", name: "city", icon: "Location" },
        { label: "Pincode", name: "pincode", icon: "Location" },
    ];
    const bankFields = [
        { label: "Bank Name", name: "bank", icon: "Banknotes" },
        { label: "Branch", name: "branch", icon: "Banknotes" },
        { label: "Account No.", name: "account", icon: "Banknotes", type: "number" },
        { label: "IFSC Code", name: "ifsc", icon: "Key" },
    ];
    const identityFields = [
        { label: "Aadhar No.", name: "aadhar", icon: "IdCard", disabled: true },
        { label: "PAN No.", name: "pan", icon: "IdCard", disabled: true },
    ];


    if (isLoading || !formData) {
        return (
            <div className="max-w-5xl mx-auto p-10 text-center bg-white rounded-xl shadow-lg">
                <p className="text-xl text-teal-600">
                    <span className="animate-spin mr-2">🔄</span> Fetching data for Staff ID: **{id || 'N/A'}**...
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto p-6 bg-gray-50">
            
            {/* --- Header --- */}
            <div className="p-5 bg-white rounded-xl shadow-lg mb-6 top-0 z-10 border-t-4 border-teal-600">
                <h1 className="text-3xl font-extrabold text-indigo-800">
                    Editing: {formData.name}
                </h1>
                <p className="text-md font-medium text-gray-500">
                    Staff ID: **{formData.empID}** | Department: **{formData.department}**
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 pb-20">
                
                <FormSection title="Employment and Role" fields={professionalFields} formData={formData} handleChange={handleChange} />
                <FormSection title="Contact and Location" fields={contactFields} formData={formData} handleChange={handleChange} />
                <FormSection title="Bank Account Details" fields={bankFields} formData={formData} handleChange={handleChange} />
                
                {/* Identity Documents - Read Only Card */}
                <div className="p-5 bg-white rounded-xl shadow-lg border-2 border-dashed border-red-300">
                    <h2 className="text-xl font-bold text-red-700 border-b-2 border-red-500 pb-2 mb-4 flex items-center">
                        <span className="text-2xl mr-2">🔒</span> Identity Documents (Locked)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                        {identityFields.map((field) => (
                             <FormField
                                key={field.name}
                                {...field}
                                value={formData[field.name] || ''}
                                onChange={handleChange}
                                disabled={false}
                            />
                        ))}
                    </div>
                </div>

            </form>

            {/* --- Sticky Footer Action Bar --- */}
            <div className=" p-4 border-t border-gray-200 shadow-2xl flex justify-center space-x-4">
                <button
                    type="button"
                    className="px-8 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-100 transition duration-150"
                    onClick={() => setFormData(initialData)} 
                    disabled={isSaving}
                >
                    Discard Changes
                </button>
                <button
                    type="submit"
                    onClick={handleSubmit}
                    className="px-8 py-3 bg-teal-600 text-white font-bold rounded-lg hover:bg-teal-700 transition duration-150 shadow-lg disabled:opacity-50 flex items-center"
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <>
                            <span className="animate-spin mr-2">🔄</span> Saving to Database...
                        </>
                    ) : (
                        '💾 Save Final Updates'
                    )}
                </button>
            </div>
        </div>
    );
};

export default StaffDetailsUpdateForm;