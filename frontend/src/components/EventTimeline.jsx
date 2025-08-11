import React, { useState } from 'react';
import { Clock, Play, Eye, AlertTriangle, Users, Car } from 'lucide-react';

const EventTimeline = ({ events }) => {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filterType, setFilterType] = useState('all');

  const getEventIcon = (type) => {
    switch (type.toLowerCase()) {
      case 'person':
        return <Users size={16} />;
      case 'vehicle':
        return <Car size={16} />;
      case 'motion':
        return <Eye size={16} />;
      case 'alert':
        return <AlertTriangle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  const getEventColor = (type) => {
    switch (type.toLowerCase()) {
      case 'person':
        return 'bg-blue-100 text-blue-800';
      case 'vehicle':
        return 'bg-green-100 text-green-800';
      case 'motion':
        return 'bg-yellow-100 text-yellow-800';
      case 'alert':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredEvents = filterType === 'all' 
    ? events 
    : events.filter(event => event.type.toLowerCase() === filterType);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Event Timeline</h3>
        
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-1 border border-gray-300 rounded-md text-sm"
        >
          <option value="all">All Events</option>
          <option value="person">People</option>
          <option value="vehicle">Vehicles</option>
          <option value="motion">Motion</option>
          <option value="alert">Alerts</option>
        </select>
      </div>

      <div className="space-y-3">
        {filteredEvents.map((event, index) => (
          <div
            key={index}
            className={`p-4 rounded-lg border cursor-pointer transition-all ${
              selectedEvent === event 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedEvent(event)}
          >
            <div className="flex items-start space-x-3">
              <div className={`p-2 rounded-full ${getEventColor(event.type)}`}>
                {getEventIcon(event.type)}
              </div>
              
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-gray-900">{event.type}</h4>
                    <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                  </div>
                  
                  <div className="text-right">
                    <span className="text-sm font-medium text-gray-900">
                      {formatTime(event.timestamp)}
                    </span>
                    {event.confidence && (
                      <span className="text-xs text-gray-500 ml-2">
                        {Math.round(event.confidence * 100)}% confidence
                      </span>
                    )}
                  </div>
                </div>

                {event.metadata && (
                  <div className="mt-2 text-sm">
                    {event.metadata.objects && (
                      <p className="text-gray-600">
                        Objects: {event.metadata.objects.join(', ')}
                      </p>
                    )}
                    {event.metadata.actions && (
                      <p className="text-gray-600">
                        Actions: {event.metadata.actions.join(', ')}
                      </p>
                    )}
                  </div>
                )}

                {selectedEvent === event && (
                  <div className="mt-3 p-3 bg-gray-50 rounded">
                    <h5 className="font-medium mb-2">Event Details</h5>
                    <div className="text-sm space-y-1">
                      <p><strong>Type:</strong> {event.type}</p>
                      <p><strong>Time:</strong> {formatTime(event.timestamp)}</p>
                      <p><strong>Description:</strong> {event.description}</p>
                      {event.metadata && (
                        <>
                          {event.metadata.bounding_box && (
                            <p><strong>Location:</strong> {JSON.stringify(event.metadata.bounding_box)}</p>
                          )}
                          {event.metadata.confidence && (
                            <p><strong>Confidence:</strong> {Math.round(event.metadata.confidence * 100)}%</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredEvents.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Clock size={48} className="mx-auto mb-4 opacity-50" />
          <p>No events found</p>
          {filterType !== 'all' && (
            <p className="text-sm mt-1">Try changing the filter</p>
          )}
        </div>
      )}
    </div>
  );
};

export default EventTimeline;
