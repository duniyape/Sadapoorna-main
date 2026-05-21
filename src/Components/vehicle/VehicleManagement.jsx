
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Truck, Car, Plus, X, Pencil, Trash2, Search, ListFilter, ClipboardList, Gauge, Fuel, Check, TrendingUp, DollarSign, BarChart, Calendar
} from 'lucide-react';

// --- External Database Import (Switched from onValue to get) ---
import { getDatabase, ref, set, push, remove, get } from 'firebase/database';
const DB_ROOT_PATH = 'fleet_management/user_data'; 
const database = getDatabase(); 

// --- Helper Components (Input, Select, Modal, ConfirmationModal, etc.) ---
const VehicleIcon = ({ type }) => {
  switch (type.toLowerCase()) {
    case 'truck':
      return <Truck className="w-5 h-5 text-indigo-500" />;
    case 'car':
      return <Car className="w-5 h-5 text-green-500" />;
    case 'van':
      return <ClipboardList className="w-5 h-5 text-yellow-500" />;
    default:
      return <Truck className="w-5 h-5 text-gray-500" />;
  }
};

const Input = ({ label, name, value, onChange, type = 'text', required = false, min,step}) => (
  <div>
    <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
      {label}
    </label>
    <input
      type={type}
      step={step}
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      required={required}
      min={min}
      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
    />
  </div>
);

const Select = ({ label, name, value, onChange, children, required = false, defaultOption }) => (
  <div>
    <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
      {label}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      required={required}
      className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
    >
      {defaultOption && <option value="">{defaultOption}</option>}
      {children}
    </select>
  </div>
);

const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 bg-[rgba(0,0,0,0.4)] bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg transform transition-all scale-100">
      <div className="flex justify-between items-center mb-6 border-b pb-3">
        <h3 className="text-2xl font-bold text-gray-800">{title}</h3>
        <button
          onClick={onClose}
          className="p-1 rounded-full text-gray-500 hover:bg-gray-100 transition duration-150"
        >
          <X className="w-6 h-6" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const ConfirmationModal = ({ message, onConfirm, onCancel }) => (
  <Modal title="Confirm Action" onClose={onCancel}>
    <p className="text-gray-700 mb-6">{message}</p>
    <div className="flex justify-end space-x-3">
      <button
        onClick={onCancel}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition duration-150"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 shadow-lg shadow-red-500/50 transition duration-150"
      >
        Delete
      </button>
    </div>
  </Modal>
);

const TableHead = ({ children }) => (
  <th
    scope="col"
    className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider"
  >
    {children}
  </th>
);

