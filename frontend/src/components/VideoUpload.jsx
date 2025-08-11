import React, { useRef, useState } from 'react';
import { Upload, FileVideo, AlertCircle } from 'lucide-react';

const VideoUpload = ({ onUpload, currentVideo, status }) => {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFile(files[0]);
    }
  };

  const handleFile = (file) => {
    if (!file.type.startsWith('video/')) {
      alert('Please select a valid video file');
      return;
    }
    
    if (file.size > 500 * 1024 * 1024) { // 500MB limit
      alert('File size must be less than 500MB');
      return;
    }
    
    onUpload(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFile(file);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'uploading':
        return <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>;
      case 'processing':
        return <div className="animate-pulse text-blue-600">Processing video...</div>;
      case 'error':
        return <AlertCircle className="h-8 w-8 text-red-500" />;
      default:
        return <Upload className="h-8 w-8 text-gray-400" />;
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case 'uploading':
        return 'Uploading video...';
      case 'processing':
        return 'Analyzing video content...';
      case 'error':
        return 'Upload failed. Please try again.';
      case 'ready':
        return `Ready: ${currentVideo?.name || 'Video processed'}`;
      default:
        return 'Drop video here or click to browse';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold mb-4">Video Upload</h3>
      
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="flex flex-col items-center space-y-4">
          {getStatusIcon()}
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              {getStatusMessage()}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Supports MP4, AVI, MOV, MKV up to 500MB
            </p>
          </div>
          
          {currentVideo && status === 'ready' && (
            <div className="text-sm text-gray-600">
              <p>Duration: {currentVideo.duration || 'Unknown'}</p>
              <p>Resolution: {currentVideo.resolution || 'Unknown'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoUpload;
