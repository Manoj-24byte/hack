# backend/server.py - Advanced Visual Understanding System Backend
from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel, Field, validator
from motor.motor_asyncio import AsyncIOMotorClient
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    VectorParams, Distance, PointStruct, Filter, FieldCondition, 
    MatchValue, HnswConfig, OptimizersConfig
)
import uvicorn
import os
import logging
import uuid
import json
import asyncio
import aiofiles
from datetime import datetime
from typing import List, Optional, Dict, Any, AsyncGenerator, Union
import numpy as np
from dotenv import load_dotenv
from pathlib import Path
import cv2
import torch
import torchvision.transforms as transforms
from PIL import Image
import subprocess
import tempfile
import shutil
from concurrent.futures import ThreadPoolExecutor
import time
import hashlib

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Advanced Visual Understanding System",
    version="2.0.0",
    description="High-performance video processing with visual understanding and chat capabilities"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global configurations
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
PROCESSED_DIR = Path("processed")
PROCESSED_DIR.mkdir(exist_ok=True)

# Database connections
mongo_client = AsyncIOMotorClient(os.getenv('MONGO_URL', 'mongodb://localhost:27017'))
db = mongo_client[os.getenv('DB_NAME', 'visual_understanding')]

qdrant_client = AsyncQdrantClient(
    host=os.getenv('QDRANT_HOST', 'localhost'),
    port=int(os.getenv('QDRANT_PORT', 6333)),
    api_key=os.getenv('QDRANT_API_KEY')
)

# Thread pool for CPU-intensive tasks
executor = ThreadPoolExecutor(max_workers=4)

# API Router
api_router = APIRouter(prefix="/api")

# Enhanced Models
class VideoUploadResponse(BaseModel):
    video_id: str
    filename: str
    size: int
    content_type: str
    duration: Optional[float] = None
    resolution: Optional[str] = None
    fps: Optional[float] = None

class VideoProcessRequest(BaseModel):
    video_id: str
    processing_options: Optional[Dict[str, Any]] = None

class VideoProcessStatus(BaseModel):
    job_id: str
    video_id: str
    status: str  # queued, processing, completed, failed
    progress: float
    message: Optional[str] = None
    stages: Optional[Dict[str, Any]] = None
    events_count: Optional[int] = None
    keyframes_count: Optional[int] = None
    processing_time: Optional[float] = None

class VideoEvent(BaseModel):
    event_id: str
    type: str
    timestamp: float
    end_timestamp: Optional[float] = None
    description: str
    confidence: float
    objects: List[Dict[str, Any]] = []
    metadata: Dict[str, Any] = {}
    keyframe_path: Optional[str] = None

class VideoSummary(BaseModel):
    video_id: str
    overview: str
    duration: float
    quality_metrics: Dict[str, Any]
    key_events: List[VideoEvent]
    scene_changes: List[Dict[str, Any]]
    motion_analysis: Dict[str, Any]
    audio_analysis: Optional[Dict[str, Any]] = None
    statistics: Dict[str, Any]

class ChatMessage(BaseModel):
    role: str = Field(..., regex="^(user|assistant|system)$")
    content: str = Field(..., min_length=1)
    timestamp: Optional[datetime] = None
    metadata: Optional[Dict[str, Any]] = None

class VideoChatRequest(BaseModel):
    video_id: str
    messages: List[ChatMessage]
    session_id: Optional[str] = None
    context_options: Optional[Dict[str, Any]] = None

class VideoChatResponse(BaseModel):
    response: str
    session_id: str
    relevant_events: List[VideoEvent] = []
    relevant_timestamps: List[float] = []
    confidence: float
    processing_time: float

class QueryRequest(BaseModel):
    video_id: str
    query: str
    session_id: Optional[str] = None
    filters: Optional[Dict[str, Any]] = None
    max_results: int = Field(default=5, ge=1, le=20)