const TableCell = ({ children, className = '' }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-500 ${className}`}>
    {children}
  </td>
);

// --- FORMS (VehicleForm, OdometerLogForm, FuelLogForm) ---

const VehicleForm = ({ vehicle, onSave, onClose }) => {
  const [formData, setFormData] = useState(
    vehicle || { name: '', regNo: '', type: 'Car', driver: '' }
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const isEditing = !!vehicle;

  return (
    <Modal title={isEditing ? 'Edit Vehicle' : 'Add New Vehicle'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Vehicle Name" name="name" value={formData.name} onChange={handleChange} required />
        <Input label="Registration No." name="regNo" value={formData.regNo} onChange={handleChange} required />
        <Select label="Vehicle Type" name="type" value={formData.type} onChange={handleChange} required>
          <option value="Car">Car</option>
          <option value="Truck">Truck</option>
          <option value="Van">Van</option>
          <option value="Other">Other</option>
        </Select>
        <Input label="Assigned Driver ID" name="driver" value={formData.driver} onChange={handleChange} required />

        <div className="pt-4 flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition duration-150"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-500/50 transition duration-150"
          >
            {isEditing ? 'Save Changes' : 'Add Vehicle'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const OdometerLogForm = ({ vehicles, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    vehicleId: vehicles.length > 0 ? vehicles[0].id : '',
    date: new Date().toISOString().substring(0, 10),
    createdAt: new Date().toISOString(),
    reading: '',
    notes: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal title="Log New Odometer Reading" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select label="Select Vehicle" name="vehicleId" value={formData.vehicleId} onChange={handleChange} required>
          {vehicles.map(v => (
            <option key={v.id} value={v.id}>{v.name} ({v.regNo})</option>
          ))}
        </Select>
        <Input label="Date" name="date" type="date" value={formData.date} onChange={handleChange} required />
        <Input label="Odometer Reading (km)" name="reading" type="number" min="0" value={formData.reading} onChange={handleChange} required />
        <Input label="Notes" name="notes" value={formData.notes} onChange={handleChange} />

        <div className="pt-4 flex justify-end space-x-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">Cancel</button>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 shadow-lg shadow-green-500/50 transition">Save Log</button>
        </div>
      </form>
    </Modal>
  );
};

const FuelLogForm = ({ vehicles, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    vehicleId: vehicles.length > 0 ? vehicles[0].id : '',
    date: new Date().toISOString().substring(0, 10),
    quantity: '',
    cost: '',
    odometer: '',
    notes: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Simple validation for numerical inputs
    const numericFields = ['quantity', 'cost', 'odometer'];
    if (numericFields.includes(name)) {
      if (value === '' || (!isNaN(value) && parseFloat(value) >= 0)) {
        setFormData((prev) => ({ ...prev, [name]: value }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Modal title="Log New Fuel Refill" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto">
        <Select label="Select Vehicle" name="vehicleId" value={formData.vehicleId} onChange={handleChange} required>
          {vehicles.map(v => (
            <option key={v.id} value={v.id}>{v.name} ({v.regNo})</option>
          ))}
        </Select>
        <Input label="Date" name="date" type="date" value={formData.date} onChange={handleChange} required />
        <Input label="Quantity (Liters)" name="quantity" type="number" min="0" step="0.01"  value={formData.quantity} onChange={handleChange} required />
        <Input label="Total Cost (Currency)" name="cost" type="number" min="0" value={formData.cost} onChange={handleChange} required />
        <Input label="Odometer at Refill (km)" name="odometer" type="number" min="0" value={formData.odometer} onChange={handleChange} required />
        <Input label="Notes (Location, Grade, etc.)" name="notes" value={formData.notes} onChange={handleChange} />

        <div className="pt-4 flex justify-end space-x-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">Cancel</button>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-lg shadow-blue-500/50 transition">Save Refill</button>
        </div>
      </form>
    </Modal>
  );
};


// --- FILTER BAR COMPONENT ---

const LogFilterBar = ({ vehicles, filters, setFilters, onLogClick, logButtonText, showDateRange = true }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log(name, value);
    setFilters({[name]: value });
  };

  const getLogButton = () => {
    if (onLogClick && logButtonText) {
      return (
        <button
          onClick={onLogClick}
          className="flex items-center px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition w-full sm:w-auto justify-center"
        >
          <Plus className="w-5 h-5 mr-2" />
          {logButtonText}
        </button>
      );
    }
    return null;
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* Vehicle Filter */}
      <div className="lg:col-span-1">
        <Select
          label="Filter by Vehicle"
          name="vehicleId"
          value={filters.vehicleId}
          onChange={handleChange}
          defaultOption="All Vehicles"
        >
          {vehicles.map(v => (
            <option key={v.id} value={v.id}>{v.name} ({v.regNo})</option>
          ))}
        </Select>
      </div>

      {/* Date Filters */}
      {showDateRange && (
        <>
          <div className="lg:col-span-1">
            <Input
              label="From Date"
              name="fromDate"
              type="date"
              value={filters.fromDate}
              onChange={handleChange}
            />
          </div>
          <div className="lg:col-span-1">
            <Input
              label="To Date"
              name="toDate"
              type="date"
              value={filters.toDate}
              onChange={handleChange}
            />
          </div>
        </>
      )}

      {/* Log Button */}
      <div className={`sm:col-span-2 lg:col-span-2 flex items-end justify-end`}>
        {getLogButton()}
      </div>
    </div>
  );
};


// --- MODULE VIEWS ---

const VehicleListModule = ({ filteredVehicles, handleOpenEditModal, handleOpenDeleteModal }) => (
    // ... (UI implementation for Vehicle list - kept the same)
    <>
        {/* Vehicle List (Desktop/Tablet View - Table) */}
        <div className="hidden md:block bg-white rounded-xl shadow-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <TableHead>Name</TableHead>
                        <TableHead>Reg. No.</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Driver ID</TableHead>
                        <TableHead>Actions</TableHead>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {filteredVehicles.length > 0 ? (
                        filteredVehicles.map((vehicle) => (
                            <tr key={vehicle.id} className="hover:bg-gray-50 transition duration-150">
                                <TableCell>
                                    <div className="flex items-center">
                                        <VehicleIcon type={vehicle.type} />
                                        <span className="ml-3 font-medium text-gray-900">{vehicle.name}</span>
                                    </div>
                                </TableCell>
                                <TableCell>{vehicle.regNo}</TableCell>
                                <TableCell>
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                        vehicle.type === 'Truck' ? 'bg-indigo-100 text-indigo-800' :
                                        vehicle.type === 'Car' ? 'bg-green-100 text-green-800' :
                                        vehicle.type === 'Van' ? 'bg-yellow-100 text-yellow-800' :
                                        'bg-gray-100 text-gray-800'
                                    }`}>
                                        {vehicle.type}
                                    </span>
                                </TableCell>
                                <TableCell>{vehicle.driver}</TableCell>
                                <TableCell>
                                    <div className="flex space-x-2">
                                        <button
                                            onClick={() => handleOpenEditModal(vehicle)}
                                            className="text-indigo-600 hover:text-indigo-900 p-2 rounded-full hover:bg-indigo-50 transition"
                                            title="Edit Vehicle"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleOpenDeleteModal(vehicle.id, vehicle.name)}
                                            className="text-red-600 hover:text-red-900 p-2 rounded-full hover:bg-red-50 transition"
                                            title="Delete Vehicle"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </TableCell>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="5" className="px-6 py-4 text-center text-gray-500">
                                No vehicles found. Add one to get started!
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>

        {/* Vehicle List (Mobile View - Cards) */}
        <div className="md:hidden space-y-4">
            {filteredVehicles.length > 0 ? (
                filteredVehicles.map((vehicle) => (
                    <div key={vehicle.id} className="bg-white p-4 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-200">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center">
                                <VehicleIcon type={vehicle.type} />
                                <h4 className="ml-3 text-lg font-bold text-gray-900">{vehicle.name}</h4>
                            </div>
                            <span className={`px-3 py-1 text-xs leading-5 font-semibold rounded-full ${
                                vehicle.type === 'Truck' ? 'bg-indigo-100 text-indigo-800' :
                                vehicle.type === 'Car' ? 'bg-green-100 text-green-800' :
                                vehicle.type === 'Van' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                            }`}>
                                {vehicle.type}
                            </span>
                        </div>
                        <div className="text-sm space-y-1">
                            <p className="text-gray-600">
                                <span className="font-medium text-gray-700">Reg. No:</span> {vehicle.regNo}
                            </p>
                            <p className="text-gray-600">
                                <span className="font-medium text-gray-700">Driver:</span> {vehicle.driver}
                            </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end space-x-2">
                            <button
                                onClick={() => handleOpenEditModal(vehicle)}
                                className="text-indigo-600 hover:text-indigo-800 p-2 rounded-lg border border-indigo-200 hover:bg-indigo-50 transition text-sm"
                                title="Edit Vehicle"
                            >
                                <Pencil className="w-4 h-4 inline mr-1" /> Edit
                            </button>
                            <button
                                onClick={() => handleOpenDeleteModal(vehicle.id, vehicle.name)}
                                className="text-red-600 hover:text-red-800 p-2 rounded-lg border border-red-200 hover:bg-red-50 transition text-sm"
                                title="Delete Vehicle"
                            >
                                <Trash2 className="w-4 h-4 inline mr-1" /> Delete
                            </button>
                        </div>
                    </div>
                ))
            ) : (
                <div className="p-6 bg-white rounded-xl shadow-lg text-center text-gray-500">
                    No vehicles found matching your criteria.
                </div>
            )}
        </div>
    </>
);

