import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Mic, Image, Video, FileText, AlertCircle } from 'lucide-react';
import { videoAPI } from '../services/videoApi';

const VisualChatInterface = ({ video, events, summary, disabled }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [context, setContext] = useState({
    video: null,
    events: [],
    summary: null
  });
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Update context when props change
    setContext({
      video,
      events: events || [],
      summary
    });
  }, [video, events, summary]);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isStreaming || disabled) return;

    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
      context: context
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setIsStreaming(true);
    setError(null);

    try {
      const response = await videoAPI.chatWithVideo(
        context.video?.id,
        [...newMessages, userMessage]
      );

      const assistantMessage = {
        role: 'assistant',
        content: response.response || 'Processing your request...',
        timestamp: new Date().toISOString(),
        context: response.context
      };

      setMessages(prev => [...prev, assistantMessage]);
      setIsStreaming(false);
    } catch (err) {
      console.error('Chat failed:', err);
      setError('Failed to send message. Please try again.');
      setIsStreaming(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getSuggestedQuestions = () => {
    if (!context.video) return [];

    return [
      "What are the main events in this video?",
      "Can you summarize this video for me?",
      "What happened at [specific timestamp]?",
      "Are there any safety concerns in this video?",
      "What objects or people are visible?",
      "Can you describe the scene in detail?",
      "What emotions or actions are present?",
      "Is this video following any guidelines?"
    ];
  };

  const handleSuggestedQuestion = (question) => {
    setInputMessage(question);
    sendMessage();
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        <div className="border-b p-4">
          <h3 className="text-lg font-semibold">Visual Understanding Chat</h3>
          {context.video && (
            <p className="text-sm text-gray-600 mt-1">
              Chatting about: {context.video.name}
            </p>
          )}
        </div>

        <div className="h-96 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              <p>Start a conversation about the video</p>
              <p className="text-sm mt-2">Ask questions about events, objects, or get summaries</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 text-gray-800'
                }`}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>
                {message.context && (
                  <div className="text-xs mt-2 opacity-75">
                    {message.context.video && (
                      <span>Video: {message.context.video.name}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isStreaming && (
            <div className="flex justify-start">
              <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-200 text-gray-800">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="px-4 py-2 bg-red-100 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Suggested Questions */}
        {context.video && (
          <div className="px-4 py-2 border-t">
            <p className="text-sm font-medium mb-2">Suggested questions:</p>
            <div className="flex flex-wrap gap-2">
              {getSuggestedQuestions().map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestedQuestion(question)}
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200"
                  disabled={isStreaming || disabled}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border-t p-4">
          <div className="flex gap-2">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about the video..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows="3"
              disabled={isStreaming || disabled}
            />
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || isStreaming || disabled}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisualChatInterface;