# Video Processing Pipeline Classes
class VideoProcessor:
    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"VideoProcessor initialized with device: {self.device}")
    
    async def extract_video_info(self, video_path: Path) -> Dict[str, Any]:
        """Extract basic video information using ffprobe"""
        try:
            cmd = [
                'ffprobe', '-v', 'quiet', '-print_format', 'json', '-show_format', 
                '-show_streams', str(video_path)
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, check=True)
            info = json.loads(result.stdout)
            
            video_stream = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
            if not video_stream:
                raise ValueError("No video stream found")
            
            return {
                'duration': float(info['format']['duration']),
                'fps': eval(video_stream['r_frame_rate']),
                'width': video_stream['width'],
                'height': video_stream['height'],
                'resolution': f"{video_stream['width']}x{video_stream['height']}",
                'codec': video_stream['codec_name'],
                'bitrate': int(info['format'].get('bit_rate', 0))
            }
        except Exception as e:
            logger.error(f"Error extracting video info: {e}")
            return {}
    
    async def detect_scenes(self, video_path: Path) -> List[Dict[str, Any]]:
        """Detect scene changes using basic frame difference"""
        try:
            cap = cv2.VideoCapture(str(video_path))
            scenes = []
            prev_frame = None
            frame_count = 0
            fps = cap.get(cv2.CAP_PROP_FPS)
            
            scene_start = 0
            threshold = 0.3  # Scene change threshold
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Resize for faster processing
                frame_small = cv2.resize(frame, (320, 240))
                frame_gray = cv2.cvtColor(frame_small, cv2.COLOR_BGR2GRAY)
                
                if prev_frame is not None:
                    # Calculate frame difference
                    diff = cv2.absdiff(prev_frame, frame_gray)
                    diff_score = np.mean(diff) / 255.0
                    
                    if diff_score > threshold:
                        # Scene change detected
                        timestamp = frame_count / fps
                        scenes.append({
                            'scene_id': len(scenes),
                            'start_time': scene_start,
                            'end_time': timestamp,
                            'change_score': diff_score
                        })
                        scene_start = timestamp
                
                prev_frame = frame_gray
                frame_count += 1
            
            # Add final scene
            if scenes:
                scenes.append({
                    'scene_id': len(scenes),
                    'start_time': scene_start,
                    'end_time': frame_count / fps,
                    'change_score': 0.0
                })
            
            cap.release()
            return scenes
            
        except Exception as e:
            logger.error(f"Error detecting scenes: {e}")
            return []
    
    async def extract_keyframes(self, video_path: Path, scenes: List[Dict], target_fps: float = 1.0) -> List[Dict[str, Any]]:
        """Extract keyframes based on scenes and target FPS"""
        try:
            cap = cv2.VideoCapture(str(video_path))
            keyframes = []
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_interval = max(1, int(fps / target_fps))
            
            frame_count = 0
            keyframe_dir = PROCESSED_DIR / f"keyframes_{uuid.uuid4().hex[:8]}"
            keyframe_dir.mkdir(exist_ok=True)
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                if frame_count % frame_interval == 0:
                    timestamp = frame_count / fps
                    keyframe_path = keyframe_dir / f"frame_{frame_count:06d}.jpg"
                    
                    # Save keyframe
                    cv2.imwrite(str(keyframe_path), frame)
                    
                    # Find corresponding scene
                    scene_id = 0
                    for scene in scenes:
                        if scene['start_time'] <= timestamp <= scene['end_time']:
                            scene_id = scene['scene_id']
                            break
                    
                    keyframes.append({
                        'frame_id': len(keyframes),
                        'timestamp': timestamp,
                        'frame_number': frame_count,
                        'scene_id': scene_id,
                        'path': str(keyframe_path),
                        'extracted_at': datetime.utcnow()
                    })
                
                frame_count += 1
            
            cap.release()
            return keyframes
            
        except Exception as e:
            logger.error(f"Error extracting keyframes: {e}")
            return []
    
    async def analyze_motion(self, video_path: Path) -> Dict[str, Any]:
        """Analyze motion in video"""
        try:
            cap = cv2.VideoCapture(str(video_path))
            motion_data = []
            prev_frame = None
            frame_count = 0
            fps = cap.get(cv2.CAP_PROP_FPS)
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Process every 10th frame for efficiency
                if frame_count % 10 == 0:
                    frame_small = cv2.resize(frame, (320, 240))
                    frame_gray = cv2.cvtColor(frame_small, cv2.COLOR_BGR2GRAY)
                    
                    if prev_frame is not None:
                        # Calculate optical flow magnitude
                        flow = cv2.calcOpticalFlowPyrLK(
                            prev_frame, frame_gray, 
                            np.array([[100, 100]], dtype=np.float32).reshape(-1, 1, 2),
                            None
                        )[0]
                        
                        motion_magnitude = np.mean(np.abs(flow)) if flow is not None else 0
                        
                        motion_data.append({
                            'timestamp': frame_count / fps,
                            'motion_score': float(motion_magnitude)
                        })
                    
                    prev_frame = frame_gray
                
                frame_count += 1
            
            cap.release()
            
            # Find motion peaks
            if motion_data:
                scores = [m['motion_score'] for m in motion_data]
                mean_score = np.mean(scores)
                std_score = np.std(scores)
                threshold = mean_score + 2 * std_score
                
                peaks = [m for m in motion_data if m['motion_score'] > threshold]
            else:
                peaks = []
            
            return {
                'motion_timeline': motion_data,
                'motion_peaks': peaks,
                'average_motion': np.mean(scores) if scores else 0,
                'max_motion': np.max(scores) if scores else 0
            }
            
        except Exception as e:
            logger.error(f"Error analyzing motion: {e}")
            return {'motion_timeline': [], 'motion_peaks': [], 'average_motion': 0, 'max_motion': 0}