const OdometerLogModule = ({ logs, vehicles, filters, setFilters, onOpenLogModal, logButtonText }) => {
  const getVehicleName = useCallback((vehicleId) => {
    return vehicles.find(v => v.id === vehicleId)?.name || 'N/A';
  }, [vehicles]);

  const filteredLogs = useMemo(() => {
    return logs
      .filter(log => {
        if (filters.vehicleId && log.vehicleId !== filters.vehicleId) {
          return false;
        }
        if (filters.fromDate && log.date < filters.fromDate) {
          return false;
        }
        if (filters.toDate && log.date > filters.toDate) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [logs, filters.vehicleId, filters.fromDate, filters.toDate]);

  return (
    <div className="space-y-4">
      <LogFilterBar 
        vehicles={vehicles} 
        filters={filters} 
        setFilters={setFilters} 
        onLogClick={onOpenLogModal}
        logButtonText={logButtonText}
      />
      <div className="bg-white rounded-xl shadow-lg overflow-hidden p-4">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <TableHead>Vehicle</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Reading (km)</TableHead>
                <TableHead>Notes</TableHead>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition duration-150">
                    <TableCell className="font-medium text-gray-900">{getVehicleName(log.vehicleId)}</TableCell>
                    <TableCell>{new Date(log.date).toLocaleDateString('en-GB')}</TableCell>
                    <TableCell className="font-semibold text-indigo-700">{log.reading.toLocaleString()} km</TableCell>
                    <TableCell>{log.notes || '-'}</TableCell>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-4 text-center text-gray-500">
                    No odometer logs recorded matching the filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const FuelLogModule = ({ logs, vehicles, filters, setFilters, onOpenLogModal, logButtonText }) => {
  const getVehicleName = useCallback((vehicleId) => {
    return vehicles.find(v => v.id === vehicleId)?.name || 'N/A';
  }, [vehicles]);

  const filteredLogs = useMemo(() => {
    return logs
      .filter(log => {
        if (filters.vehicleId && log.vehicleId !== filters.vehicleId) {
          return false;
        }
        if (filters.fromDate && log.date < filters.fromDate) {
          return false;
        }
        if (filters.toDate && log.date > filters.toDate) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [logs, filters.vehicleId, filters.fromDate, filters.toDate]);

  return (
    <div className="space-y-4">
      <LogFilterBar 
        vehicles={vehicles} 
        filters={filters} 
        setFilters={setFilters} 
        onLogClick={onOpenLogModal}
        logButtonText={logButtonText}
      />
      <div className="bg-white rounded-xl shadow-lg overflow-hidden p-4">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <TableHead>Vehicle</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Odometer (km)</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Notes</TableHead>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition duration-150">
                    <TableCell className="font-medium text-gray-900">{getVehicleName(log.vehicleId)}</TableCell>
                    <TableCell>{new Date(log.date).toLocaleDateString('en-GB')}</TableCell>
                    <TableCell>{log.odometer.toLocaleString()} km</TableCell>
                    <TableCell className="text-yellow-700">{log.quantity.toFixed(1)} L</TableCell>
                    <TableCell className="font-semibold text-green-700">₹{log.cost.toLocaleString()}</TableCell>
                    <TableCell>{log.notes || '-'}</TableCell>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    No fuel refill logs recorded matching the filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, unit, color }) => (
  <div className={`bg-white p-6 rounded-xl shadow-lg border-l-4 ${color} transform hover:scale-[1.02] transition duration-300`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 uppercase">{title}</p>
        <p className="mt-1 text-3xl font-extrabold text-gray-900">
          {value.toLocaleString()}
          <span className="text-xl font-normal text-gray-600 ml-1">{unit}</span>
        </p>
      </div>
      <div className={`p-3 rounded-full ${color.replace('border-l-4 border-', 'bg-').replace('-500', '-100')} ${color.replace('border-l-4 border-', 'text-').replace('-500', '-600')}`}>
        {icon}
      </div>
    </div>
  </div>
);

const AnalyticsModule = ({ vehicles, odometerLogs, fuelLogs, filters, setFilters }) => {

  const filteredOdoLogs = useMemo(() => {
    return odometerLogs.filter(log => {
      if (filters.vehicleId && log.vehicleId !== filters.vehicleId) return false;
      if (filters.fromDate && log.date < filters.fromDate) return false;
      if (filters.toDate && log.date > filters.toDate) return false;
      return true;
    });
  }, [odometerLogs, filters.vehicleId, filters.fromDate, filters.toDate]);

  const filteredFuelLogs = useMemo(() => {
    return fuelLogs.filter(log => {
      if (filters.vehicleId && log.vehicleId !== filters.vehicleId) return false;
      if (filters.fromDate && log.date < filters.fromDate) return false;
      if (filters.toDate && log.date > filters.toDate) return false;
      return true;
    });
  }, [fuelLogs, filters.vehicleId, filters.fromDate, filters.toDate]);


  const analytics = useMemo(() => {
    const activeVehicleIds = filters.vehicleId ? [filters.vehicleId] : vehicles.map(v => v.id);
    const totalFuelCost = filteredFuelLogs.reduce((sum, log) => sum + log.cost, 0);
    const totalFuelQuantity = filteredFuelLogs.reduce((sum, log) => sum + log.quantity, 0);

    let totalDistance = 0;
    let mostDrivenVehicle = { name: 'N/A', distance: 0 };

    const vehicleOdoMap = filteredOdoLogs.reduce((acc, log) => {
      if (!acc[log.vehicleId]) {
        acc[log.vehicleId] = [];
      }
      acc[log.vehicleId].push(log.reading);
      return acc;
    }, {});

    for (const vehicleId of activeVehicleIds) {
      const readings = vehicleOdoMap[vehicleId] || [];
      if (readings.length > 1) {
        const minOdo = Math.min(...readings);
        const maxOdo = Math.max(...readings);
        const distance = maxOdo - minOdo;
        totalDistance += distance;

        if (distance > mostDrivenVehicle.distance) {
          const vehicle = vehicles.find(v => v.id === vehicleId);
          mostDrivenVehicle = {
            name: vehicle ? `${vehicle.name} (${vehicle.regNo})` : 'Unknown Vehicle',
            distance: distance
          };
        }
      }
    }

    let averageMileage = 0;
    if (totalDistance > 0 && totalFuelQuantity > 0) {
      averageMileage = (totalDistance / totalFuelQuantity);
    }

    return {
      totalVehicles: filters.vehicleId ? 1 : vehicles.length,
      totalDistance,
      totalFuelCost,
      totalFuelQuantity,
      averageMileage,
      mostDrivenVehicle,
      filteredOdoCount: filteredOdoLogs.length,
      filteredFuelCount: filteredFuelLogs.length,
    };
  }, [vehicles, filteredOdoLogs, filteredFuelLogs, filters.vehicleId]);

  const mileage = analytics.averageMileage > 0 ? analytics.averageMileage.toFixed(2) : 'N/A';
  const vehicleName = filters.vehicleId
    ? vehicles.find(v => v.id === filters.vehicleId)?.name || 'Filtered Vehicle'
    : 'Entire Fleet';

  return (
    <div className="space-y-8 p-4">
      <LogFilterBar vehicles={vehicles} filters={filters} setFilters={setFilters} onLogClick={null} logButtonText={null} showDateRange={true} />

      <h2 className="text-3xl font-bold text-gray-800 border-b pb-2">
        Analytics for: <span className="text-indigo-600">{vehicleName}</span>
      </h2>     

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Active Units"
          value={analytics.totalVehicles}
          icon={<Car className="w-7 h-7" />}
          unit="units"
          color="border-indigo-500"
        />
        <StatCard
          title="Distance Logged"
          value={analytics.totalDistance}
          icon={<TrendingUp className="w-7 h-7" />}
          unit="km"
          color="border-green-500"
        />
        <StatCard
          title="Total Fuel Cost"
          value={Math.round(analytics.totalFuelCost)}
          icon={<DollarSign className="w-7 h-7" />}
          unit="INR"
          color="border-red-500"
        />
        <StatCard
          title="Avg. Mileage"
          value={mileage}
          icon={<Gauge className="w-7 h-7" />}
          unit="km/L"
          color="border-yellow-500"
        />
      </div>

      {/* Detailed Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
            <BarChart className="w-5 h-5 mr-2 text-blue-600" />
            Key Performance Indicators (Filtered)
          </h3>
          <ul className="space-y-3 text-gray-700">
            <li className="flex justify-between border-b pb-2">
              <span className="font-medium">Filtered Fuel Refills:</span>
              <span className="text-lg font-bold text-blue-600">{analytics.filteredFuelCount}</span>
            </li>
            <li className="flex justify-between border-b pb-2">
              <span className="font-medium">Total Fuel Consumed:</span>
              <span className="text-lg font-bold text-yellow-600">{analytics.totalFuelQuantity.toFixed(1).toLocaleString()} L</span>
            </li>
            <li className="flex justify-between border-b pb-2">
              <span className="font-medium">Highest Traveled Vehicle (in period):</span>
              <span className="text-lg font-bold text-gray-800">{filters.vehicleId ? vehicleName : analytics.mostDrivenVehicle.name}</span>
            </li>
            <li className="flex justify-between pt-2">
              <span className="font-medium">Filtered Odometer Logs:</span>
              <span className="text-lg font-bold text-purple-600">{analytics.filteredOdoCount}</span>
            </li>
          </ul>
        </div>

        <div className="bg-gray-100 p-6 rounded-xl shadow-inner border border-gray-200 flex items-center justify-center">
          <p className="text-gray-500 text-center">
            [Chart Area]
            <br />
            Data displayed above is based on the applied filters.
          </p>
        </div>
      </div>
    </div>
  );
};


// --- MAIN APPLICATION ---

const App = ({user,name,role}) => {
  const Access=role==="admin"? true : false
  const [vehicles, setVehicles] = useState([]);
  const [odometerLogs, setOdometerLogs] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [currentView, setCurrentView] = useState('odometer'); // 'vehicles', 'odometer', 'fuel', 'analytics'
  const [dataLoaded, setDataLoaded] = useState(false); 

  const [appState, setAppState] = useState({
    vehicleId: '',
    fromDate: '',
    toDate: '',
    isLogModalOpen: false,
    logType: null,
    isVehicleModalOpen: false,
    editingVehicle: null,
    confirmDelete: null,
    searchTerm: '',
    filterType: 'All',
  });

  const setFilters = (updates) => {
    console.log('Updating filters with:',updates );
    setAppState(prev => ({ ...prev, ...updates }))
};

  // Function to determine the RTDB reference path
  const getRTDBRef = useCallback((collectionName) => {
    const path = `${DB_ROOT_PATH}/${collectionName}`;
    return ref(database, path);
  }, []); 

  // --- ONE-TIME DATA FETCH FUNCTION (Uses 'get') ---
  const fetchData = useCallback(async () => {
    setDataLoaded(false);
    const collections = {
      vehicles: setVehicles,
      odometerLogs: setOdometerLogs,
      fuelLogs: setFuelLogs,
    };

    const fetchPromises = Object.entries(collections).map(async ([collectionName, setState]) => {
      const dataRef = getRTDBRef(collectionName);
      try {
        // *** USING get() FOR ONE-TIME FETCH ***
        const snapshot = await get(dataRef);
        const data = snapshot.val();
        const list = data ? Object.entries(data).map(([id, item]) => ({ id, ...item })) : [];
        setState(list);
      } catch (error) {
        console.error(`RTDB ${collectionName} read failed:`, error);
        setState([]);
      }
    });

    await Promise.all(fetchPromises);
    setDataLoaded(true);
  }, [getRTDBRef]);

  // --- INITIAL DATA LOAD ---
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- RTDB WRITE OPERATIONS (CRUD) ---

  // VEHICLE CRUD
  const handleSaveVehicle = async (vehicleData) => {
    try {
      if (appState.editingVehicle) {
        const vehicleRef = ref(database, `${DB_ROOT_PATH}/vehicles/${appState.editingVehicle.id}`);
        await set(vehicleRef, {
            name: vehicleData.name,
            regNo: vehicleData.regNo,
            type: vehicleData.type,
            driver: vehicleData.driver,
        });
      } else {
        const newVehicleRef = push(getRTDBRef('vehicles'));
        await set(newVehicleRef, {
            ...vehicleData,
        });
      }
      handleCloseVehicleModal();
      await fetchData(); // Refresh data after saving
    } catch (e) {
      console.error("Error saving vehicle:", e);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!appState.confirmDelete) return console.error("Delete target not ready.");
    const { id } = appState.confirmDelete;

    try {
      // 1. Delete Vehicle record
      await remove(ref(database, `${DB_ROOT_PATH}/vehicles/${id}`));
      
      // 2. Delete associated Odometer logs
      const odoLogsToDelete = odometerLogs.filter(log => log.vehicleId === id);
      for (const log of odoLogsToDelete) {
          await remove(ref(database, `${DB_ROOT_PATH}/odometerLogs/${log.id}`));
      }

      // 3. Delete associated Fuel logs
      const fuelLogsToDelete = fuelLogs.filter(log => log.vehicleId === id);
      for (const log of fuelLogsToDelete) {
          await remove(ref(database, `${DB_ROOT_PATH}/fuelLogs/${log.id}`));
      }

      handleCloseDeleteModal();
      await fetchData(); // Refresh data after deleting
    } catch (e) {
      console.error("Error deleting vehicle and logs:", e);
    }
  };
  
  // LOG CRUD (Only Add/Push)
  const handleSaveOdometerLog = async (logData) => {
    try {
        const newLogRef = push(getRTDBRef('odometerLogs'));
        await set(newLogRef, {
            ...logData,
            reading: parseInt(logData.reading),
            createdby:user,
            username:name,
            createdat:new Date().toISOString()
        });
        handleCloseLogModal();
        await fetchData(); // Refresh data after saving log
    } catch (e) {
        console.error("Error saving odometer log:", e);
    }
  };

  const handleSaveFuelLog = async (logData) => {
    try {
        const newLogRef = push(getRTDBRef('fuelLogs'));
        await set(newLogRef, {
            ...logData,
            quantity: parseFloat(logData.quantity),
            cost: parseFloat(logData.cost),
            odometer: parseInt(logData.odometer),
            createdby:user,
            username:name,
            createdat:new Date().toISOString()
        });
        handleCloseLogModal();
        await fetchData(); // Refresh data after saving log
    } catch (e) {
        console.error("Error saving fuel log:", e);
    }
  };


  // --- UI STATE MANAGEMENT ---

  // Dedicated handler for opening log modals with a vehicle check
  const handleOpenLogModal = (type) => {
    if (vehicles.length === 0) {
      console.error(`Cannot open ${type} log modal: Please add at least one vehicle first.`);
      return;
    }
    setFilters({ isLogModalOpen: true, logType: type });
  };

  const handleCloseLogModal = () => {
    setFilters({ isLogModalOpen: false, logType: null });
  };

  const handleOpenAddModal = () => setFilters({ editingVehicle: null, isVehicleModalOpen: true });
  const handleOpenEditModal = (vehicle) => setFilters({ editingVehicle: vehicle, isVehicleModalOpen: true });
  const handleCloseVehicleModal = () => setFilters({ isVehicleModalOpen: false, editingVehicle: null });
  const handleOpenDeleteModal = (id, name) => setFilters({ confirmDelete: { id, name } });
  const handleCloseDeleteModal = () => setFilters({ confirmDelete: null });

  // Filtering for Vehicle List (Separate from Log/Analytics Filters)
  const filteredVehicles = useMemo(() => {
    return vehicles.filter(vehicle => {
      const typeMatch = appState.filterType === 'All' || vehicle.type === appState.filterType;
      const searchLower = appState.searchTerm.toLowerCase();
      const searchMatch =
        vehicle.name.toLowerCase().includes(searchLower) ||
        vehicle.regNo.toLowerCase().includes(searchLower) ||
        vehicle.driver.toLowerCase().includes(searchLower) ||
        vehicle.type.toLowerCase().includes(searchLower);
      return typeMatch && searchMatch;
    });
  }, [vehicles, appState.searchTerm, appState.filterType]);

  const uniqueTypes = ['All', ...new Set(vehicles.map(v => v.type))];

  // --- UI RENDER LOGIC ---

  let ModuleContent;
  let actionBar;

  if (!dataLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <svg className="animate-spin h-8 w-8 text-indigo-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          <p className="text-gray-700 font-medium">Fetching fleet data...</p>
        </div>
      </div>
    );
  }

  switch (currentView) {
    case 'odometer':
      ModuleContent = <OdometerLogModule
        logs={odometerLogs}
        vehicles={vehicles}
        filters={appState}
        setFilters={setFilters}
        onOpenLogModal={() => handleOpenLogModal('odometer')}
        logButtonText="Log Odometer Reading"
      />;
      break;
    case 'fuel':
      ModuleContent = <FuelLogModule
        logs={fuelLogs}
        vehicles={vehicles}
        filters={appState}
        setFilters={setFilters}
        onOpenLogModal={() => handleOpenLogModal('fuel')}
        logButtonText="Log Fuel Refill"
      />;
      break;
    case 'analytics':
      ModuleContent = <AnalyticsModule
        vehicles={vehicles}
        odometerLogs={odometerLogs}
        fuelLogs={fuelLogs}
        filters={appState}
        setFilters={setFilters}
      />;
      break;
    case 'vehicles':
    default:
      ModuleContent = <VehicleListModule
        filteredVehicles={filteredVehicles}
        handleOpenEditModal={handleOpenEditModal}
        handleOpenDeleteModal={handleOpenDeleteModal}
      />;
      actionBar = (
        <div className="bg-white p-4 rounded-xl shadow-lg mb-6 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 sm:space-x-4">
          <div className="flex-1 w-full sm:w-auto relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, registration, or driver..."
              value={appState.searchTerm}
              onChange={(e) => setFilters({ searchTerm: e.target.value })}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
            />
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <ListFilter className="w-5 h-5 text-gray-500" />
            <Select
              label=""
              name="filterType"
              value={appState.filterType}
              onChange={(e) => setFilters({ filterType: e.target.value })}
              className="py-2 border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            >
              {uniqueTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </Select>
          </div>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition duration-300 transform hover:scale-105"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Vehicle
          </button>
        </div>
      );
      break;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 font-sans">
      <div className="max-w-6xl mx-auto">

        <header className="mb-4">
          <h1 className="text-xl lg:text-4xl font-extrabold text-gray-900 flex items-center m-1">
            <Truck className="w-8 h-8 mr-3 text-indigo-600" />
            Fleet Management System
          </h1>
          {/* <p className="text-gray-600 mt-2">
            Centralized platform for managing vehicles and tracking essential maintenance logs, powered by Realtime Database.
          </p> */}
        </header>

        <div className="flex border-b border-gray-200 mb-6 sticky top-0 bg-gray-50 z-10 overflow-auto">
          {Access&&<TabButton name="vehicles" icon={<Car className="w-5 h-5" />} currentView={currentView} setCurrentView={setCurrentView}>Vehicles</TabButton>}
           <TabButton name="odometer" icon={<Gauge className="w-5 h-5" />} currentView={currentView} setCurrentView={setCurrentView}>Odometer Logs</TabButton>
          <TabButton name="fuel" icon={<Fuel className="w-5 h-5" />} currentView={currentView} setCurrentView={setCurrentView}>Fuel Refills</TabButton>
          {Access&&<TabButton name="analytics" icon={<BarChart className="w-5 h-5" />} currentView={currentView} setCurrentView={setCurrentView}>Analytics Report</TabButton>}
        </div>

        {currentView === 'vehicles' && actionBar}

        {ModuleContent}

        {appState.isVehicleModalOpen && (
          <VehicleForm
            vehicle={appState.editingVehicle}
            onSave={handleSaveVehicle}
            onClose={handleCloseVehicleModal}
          />
        )}
        {appState.isLogModalOpen && appState.logType === 'odometer' && (
          <OdometerLogForm
            vehicles={vehicles}
            onSave={handleSaveOdometerLog}
            onClose={handleCloseLogModal}
        
          />
        )}
        {appState.isLogModalOpen && appState.logType === 'fuel' && (
          <FuelLogForm
            vehicles={vehicles}
            onSave={handleSaveFuelLog}
            onClose={handleCloseLogModal}
          />
        )}
        {appState.confirmDelete && (
          <ConfirmationModal
            message={`Are you sure you want to delete vehicle "${appState.confirmDelete.name}"? This action cannot be undone and will also delete related logs.`}
            onConfirm={handleDeleteVehicle}
            onCancel={handleCloseDeleteModal}
          />
        )}
      </div>
    </div>
  );
};

const TabButton = ({ name, icon, currentView, setCurrentView, children }) => {
  const isActive = currentView === name;
  return (
    <button
      onClick={() => setCurrentView(name)}
      className={`
        flex items-center space-x-2 px-6 py-3 text-sm font-semibold transition duration-150 ease-in-out
        ${isActive
          ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white shadow-t'
          : 'text-gray-500 hover:text-indigo-600 hover:bg-gray-100 border-b-2 border-transparent'
        }
        rounded-t-lg
      `}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

export default App;