import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize } from 'lucide-react';

const VideoPlayer = ({ video, events }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateDuration);

    return () => {
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateDuration);
    };
  }, []);

  const togglePlayPause = () => {
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const skipTime = (seconds) => {
    if (videoRef.current) {
      videoRef.current.currentTime += seconds;
    }
  };

  const handleSeek = (e) => {
    const time = (e.target.value / 100) * duration;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e) => {
    const newVolume = e.target.value;
    setVolume(newVolume);
    videoRef.current.volume = newVolume;
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (isMuted) {
      videoRef.current.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      videoRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const seekToEvent = (event) => {
    if (videoRef.current && event.timestamp) {
      videoRef.current.currentTime = event.timestamp;
      setSelectedEvent(event);
    }
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getTimelinePosition = (event) => {
    if (!duration || !event.timestamp) return 0;
    return (event.timestamp / duration) * 100;
  };

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="relative">
        <video
          ref={videoRef}
          src={video.url}
          className="w-full h-auto"
          onClick={togglePlayPause}
        />
        
        {/* Event Markers on Video */}
        <div className="absolute top-4 left-4 space-y-2">
          {events.map((event, index) => (
            <div
              key={index}
              className="bg-black bg-opacity-75 text-white px-2 py-1 rounded text-sm"
              style={{
                position: 'absolute',
                top: `${index * 30}px`,
                left: '0',
              }}
            >
              {event.type}: {event.description}
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="bg-gray-900 text-white p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => skipTime(-10)}
              className="p-2 hover:bg-gray-700 rounded"
            >
              <SkipBack size={20} />
            </button>
            
            <button
              onClick={togglePlayPause}
              className="p-2 hover:bg-gray-700 rounded"
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
            
            <button
              onClick={() => skipTime(10)}
              className="p-2 hover:bg-gray-700 rounded"
            >
              <SkipForward size={20} />
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={toggleMute}
              className="p-2 hover:bg-gray-700 rounded"
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-20"
            />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-2">
          <input
            type="range"
            min="0"
            max="100"
            value={duration ? (currentTime / duration) * 100 : 0}
            onChange={handleSeek}
            className="w-full"
          />
          
          {/* Event markers on progress bar */}
          <div className="relative h-2 bg-gray-600 rounded">
            {events.map((event, index) => (
              <div
                key={index}
                className="absolute top-0 bottom-0 w-1 bg-yellow-400 cursor-pointer"
                style={{ left: `${getTimelinePosition(event)}%` }}
                onClick={() => seekToEvent(event)}
                title={`${event.type} at ${formatTime(event.timestamp)}`}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-between text-sm">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Event List */}
      {events.length > 0 && (
        <div className="p-4 border-t">
          <h4 className="font-semibold mb-2">Detected Events</h4>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {events.map((event, index) => (
              <div
                key={index}
                className={`p-2 rounded cursor-pointer transition-colors ${
                  selectedEvent === event ? 'bg-blue-100' : 'bg-gray-100 hover:bg-gray-200'
                }`}
                onClick={() => seekToEvent(event)}
              >
                <div className="flex justify-between items-start">
                  <span className="font-medium">{event.type}</span>
                  <span className="text-sm text-gray-600">{formatTime(event.timestamp)}</span>
                </div>
                <p className="text-sm text-gray-700 mt-1">{event.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;
