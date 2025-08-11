import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import Navigation from './components/Navigation';
import StatusDashboard from './components/StatusDashboard';
import VectorManager from './components/VectorManager';
import IngestManager from './components/IngestManager';
import ChatInterface from './components/ChatInterface';
import VisualUnderstandingApp from './components/VisualUnderstandingApp';

const App = () => {
  return (
    <div className="App">
      <BrowserRouter>
        <Navigation />
        <div className="pt-16">
          <Routes>
            <Route path="/" element={<StatusDashboard />} />
            <Route path="/vectors" element={<VectorManager />} />
            <Route path="/ingest" element={<IngestManager />} />
            <Route path="/chat" element={<ChatInterface />} />
            <Route path="/visual-understanding" element={<VisualUnderstandingApp />} />
          </Routes>
        </div>
      </BrowserRouter>
    </div>
  );
};

export default App;
