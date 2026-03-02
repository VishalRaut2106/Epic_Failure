import axios from 'axios';
import { API_URL } from '../config/api';

const OLLAMA_API_URL = 'http://localhost:11434/api/chat';

export const askGemini = async (message) => {
  try {
    const response = await axios.post(
      OLLAMA_API_URL,
      {
        model: "llama3.2:1b", // Using your active local configuration
        messages: [{ role: 'user', content: message }],
        stream: false
      }
    );

    return (
      response.data?.message?.content ||
      '🤖 No response from local Ollama.'
    );
  } catch (error) {
    console.error('Ollama API Error:', error);
    return '❌ Failed to get a response from local Ollama. Is localhost:11434 running?';
  }
};

export const evaluateCodeService = async (code, reasoning, problemData = null) => {
  try {
    const response = await axios.post(`${API_URL}/gemini/evaluate-code`, {
      code,
      reasoning,
      problemData
    });
    return response.data;
  } catch (error) {
    console.error('Code Evaluation API Error:', error);
    return null;
  }
};

export const evaluatePeerReviewService = async (feedback, context = null) => {
  try {
    const response = await axios.post(`${API_URL}/gemini/evaluate-review`, {
      feedback,
      context
    });
    return response.data;
  } catch (error) {
    console.error('Peer Review Evaluation API Error:', error);
    return null;
  }
};
