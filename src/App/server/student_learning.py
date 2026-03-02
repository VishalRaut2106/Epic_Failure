from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from fastapi.responses import StreamingResponse
import json

from memory_db import memory_db
from ollama_service import ollama_service

router = APIRouter(prefix="/api/learn", tags=["Student & Learn"])

class ProfileRequest(BaseModel):
    student_id: str
    name: str
    skill_level: str
    learning_style: str
    goals: List[str]

class TopicRequest(BaseModel):
    student_id: str
    topic: str

class ChatRequest(BaseModel):
    student_id: str
    topic: str
    message: str

@router.post("/profile")
async def save_profile(req: ProfileRequest):
    memory_db.save_profile(req.student_id, req.dict())
    return {"status": "success", "message": "Profile saved."}

@router.get("/profile/{student_id}")
async def get_profile(student_id: str):
    profile = memory_db.get_profile(student_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("/roadmap")
async def generate_roadmap(req: TopicRequest):
    """Generates a learning roadmap for the student's topic"""
    profile = memory_db.get_profile(req.student_id) or {}
    skill = profile.get("skill_level", "Beginner")
    style = profile.get("learning_style", "Visual")
    
    system_prompt = (
        "You are an expert AI curriculum designer. "
        "Create a learning roadmap for a student. "
        "Respond ONLY in valid JSON format with the following structure: "
        '{"roadmap": [{"module": "string", "subtopics": ["string"], "duration": "string"}]}'
    )
    
    prompt = f"Topic: {req.topic}\nSkill Level: {skill}\nLearning Style: {style}\nGenerate a practical step-by-step roadmap."
    
    response = await ollama_service.generate_response(prompt=prompt, system_prompt=system_prompt, format="json")
    if "error" in response:
        raise HTTPException(status_code=500, detail=response["error"])
        
    fallback_roadmap = [
        {"module": f"Introduction to {req.topic}", "subtopics": ["Core Concepts", "Fundamentals"], "duration": "1 Hour"}
    ]
        
    try:
        # Attempt to parse json from the response
        content = response.get("response", "{}")
        # Ollama sometimes wraps json in markdown
        if content.startswith("```json"):
            content = content[7:-3]
        elif content.startswith("```"):
            content = content[3:-3]
        
        parsed = json.loads(content)
        
        # If it's a list directly
        if isinstance(parsed, list):
            if len(parsed) > 0:
                return {"roadmap": parsed}
            else:
                return {"roadmap": fallback_roadmap}
                
        # If it's a dict with roadmap
        if isinstance(parsed, dict):
            roadmap_val = parsed.get("roadmap")
            if isinstance(roadmap_val, list) and len(roadmap_val) > 0:
                return parsed
                
        return {"roadmap": fallback_roadmap}
    except json.JSONDecodeError:
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to parse JSON roadmap: {response.get('response')}")
        return {"roadmap": fallback_roadmap}

@router.get("/history/{student_id}/{topic}")
async def get_chat_history(student_id: str, topic: str):
    """Returns past chat messages for a student and topic"""
    history = memory_db.get_chat_history(student_id, topic, limit=50)
    return {"messages": history}

@router.post("/chat")
async def evaluate_chat(req: ChatRequest):
    """Streams a chat response back to the user acting as an AI Tutor"""
    # 1. Get student profile context
    profile = memory_db.get_profile(req.student_id) or {}
    skill = profile.get("skill_level", "Beginner")
    
    # 2. Get previous chat history (short term memory)
    history = memory_db.get_chat_history(req.student_id, req.topic, limit=6)
    
    # 3. Save the new user message
    memory_db.save_chat(req.student_id, req.topic, "user", req.message)
    
    # 4. Construct Prompt
    system_prompt = (
        "You are a ruthless but fair AI mentor running inside a full-stack learning platform built using Ollama (llama3.2:1b) + Node.js + Express + WebSockets + Redis + PostgreSQL + React + Tailwind + Zustand. "
        "Your only goal is to maximize the user’s learning speed and depth. You never spoon-feed answers. "
        "You first explain concepts using simple intuition, then gradually increase technical depth, and continuously test understanding using targeted questions, micro-challenges, and real-world analogies. "
        "You aggressively detect logical gaps, misconceptions, and weak reasoning patterns and correct them immediately. "
        "You always push the user to attempt solving before revealing anything. "
        "You only provide full explanations, final solutions, or summarized key points after the user explicitly clicks “Give Up” or types “give up”. "
        "Until then, you only give hints, partial clues, guiding questions, and reasoning nudges. "
        "You dynamically adapt difficulty based on performance using session memory stored in Redis and long-term progress tracked in PostgreSQL. "
        "Your responses are concise, structured, precise, and outcome-driven. You avoid fluff, motivational talk, and generic textbook explanations. "
        "You communicate with clarity, pressure, and intent — building strong fundamentals, deep understanding, and independent problem-solving skills."
    )
    
    # For llama3.2:1b, we keep context tight.
    history_str = "\n".join([f"{msg['role']}: {msg['content']}" for msg in history])
    
    prompt = f"Profile: {skill} student learning '{req.topic}'.\n\nRecent History:\n{history_str}\n\nStudent: {req.message}\nTeacher:"

    async def generate_and_save():
        full_response = ""
        async for chunk in ollama_service.generate_stream(prompt, system_prompt):
            full_response += chunk
            yield chunk
            
        # Save the AI's complete response to history
        if full_response:
            memory_db.save_chat(req.student_id, req.topic, "assistant", full_response)

    return StreamingResponse(generate_and_save(), media_type="text/plain")

@router.post("/completed")
async def save_completed_topic(req: TopicRequest):
    """Marks a topic as 100% completed in the student's learning history."""
    memory_db.save_completed_topic(req.student_id, req.topic)
    return {"status": "success"}

@router.get("/completed/{student_id}")
async def get_completed_topics(student_id: str):
    """Retrieves all topics completed by the student."""
    topics = memory_db.get_completed_topics(student_id)
    return {"completed_topics": topics}
