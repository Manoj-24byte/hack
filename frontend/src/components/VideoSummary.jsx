import React, { useState } from 'react';
import { FileText, Clock, Users, Car, Eye, ChevronDown, ChevronUp } from 'lucide-react';

const VideoSummary = ({ summary }) => {
  const [expandedSections, setExpandedSections] = useState({
    overview: true,
    events: true,
    insights: true
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'overview': return <FileText size={20} />;
      case 'events': return <Eye size={20} />;
      case 'insights': return <Clock size={20} />;
      default: return <FileText size={20} />;
    }
  };

  if (!summary) return null;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold mb-4">Video Summary</h3>

      {/* Overview Section */}
      <div className="mb-4">
        <button
          onClick={() => toggleSection('overview')}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center space-x-2">
            {getIcon('overview')}
            <span className="font-medium">Overview</span>
          </div>
          {expandedSections.overview ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        
        {expandedSections.overview && (
          <div className="mt-3 p-4 bg-gray-50 rounded">
            <p className="text-gray-700">{summary.overview}</p>
            <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Duration:</span> {summary.duration}
              </div>
              <div>
                <span className="font-medium">Quality:</span> {summary.quality}
              </div>
              <div>
                <span className="font-medium">Resolution:</span> {summary.resolution}
              </div>
              <div>
                <span className="font-medium">FPS:</span> {summary.fps}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Events Section */}
      <div className="mb-4">
        <button
          onClick={() => toggleSection('events')}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center space-x-2">
            {getIcon('events')}
            <span className="font-medium">Key Events</span>
          </div>
          {expandedSections.events ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        
        {expandedSections.events && (
          <div className="mt-3 space-y-3">
            {summary.keyEvents?.map((event, index) => (
              <div key={index} className="p-3 bg-gray-50 rounded">
                <div className="flex justify-between items-start">
                  <span className="font-medium">{event.type}</span>
                  <span className="text-sm text-gray-600">{event.timestamp}</span>
                </div>
                <p className="text-sm text-gray-700 mt-1">{event.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Insights Section */}
      <div>
        <button
          onClick={() => toggleSection('insights')}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center space-x-2">
            {getIcon('insights')}
            <span className="font-medium">Insights</span>
          </div>
          {expandedSections.insights ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        
        {expandedSections.insights && (
          <div className="mt-3 space-y-4">
            {summary.insights?.map((insight, index) => (
              <div key={index} className="p-3 bg-blue-50 rounded">
                <h4 className="font-medium text-blue-900">{insight.title}</h4>
                <p className="text-sm text-blue-800 mt-1">{insight.description}</p>
                {insight.confidence && (
                  <div className="mt-2">
                    <div className="flex justify-between text-xs text-blue-700">
                      <span>Confidence</span>
                      <span>{Math.round(insight.confidence * 100)}%</span>
                    </div>
                    <div className="w-full bg-blue-200 rounded-full h-1 mt-1">
                      <div
                        className="bg-blue-600 h-1 rounded-full"
                        style={{ width: `${insight.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Statistics */}
      {summary.statistics && (
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-medium mb-2">Statistics</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <Eye size={16} className="text-gray-500" />
              <span>{summary.statistics.totalEvents} events</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users size={16} className="text-gray-500" />
              <span>{summary.statistics.peopleCount} people</span>
            </div>
            <div className="flex items-center space-x-2">
              <Car size={16} className="text-gray-500" />
              <span>{summary.statistics.vehicleCount} vehicles</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock size={16} className="text-gray-500" />
              <span>{summary.statistics.activeDuration} active</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoSummary;
