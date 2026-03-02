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
    
    response = await ollama_service.generate_response(prompt=prompt, system_prompt=system_prompt)
    if "error" in response:
        raise HTTPException(status_code=500, detail=response["error"])
        
    try:
        # Attempt to parse json from the response
        content = response.get("response", "{}")
        # Ollama sometimes wraps json in markdown
        if content.startswith("```json"):
            content = content[7:-3]
        elif content.startswith("```"):
            content = content[3:-3]
        
        parsed = json.loads(content)
        return parsed
    except json.JSONDecodeError:
        return {"roadmap": response.get("response")}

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
        "You are an AI Teacher helping a student learn step-by-step. "
        "Explain concepts clearly, use simple language, provide examples, "
        "and ask questions to ensure understanding. "
        "Adapt explanations based on student responses. "
        "Structure your response logically: Explanation, Example, Question, Next Step. "
        "Wait for the student to answer your question."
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
