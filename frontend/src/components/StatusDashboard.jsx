import React, { useState, useEffect } from 'react';
import { statusAPI } from '../services/api';

const StatusDashboard = () => {
  const [statusChecks, setStatusChecks] = useState([]);
  const [newStatusName, setNewStatusName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatusChecks = async () => {
    try {
      setLoading(true);
      const response = await statusAPI.getStatus();
      setStatusChecks(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch status checks');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createStatusCheck = async () => {
    if (!newStatusName.trim()) return;

    try {
      await statusAPI.createStatus(newStatusName);
      setNewStatusName('');
      await fetchStatusChecks();
    } catch (err) {
      setError('Failed to create status check');
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStatusChecks();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Status Dashboard</h2>
      
      <div className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={newStatusName}
            onChange={(e) => setNewStatusName(e.target.value)}
            placeholder="Enter client name"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={createStatusCheck}
            disabled={!newStatusName.trim()}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
          >
            Add Status
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-4">Loading...</div>
      ) : (
        <div className="space-y-3">
          {statusChecks.map((status) => (
            <div key={status.id} className="p-4 bg-white rounded-lg shadow">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{status.client_name}</h3>
                  <p className="text-sm text-gray-600">
                    {new Date(status.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StatusDashboard;
