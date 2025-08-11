import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Play, Pause, MessageSquare, BarChart3, Clock, Eye, Zap, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import VideoUpload from './VideoUpload';
import VideoPlayer from './VideoPlayer';
import VisualChatInterface from './VisualChatInterface';
import EventTimeline from './EventTimeline';
import ProcessingStatus from './ProcessingStatus';
import VideoSummary from './VideoSummary';
import { videoAPI } from '../services/videoApi';

const VisualUnderstandingApp = () => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [processingStatus, setProcessingStatus] = useState(null);
  const [videoEvents, setVideoEvents] = useState([]);
  const [videoSummary, setVideoSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('upload');
  const [chatSession, setChatSession] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Poll processing status
  useEffect(() => {
    let interval;
    if (currentVideo && isProcessing) {
      interval = setInterval(async () => {
        try {
          const status = await videoAPI.getProcessingStatus(currentVideo.video_id);
          setProcessingStatus(status);
          
          if (status.status === 'completed') {
            setIsProcessing(false);
            await loadVideoData(currentVideo.video_id);
            setActiveTab('summary');
          } else if (status.status === 'failed') {
            setIsProcessing(false);
            setUploadStatus('error');
          }
        } catch (error) {
          console.error('Error polling status:', error);
        }
      }, 2000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentVideo, isProcessing]);

  const handleVideoUpload = async (file) => {
    try {
      setUploadStatus('uploading');
      const uploadResponse = await videoAPI.uploadVideo(file);
      
      setCurrentVideo({
        ...uploadResponse,
        name: file.name,
        file: file
      });
      
      setUploadStatus('ready');
      setActiveTab('processing');
      
      // Auto-start processing
      await handleStartProcessing(uploadResponse.video_id);
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus('error');
    }
  };

  const handleStartProcessing = async (videoId) => {
    try {
      setIsProcessing(true);
      const processResponse = await videoAPI.processVideo(videoId);
      setProcessingStatus(processResponse);
    } catch (error) {
      console.error('Processing error:', error);
      setIsProcessing(false);
      setUploadStatus('error');
    }
  };

  const loadVideoData = async (videoId) => {
    try {
      const [events, summary] = await Promise.all([
        videoAPI.getEvents(videoId),
        videoAPI.getSummary(videoId)
      ]);
      
      setVideoEvents(events.events || []);
      setVideoSummary(summary);
    } catch (error) {
      console.error('Error loading video data:', error);
    }
  };

  const handleChatMessage = async (messages) => {
    if (!currentVideo) return null;
    
    try {
      const response = await videoAPI.chatWithVideo(currentVideo.video_id, messages);
      setChatSession(response.session_id);
      return response;
    } catch (error) {
      console.error('Chat error:', error);
      throw error;
    }
  };

  const getTabIcon = (tab) => {
    switch (tab) {
      case 'upload': return <Upload className="w-4 h-4" />;
      case 'processing': return <Zap className="w-4 h-4" />;
      case 'player': return <Play className="w-4 h-4" />;
      case 'events': return <Clock className="w-4 h-4" />;
      case 'summary': return <BarChart3 className="w-4 h-4" />;
      case 'chat': return <MessageSquare className="w-4 h-4" />;
      default: return <Eye className="w-4 h-4" />;
    }
  };

  const getTabStatus = (tab) => {
    switch (tab) {
      case 'upload':
        return uploadStatus === 'ready' ? 'completed' : uploadStatus === 'error' ? 'error' : 'active';
      case 'processing':
        return processingStatus?.status === 'completed' ? 'completed' : 
               processingStatus?.status === 'failed' ? 'error' : 
               isProcessing ? 'active' : 'pending';
      case 'player':
      case 'events':
      case 'summary':
      case 'chat':
        return processingStatus?.status === 'completed' ? 'available' : 'pending';
      default:
        return 'pending';
    }
  };

  const isTabEnabled = (tab) => {
    switch (tab) {
      case 'upload':
        return true;
      case 'processing':
        return currentVideo !== null;
      case 'player':
      case 'events':
      case 'summary':
      case 'chat':
        return processingStatus?.status === 'completed';
      default:
        return false;
    }
  };

  const tabs = [
    { id: 'upload', label: 'Upload Video', component: 'upload' },
    { id: 'processing', label: 'Processing', component: 'processing' },
    { id: 'player', label: 'Video Player', component: 'player' },
    { id: 'events', label: 'Events Timeline', component: 'events' },
    { id: 'summary', label: 'Summary', component: 'summary' },
    { id: 'chat', label: 'Visual Chat', component: 'chat' }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'upload':
        return (
          <VideoUpload
            onUpload={handleVideoUpload}
            currentVideo={currentVideo}
            status={uploadStatus}
          />
        );
      
      case 'processing':
        return (
          <ProcessingStatus
            status={processingStatus}
            isProcessing={isProcessing}
            videoInfo={currentVideo}
          />
        );
      
      case 'player':
        return (
          <VideoPlayer
            video={currentVideo}
            events={videoEvents}
            onEventClick={(event) => {
              // Handle event click - could seek to timestamp
              console.log('Event clicked:', event);
            }}
          />
        );
      
      case 'events':
        return (
          <EventTimeline
            events={videoEvents}
            videoDuration={currentVideo?.duration || 0}
            onEventSelect={(event) => {
              // Handle event selection
              console.log('Event selected:', event);
            }}
          />
        );
      
      case 'summary':
        return (
          <VideoSummary
            summary={videoSummary}
            videoInfo={currentVideo}
          />
        );
      
      case 'chat':
        return (
          <VisualChatInterface
            videoId={currentVideo?.video_id}
            sessionId={chatSession}
            onMessage={handleChatMessage}
            events={videoEvents}
          />
        );
      
      default:
        return <div className="p-8 text-center text-gray-500">Select a tab to get started</div>;
    }
  };

  const getStatusIndicator = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'active':
        return <Loader className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'available':
        return <CheckCircle className="w-4 h-4 text-blue-500" />;
      default:
        return <div className="w-4 h-4 rounded-full bg-gray-300" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Eye className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Visual Understanding</h1>
                <p className="text-sm text-gray-500">Advanced Video Analysis & Chat</p>
              </div>
            </div>
            
            {currentVideo && (
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>{currentVideo.name}</span>
                </div>
                {currentVideo.duration && (
                  <span>{Math.round(currentVideo.duration)}s</span>
                )}
                {currentVideo.resolution && (
                  <span>{currentVideo.resolution}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {isProcessing && processingStatus && (
        <div className="bg-blue-50 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-blue-700">Processing video...</span>
              <span className="text-blue-600">{Math.round(processingStatus.progress)}%</span>
            </div>
            <div className="mt-1 bg-blue-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${processingStatus.progress}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const enabled = isTabEnabled(tab.id);
              const status = getTabStatus(tab.id);
              
              return (
                <button
                  key={tab.id}
                  onClick={() => enabled && setActiveTab(tab.id)}
                  disabled={!enabled}
                  className={`
                    flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
                    ${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : enabled
                        ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        : 'border-transparent text-gray-300 cursor-not-allowed'
                    }
                  `}
                >
                  {getTabIcon(tab.id)}
                  <span>{tab.label}</span>
                  {getStatusIndicator(status)}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm min-h-[600px]">
          {renderTabContent()}
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center space-x-4">
              <span>Advanced Visual Understanding v2.0</span>
              {processingStatus && (
                <span>
                  Last processed: {new Date().toLocaleTimeString()}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {videoEvents.length > 0 && (
                <span>{videoEvents.length} events detected</span>
              )}
              {currentVideo && (
                <span>GPU: {torch?.cuda?.is_available() ? 'Available' : 'CPU Only'}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisualUnderstandingApp;
