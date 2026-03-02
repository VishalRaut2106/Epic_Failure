import axios from 'axios';

// Create an Axios instance configured to point to the local FastAPI server
export const api = axios.create({
    baseURL: 'http://localhost:8000/api', // Adjust if the server runs on a different port
    timeout: 120000, // 2-minute timeout for LLM generation
    headers: {
        'Content-Type': 'application/json',
    },
});

// Optionally, you could add interceptors here if authentication were added later