# Initialize video processor
video_processor = VideoProcessor()

# Routes
@api_router.get("/")
async def health_check():
    return {
        "status": "healthy", 
        "timestamp": datetime.utcnow(),
        "version": "2.0.0",
        "gpu_available": torch.cuda.is_available(),
        "device_count": torch.cuda.device_count() if torch.cuda.is_available() else 0
    }

@api_router.post("/videos/upload", response_model=VideoUploadResponse)
async def upload_video(video: UploadFile = File(...)):
    """Upload and process video file"""
    try:
        # Validate file type
        if not video.content_type.startswith('video/'):
            raise HTTPException(status_code=400, detail="File must be a video")
        
        # Generate unique video ID
        video_id = str(uuid.uuid4())
        file_extension = Path(video.filename).suffix
        video_path = UPLOAD_DIR / f"{video_id}{file_extension}"
        
        # Save uploaded file
        async with aiofiles.open(video_path, 'wb') as f:
            content = await video.read()
            await f.write(content)
        
        # Extract video information
        video_info = await video_processor.extract_video_info(video_path)
        
        # Store video metadata in database
        video_doc = {
            "_id": video_id,
            "filename": video.filename,
            "original_filename": video.filename,
            "file_path": str(video_path),
            "content_type": video.content_type,
            "size": len(content),
            "uploaded_at": datetime.utcnow(),
            "status": "uploaded",
            **video_info
        }
        
        await db.videos.insert_one(video_doc)
        
        return VideoUploadResponse(
            video_id=video_id,
            filename=video.filename,
            size=len(content),
            content_type=video.content_type,
            duration=video_info.get('duration'),
            resolution=video_info.get('resolution'),
            fps=video_info.get('fps')
        )
        
    except Exception as e:
        logger.error(f"Error uploading video: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/videos/{video_id}/process")
