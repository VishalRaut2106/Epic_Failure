import json
import os
import logging
from datetime import datetime
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

MONGO_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017/codearena")

client = MongoClient(MONGO_URI)
db = client.get_database() # Uses the default database from URI (codearena)

profiles_collection = db["student_profiles"]
history_collection = db["learning_histories"]
chat_collection = db["chat_memories"]

class MemoryDB:
    def get_profile(self, student_id: str):
        profile = profiles_collection.find_one({"id": student_id})
        if profile:
            profile.pop("_id", None)
            return profile
        return None

    def save_profile(self, student_id: str, profile_data: dict):
        goals = profile_data.get("goals", [])
        if not isinstance(goals, str):
            goals = json.dumps(goals)
            
        data = {
            "id": student_id,
            "name": profile_data.get("name", ""),
            "skill_level": profile_data.get("skill_level", "Beginner"),
            "learning_style": profile_data.get("learning_style", "Visual"),
            "goals": goals
        }
        profiles_collection.update_one({"id": student_id}, {"$set": data}, upsert=True)

    def save_chat(self, student_id: str, topic: str, role: str, content: str, context: list = None):
        ctx_str = json.dumps(context) if context else None
        doc = {
            "student_id": student_id,
            "topic": topic,
            "role": role,
            "content": content,
            "context_ids": ctx_str,
            "timestamp": datetime.utcnow()
        }
        chat_collection.insert_one(doc)

    def get_chat_history(self, student_id: str, topic: str, limit: int = 10):
        # We fetch recent messages to rebuild short-term context
        cursor = chat_collection.find(
            {"student_id": student_id, "topic": topic}
        ).sort("timestamp", -1).limit(limit)
        
        rows = list(cursor)
        # Return in chronological order
        return [{"role": row["role"], "content": row["content"]} for row in reversed(rows)]

    def save_completed_topic(self, student_id: str, topic: str):
        doc = {
            "student_id": student_id,
            "topic": topic,
            "summary": f"Completed {topic}",
            "completed_at": datetime.utcnow()
        }
        history_collection.insert_one(doc)

    def get_completed_topics(self, student_id: str):
        cursor = history_collection.find(
            {"student_id": student_id}
        ).sort("completed_at", -1)
        
        rows = list(cursor)
        return [{"topic": row["topic"], "completed_at": row["completed_at"].isoformat() + "Z"} for row in rows]

memory_db = MemoryDB()
