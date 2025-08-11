import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Status API
export const statusAPI = {
  createStatus: (clientName) => api.post('/status', { client_name: clientName }),
  getStatus: () => api.get('/status'),
};

// Vector Database API
export const vectorAPI = {
  createCollection: (collectionName, vectorDimension = 1536, distanceMetric = 'Cosine') => 
    api.post('/vectors/collections', { 
      collection_name: collectionName, 
      vector_dimension: vectorDimension, 
      distance_metric: distanceMetric 
    }),
  
  upsertVectors: (collectionName, vectors, payloads, ids = null) => 
    api.post('/vectors/upsert', { 
      collection_name: collectionName, 
      vectors, 
      payloads, 
      ids 
    }),
  
  searchVectors: (collectionName, queryVector, topK = 10, scoreThreshold = null, payloadFilter = null) => 
    api.post('/vectors/search', { 
      collection_name: collectionName, 
      query_vector: queryVector, 
      top_k: topK, 
      score_threshold: scoreThreshold, 
      payload_filter: payloadFilter 
    }),
  
  getCollectionInfo: (collectionName) => 
    api.get(`/vectors/collections/${collectionName}/info`),
};

// Ingest API
export const ingestAPI = {
  startIngest: (videoId, videoUrl = null) => 
    api.post('/ingest', { video_id: videoId, video_url: videoUrl }),
  
  getIngestStatus: (jobId) => 
    api.get('/ingest/status', { params: { job_id: jobId } }),
};

// LLM API
export const llmAPI = {
  chatStream: (messages, model = 'gpt-3.5-turbo', temperature = 0.7, maxTokens = 1000) => {
    const eventSource = new EventSource(
      `${API}/llm/chat/stream?messages=${encodeURIComponent(JSON.stringify(messages))}&model=${model}&temperature=${temperature}&max_tokens=${maxTokens}`
    );
    return eventSource;
  },
  
  contextualChat: (query, collectionName = 'documents', topK = 5, systemPrompt = null, model = 'gpt-3.5-turbo', temperature = 0.7) => 
    api.post('/llm/contextual-chat', { 
      query, 
      collection_name: collectionName, 
      top_k: topK, 
      system_prompt: systemPrompt, 
      model, 
      temperature 
    }),
};

export default api;