async def process_video(video_id: str, background_tasks: BackgroundTasks):
    """Start video processing pipeline"""
    try:
        # Check if video exists
        video_doc = await db.videos.find_one({"_id": video_id})
        if not video_doc:
            raise HTTPException(status_code=404, detail="Video not found")
        
        # Create processing job
        job_id = str(uuid.uuid4())
        job_doc = {
            "_id": job_id,
            "video_id": video_id,
            "status": "queued",
            "progress": 0.0,
            "created_at": datetime.utcnow(),
            "stages": {
                "scene_detection": {"status": "pending", "progress": 0.0},
                "keyframe_extraction": {"status": "pending", "progress": 0.0},
                "motion_analysis": {"status": "pending", "progress": 0.0},
                "event_detection": {"status": "pending", "progress": 0.0},
                "indexing": {"status": "pending", "progress": 0.0}
            }
        }
        
        await db.processing_jobs.insert_one(job_doc)
        
        # Start background processing
        background_tasks.add_task(process_video_pipeline, job_id, video_id, video_doc)
        
        return {"job_id": job_id, "status": "queued", "progress": 0.0}
        
    except Exception as e:
        logger.error(f"Error starting video processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def process_video_pipeline(job_id: str, video_id: str, video_doc: Dict[str, Any]):
    """Background video processing pipeline"""
    try:
        video_path = Path(video_doc['file_path'])
        
        # Update job status
        await db.processing_jobs.update_one(
            {"_id": job_id},
            {"$set": {"status": "processing", "started_at": datetime.utcnow()}}
        )
        
        # Stage 1: Scene Detection
        await update_job_stage(job_id, "scene_detection", "processing", 0.0)
        scenes = await video_processor.detect_scenes(video_path)
        await update_job_stage(job_id, "scene_detection", "completed", 100.0)
        
        # Stage 2: Keyframe Extraction
        await update_job_stage(job_id, "keyframe_extraction", "processing", 0.0)
        keyframes = await video_processor.extract_keyframes(video_path, scenes)
        await update_job_stage(job_id, "keyframe_extraction", "completed", 100.0)
        
        # Stage 3: Motion Analysis
        await update_job_stage(job_id, "motion_analysis", "processing", 0.0)
        motion_analysis = await video_processor.analyze_motion(video_path)
        await update_job_stage(job_id, "motion_analysis", "completed", 100.0)
        
        # Stage 4: Event Detection (simplified for now)
        await update_job_stage(job_id, "event_detection", "processing", 0.0)
        events = await generate_events_from_analysis(scenes, keyframes, motion_analysis)
        await update_job_stage(job_id, "event_detection", "completed", 100.0)
        
        # Stage 5: Store results
        await update_job_stage(job_id, "indexing", "processing", 0.0)
        
        # Store processing results
        processing_results = {
            "video_id": video_id,
            "job_id": job_id,
            "scenes": scenes,
            "keyframes": keyframes,
            "motion_analysis": motion_analysis,
            "events": events,
            "processed_at": datetime.utcnow()
        }
        
        await db.video_analysis.insert_one(processing_results)
        await update_job_stage(job_id, "indexing", "completed", 100.0)
        
        # Update job completion
        await db.processing_jobs.update_one(
            {"_id": job_id},
            {
                "$set": {
                    "status": "completed",
                    "progress": 100.0,
                    "completed_at": datetime.utcnow(),
                    "events_count": len(events),
                    "keyframes_count": len(keyframes)
                }
            }
        )
        
        # Update video status
        await db.videos.update_one(
            {"_id": video_id},
            {"$set": {"status": "processed", "processed_at": datetime.utcnow()}}
        )
        
        logger.info(f"Video processing completed for {video_id}")
        
    except Exception as e:
        logger.error(f"Error in video processing pipeline: {e}")
        await db.processing_jobs.update_one(
            {"_id": job_id},
            {
                "$set": {
                    "status": "failed",
                    "error": str(e),
                    "failed_at": datetime.utcnow()
                }
            }
        )

async def update_job_stage(job_id: str, stage: str, status: str, progress: float):
    """Update processing job stage status"""
    await db.processing_jobs.update_one(
        {"_id": job_id},
        {
            "$set": {
                f"stages.{stage}.status": status,
                f"stages.{stage}.progress": progress,
                f"stages.{stage}.updated_at": datetime.utcnow()
            }
        }
    )

async def generate_events_from_analysis(scenes: List[Dict], keyframes: List[Dict], motion_analysis: Dict) -> List[Dict]:
    """Generate events from video analysis results"""
    events = []
    
    # Scene change events
    for scene in scenes:
        if scene.get('change_score', 0) > 0.2:
            events.append({
                'event_id': str(uuid.uuid4()),
                'type': 'scene_change',
                'timestamp': scene['start_time'],
                'end_timestamp': scene['end_time'],
                'description': f"Scene change detected (score: {scene['change_score']:.2f})",
                'confidence': min(scene['change_score'], 1.0),
                'metadata': {'scene_id': scene['scene_id'], 'change_score': scene['change_score']}
            })
    
    # Motion events
    for peak in motion_analysis.get('motion_peaks', []):
        events.append({
            'event_id': str(uuid.uuid4()),
            'type': 'motion_peak',
            'timestamp': peak['timestamp'],
            'description': f"High motion detected (score: {peak['motion_score']:.2f})",
            'confidence': min(peak['motion_score'] / 10.0, 1.0),
            'metadata': {'motion_score': peak['motion_score']}
        })
    
    return events

@api_router.get("/videos/{video_id}/status")
async def get_processing_status(video_id: str):
    """Get video processing status"""
    try:
        # Find the latest processing job for this video
        job = await db.processing_jobs.find_one(
            {"video_id": video_id},
            sort=[("created_at", -1)]
        )
        
        if not job:
            raise HTTPException(status_code=404, detail="No processing job found for this video")
        
        return VideoProcessStatus(
            job_id=job["_id"],
            video_id=video_id,
            status=job["status"],
            progress=job["progress"],
            message=job.get("message"),
            stages=job.get("stages"),
            events_count=job.get("events_count"),
            keyframes_count=job.get("keyframes_count"),
            processing_time=job.get("processing_time")
        )
        
    except Exception as e:
        logger.error(f"Error getting processing status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/videos/{video_id}/events")
async def get_video_events(video_id: str):
    """Get events detected in video"""
    try:
        analysis = await db.video_analysis.find_one({"video_id": video_id})
        if not analysis:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        events = analysis.get("events", [])
        return {"video_id": video_id, "events": events, "count": len(events)}
        
    except Exception as e:
        logger.error(f"Error getting video events: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/videos/{video_id}/summary")
async def get_video_summary(video_id: str):
    """Get video summary"""
    try:
        video_doc = await db.videos.find_one({"_id": video_id})
        analysis = await db.video_analysis.find_one({"video_id": video_id})
        
        if not video_doc or not analysis:
            raise HTTPException(status_code=404, detail="Video or analysis not found")
        
        events = analysis.get("events", [])
        scenes = analysis.get("scenes", [])
        motion_analysis = analysis.get("motion_analysis", {})
        
        summary = VideoSummary(
            video_id=video_id,
            overview=f"Video analysis completed with {len(events)} events detected across {len(scenes)} scenes.",
            duration=video_doc.get("duration", 0),
            quality_metrics={
                "resolution": video_doc.get("resolution", "Unknown"),
                "fps": video_doc.get("fps", 0),
                "bitrate": video_doc.get("bitrate", 0)
            },
            key_events=[VideoEvent(**event) for event in events[:10]],  # Top 10 events
            scene_changes=scenes,
            motion_analysis=motion_analysis,
            statistics={
                "total_events": len(events),
                "total_scenes": len(scenes),
                "keyframes_extracted": len(analysis.get("keyframes", [])),
                "processing_completed": analysis.get("processed_at")
            }
        )
        
        return summary
        
    except Exception as e:
        logger.error(f"Error getting video summary: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/videos/{video_id}/chat")
async def chat_with_video(video_id: str, request: VideoChatRequest):
    """Chat with video using visual understanding"""
    try:
        # Get video analysis
        analysis = await db.video_analysis.find_one({"video_id": video_id})
        if not analysis:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        # Create or get session
        session_id = request.session_id or str(uuid.uuid4())
        
        # Get relevant events based on query
        query = request.messages[-1].content if request.messages else ""
        relevant_events = await find_relevant_events(video_id, query, analysis)
        
        # Generate response (simplified - would integrate with actual LLM)
        response_text = await generate_chat_response(query, relevant_events, analysis)
        
        # Store chat session
        chat_doc = {
            "session_id": session_id,
            "video_id": video_id,
            "messages": [msg.dict() for msg in request.messages],
            "response": response_text,
            "relevant_events": relevant_events,
            "timestamp": datetime.utcnow()
        }
        
        await db.chat_sessions.insert_one(chat_doc)
        
        return VideoChatResponse(
            response=response_text,
            session_id=session_id,
            relevant_events=[VideoEvent(**event) for event in relevant_events],
            relevant_timestamps=[event["timestamp"] for event in relevant_events],
            confidence=0.8,  # Placeholder
            processing_time=0.5  # Placeholder
        )
        
    except Exception as e:
        logger.error(f"Error in video chat: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def find_relevant_events(video_id: str, query: str, analysis: Dict) -> List[Dict]:
    """Find events relevant to the query (simplified implementation)"""
    events = analysis.get("events", [])
    
    # Simple keyword matching (would use embeddings in production)
    query_lower = query.lower()
    relevant_events = []
    
    for event in events:
        if any(keyword in event["description"].lower() for keyword in query_lower.split()):
            relevant_events.append(event)
    
    # Return top 5 most relevant events
    return relevant_events[:5]

async def generate_chat_response(query: str, relevant_events: List[Dict], analysis: Dict) -> str:
    """Generate chat response based on query and relevant events"""
    if not relevant_events:
        return "I couldn't find any specific events in the video related to your query. Could you be more specific?"
    
    # Simple response generation (would use LLM in production)
    event_descriptions = [event["description"] for event in relevant_events]
    timestamps = [f"{event['timestamp']:.1f}s" for event in relevant_events]
    
    response = f"Based on the video analysis, I found {len(relevant_events)} relevant events:\n\n"
    for i, (desc, ts) in enumerate(zip(event_descriptions, timestamps), 1):
        response += f"{i}. At {ts}: {desc}\n"
    
    return response

@api_router.post("/query")
async def query_video(request: QueryRequest):
    """Advanced video querying with visual understanding"""
    try:
        start_time = time.time()
        
        # Get video analysis
        analysis = await db.video_analysis.find_one({"video_id": request.video_id})
        if not analysis:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        # Find relevant content
        relevant_events = await find_relevant_events(request.video_id, request.query, analysis)
        
        # Generate comprehensive response
        response = await generate_query_response(request.query, relevant_events, analysis)
        
        processing_time = time.time() - start_time
        
        return {
            "query": request.query,
            "response": response,
            "relevant_events": relevant_events,
            "processing_time": processing_time,
            "video_id": request.video_id
        }
        
    except Exception as e:
        logger.error(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def generate_query_response(query: str, events: List[Dict], analysis: Dict) -> str:
    """Generate comprehensive response to video query"""
    if not events:
        return "No relevant events found for your query."
    
    # Analyze query intent
    query_lower = query.lower()
    
    if "summary" in query_lower or "overview" in query_lower:
        total_events = len(analysis.get("events", []))
        total_scenes = len(analysis.get("scenes", []))
        return f"This video contains {total_events} detected events across {total_scenes} scenes. The main activities include scene changes and motion peaks throughout the video."
    
    elif "when" in query_lower or "time" in query_lower:
        timestamps = [f"{event['timestamp']:.1f}s" for event in events]
        return f"The relevant events occur at: {', '.join(timestamps)}"
    
    else:
        # General response
        descriptions = [event["description"] for event in events]
        return f"Found {len(events)} relevant events: " + "; ".join(descriptions)

# Include router
app.include_router(api_router)

if __name__ == "__main__":
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
