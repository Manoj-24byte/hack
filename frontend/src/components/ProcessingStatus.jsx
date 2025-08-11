import React from 'react';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const ProcessingStatus = ({ progress }) => {
  const getStatusIcon = () => {
    if (progress === 100) {
      return <CheckCircle className="h-6 w-6 text-green-500" />;
    }
    return <Loader2 className="h-6 w-6 text-blue-500 animate-spin" />;
  };

  const getStatusText = () => {
    if (progress === 100) {
      return 'Processing complete!';
    }
    return `Processing... ${Math.round(progress)}%`;
  };

  const getStageText = () => {
    if (progress < 25) {
      return 'Uploading video...';
    } else if (progress < 50) {
      return 'Analyzing video content...';
    } else if (progress < 75) {
      return 'Detecting events and objects...';
    } else if (progress < 100) {
      return 'Generating summary and insights...';
    } else {
      return 'Ready for conversation!';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Processing Status</h3>
        {getStatusIcon()}
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>{getStatusText()}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="text-sm text-gray-600">
          <p>{getStageText()}</p>
        </div>

        {progress < 100 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>This may take a few minutes for longer videos</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProcessingStatus;
