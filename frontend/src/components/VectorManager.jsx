import React, { useState } from 'react';
import { vectorAPI } from '../services/api';

const VectorManager = () => {
  const [collectionName, setCollectionName] = useState('');
  const [vectorDimension, setVectorDimension] = useState(1536);
  const [distanceMetric, setDistanceMetric] = useState('Cosine');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const createCollection = async () => {
    if (!collectionName.trim()) return;

    try {
      setLoading(true);
      const response = await vectorAPI.createCollection(
        collectionName,
        vectorDimension,
        distanceMetric
      );
      setMessage(`Collection ${response.data.collection_name} created successfully`);
      setCollectionName('');
    } catch (err) {
      setMessage('Error creating collection: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Vector Database Manager</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Collection Name</label>
          <input
            type="text"
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            placeholder="my-collection"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Vector Dimension</label>
          <input
            type="number"
            value={vectorDimension}
            onChange={(e) => setVectorDimension(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Distance Metric</label>
          <select
            value={distanceMetric}
            onChange={(e) => setDistanceMetric(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Cosine">Cosine</option>
            <option value="Dot">Dot</option>
            <option value="Euclidean">Euclidean</option>
          </select>
        </div>

        <button
          onClick={createCollection}
          disabled={!collectionName.trim() || loading}
          className="w-full px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Collection'}
        </button>

        {message && (
          <div className={`p-3 rounded-md ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default VectorManager;
