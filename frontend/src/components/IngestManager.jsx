import React, { useState } from 'react';
import { ingestAPI } from '../services/api';

const IngestManager = () => {
  const [videoId, setVideoId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [jobId, setJobId] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const startIngest = async () => {
    if (!videoId.trim()) return;

    try {
      setLoading(true);
      setError(null);
      const response = await ingestAPI.startIngest(videoId, videoUrl);
      setJobId(response.data.job_id);
      setStatus(response.data);
    } catch (err) {
      setError('Failed to start ingest');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    if (!jobId) return;

    try {
      setLoading(true);
      const response = await ingestAPI.getIngestStatus(jobId);
      setStatus(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to get status');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'queued': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Video Ingest Manager</h2>
      
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-1">Video ID</label>
          <input
            type="text"
            value={videoId}
            onChange={(e) => setVideoId(e.target.value)}
            placeholder="Enter video ID"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Video URL (optional)</label>
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://example.com/video.mp4"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          onClick={startIngest}
          disabled={!videoId.trim() || loading}
          className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Starting...' : 'Start Ingest'}
        </button>
      </div>

      {jobId && (
        <div className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={jobId}
              readOnly
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
            />
            <button
              onClick={checkStatus}
              disabled={loading}
              className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50"
            >
              Check Status
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {status && (
        <div className="p-4 bg-white rounded-lg shadow">
          <h3 className="font-semibold mb-2">Ingest Status</h3>
          <div className="space-y-2">
            <div>
              <span className="font-medium">Job ID:</span> {status.job_id}
            </div>
            <div>
              <span className="font-medium">Status:</span>
              <span className={`ml-2 px-2 py-1 rounded-full text-sm ${getStatusColor(status.status)}`}>
                {status.status}
              </span>
            </div>
            <div>
              <span className="font-medium">Progress:</span> {Math.round(status.progress * 100)}%
            </div>
            {status.message && (
              <div>
                <span className="font-medium">Message:</span> {status.message}
              </div>
            )}
          </div>
          <div className="mt-3">
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-blue-600 h-2.5 rounded-full" 
                style={{ width: `${status.progress * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IngestManager;
