import sqlite3
import json
import os
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

DB_PATH = Path("student_memory.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    # Profiles table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS student_profile (
            id TEXT PRIMARY KEY,
            name TEXT,
            skill_level TEXT,
            learning_style TEXT,
            goals TEXT
        )
    """)
    # Learning History Table (Topics learned)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS learning_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT,
            topic TEXT,
            summary TEXT,
            completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Chat Memory (Contextual memory for context injection)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS chat_memory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT,
            topic TEXT,
            role TEXT,
            content TEXT,
            context_ids TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

init_db()

class MemoryDB:
    def get_profile(self, student_id: str):
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM student_profile WHERE id = ?", (student_id,))
        row = cursor.fetchone()
        conn.close()
        return dict(row) if row else None

    def save_profile(self, student_id: str, profile_data: dict):
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO student_profile (id, name, skill_level, learning_style, goals)
            VALUES (?, ?, ?, ?, ?)
        """, (
            student_id, 
            profile_data.get("name", ""), 
            profile_data.get("skill_level", "Beginner"),
            profile_data.get("learning_style", "Visual"),
            json.dumps(profile_data.get("goals", []))
        ))
        conn.commit()
        conn.close()

    def save_chat(self, student_id: str, topic: str, role: str, content: str, context: list = None):
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        ctx_str = json.dumps(context) if context else None
        cursor.execute("""
            INSERT INTO chat_memory (student_id, topic, role, content, context_ids)
            VALUES (?, ?, ?, ?, ?)
        """, (student_id, topic, role, content, ctx_str))
        conn.commit()
        conn.close()

    def get_chat_history(self, student_id: str, topic: str, limit: int = 10):
        # We fetch recent messages to rebuild short-term context for small LLM
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("""
            SELECT role, content FROM chat_memory 
            WHERE student_id = ? AND topic = ? 
            ORDER BY timestamp DESC LIMIT ?
        """, (student_id, topic, limit))
        rows = cursor.fetchall()
        conn.close()
        # Return in chronological order
        return [{"role": row["role"], "content": row["content"]} for row in reversed(rows)]

memory_db = MemoryDB()
