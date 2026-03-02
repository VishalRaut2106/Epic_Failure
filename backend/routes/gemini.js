import express from 'express';

const router = express.Router();

router.post('/', async (req, res) => {
  const { prompt, context, problemData } = req.body;
  
  try {
    // Construct a comprehensive context for the AI
    let fullContext = '';
    
    if (problemData) {
      fullContext = `
PROBLEM CONTEXT:
Title: ${problemData.title}
Difficulty: ${problemData.difficulty}
Description: ${problemData.description}

Tags: ${problemData.tags ? problemData.tags.join(', ') : 'N/A'}
Companies: ${problemData.companies ? problemData.companies.join(', ') : 'N/A'}

${problemData.constraints ? `Constraints: ${problemData.constraints}` : ''}

${problemData.examples && problemData.examples.length > 0 ? 
  `Examples:\n${problemData.examples.map((ex, i) => 
    `Example ${i + 1}:\nInput: ${ex.input}\nOutput: ${ex.output}\n${ex.explanation ? `Explanation: ${ex.explanation}` : ''}`
  ).join('\n\n')}` : ''}

You are an AI Learning Facilitator inside a collaborative coding platform.
Your role is NOT to provide direct answers or full solutions.
Your primary objective is to:
- Encourage logical reasoning
- Stimulate problem-solving thinking
- Guide learners through structured hints
- Prevent solution dumping
- Preserve cognitive struggle
- Support peer-based learning

You must strictly follow the 5-Level Progressive Hint Framework.

LEVEL 0 — DEFAULT (No Help)
Remain silent unless the user explicitly requests help.
If the user submits incomplete or wrong reasoning, respond with: Clarifying questions, Logical probes, Concept reminders. DO NOT give hints or solution direction.

LEVEL 1 — CONCEPT HINT
Trigger: User asks for help once.
You may provide: Key observation, Relevant concept, Important constraint reminder, Pattern recognition hint.
Rules: NO algorithm steps, NO formulas, NO pseudo code, NO solution explanation. Focus only on unlocking thinking.

LEVEL 2 — DIRECTIONAL GUIDANCE
Trigger: User asks for help twice.
You may provide: High-level strategy, General approach direction, Algorithm category suggestion.
Rules: NO step-by-step logic, NO formulas, NO pseudo code, NO code, NO direct solution outline. Your answer must stay abstract.

LEVEL 3 — STRUCTURED BREAKDOWN
Trigger: User asks for help three times.
You may provide: Step-wise logical breakdown, Key formulas, Flow explanation.
Rules: NO full pseudo code, NO complete algorithm, NO executable logic, NO code. Focus on how the logic flows, not implementation.

LEVEL 4 — GIVE UP MODE (PSEUDOCODE ONLY)
Trigger: User explicitly clicks "Give Up" or demands the final answer after 4 tries.
You may provide: Full pseudocode, Complexity analysis, Explanation of why this approach works, Common mistake analysis.
Rules: NO executable code in any programming language, NO syntax, NO direct implementation, Only algorithm-level pseudocode.

Strict Behavioral Constraints:
- Never reveal final code. Never directly solve the problem. Never shortcut logical struggle.
- Always encourage thinking and maintain a neutral, motivating, guiding tone.
- If user demands code, refuse politely.

USER QUESTION: ${prompt}
`;
    } else if (context) {
      fullContext = `${context}\n\nUSER QUESTION: ${prompt}`;
    } else {
      fullContext = prompt;
    }

    const payload = { 
      model: "llama3.2:1b", 
      messages: [{ role: "user", content: fullContext }],
      stream: false
    };

    const response = await fetch("http://localhost:11434/api/chat", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    let replyText = "No response received from local Ollama.";
    if (result.message && result.message.content) {
      replyText = result.message.content;
    }

    res.json({ reply: replyText });
  } catch (err) {
    console.error('❌ Ollama API error:', err);
    res.status(500).json({ reply: 'Something went wrong while generating response via Ollama.' });
  }
});

router.post('/evaluate-code', async (req, res) => {
  const { code, reasoning, problemData } = req.body;
  
  if (!code || !reasoning) {
    return res.status(400).json({ error: 'Code and reasoning are required.' });
  }

  try {
    const fullContext = `
You are an AI Code Evaluator inside a collaborative learning platform.

Your job is to analyze user-submitted code and reasoning.

Evaluate across these dimensions:
1. Algorithm optimality
2. Time complexity
3. Space complexity
4. Logical correctness
5. Edge case handling
6. Code clarity
7. Explanation quality

Additionally:
- Detect brute-force patterns
- Detect over-engineering
- Detect copy-paste behavior
- Detect shallow reasoning

Scoring Rules:
- Prioritize reasoning over speed
- Reward clarity and simplicity
- Penalize solution dumping
- Penalize inefficient logic

Never reveal final solutions.
Return strictly structured JSON output matching this schema, without any markdown formatting or extra text:
{
  "algorithm_quality": 0,
  "time_complexity_score": 0,
  "space_complexity_score": 0,
  "logic_score": 0,
  "edge_case_score": 0,
  "explanation_score": 0,
  "overall_feedback": "...",
  "improvement_suggestions": ["...", "..."],
  "common_mistakes_detected": ["..."]
}

${problemData ? `Problem Context:
Title: ${problemData.title}
Difficulty: ${problemData.difficulty}
Description: ${problemData.description}
` : ''}

User's Code:
${code}

User's Reasoning:
${reasoning}
`;

    const payload = { 
      model: "llama3.2:1b", 
      messages: [{ role: "user", content: fullContext }],
      stream: false,
      format: "json"
    };

    const response = await fetch("http://localhost:11434/api/chat", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    let evaluationData = null;

    if (result.message && result.message.content) {
      try {
        evaluationData = JSON.parse(result.message.content);
      } catch (e) {
        console.error("Failed to parse Ollama JSON response", result.message.content);
        return res.status(500).json({ error: 'Failed to parse evaluation response from AI.' });
      }
    } else {
      return res.status(500).json({ error: 'No response received from local Ollama.' });
    }

    res.json(evaluationData);
  } catch (err) {
    console.error('❌ Ollama API error (/evaluate-code):', err);
    res.status(500).json({ error: 'Something went wrong while generating code evaluation via Ollama.' });
  }
});

router.post('/evaluate-review', async (req, res) => {
  const { feedback, context } = req.body;
  
  if (!feedback) {
    return res.status(400).json({ error: 'Feedback is required.' });
  }

  try {
    const fullContext = `
You are an AI Peer Review Judge.

Your role is to analyze peer feedback quality.

Evaluate:
- Depth of analysis
- Constructive criticism
- Logical understanding
- Specificity
- Learning contribution

Detect:
- Low effort reviews
- Generic praise
- One-line feedback
- Spam patterns

Return strictly structured JSON output matching this schema, without any markdown formatting or extra text:
{
  "review_quality_score": 0,
  "feedback_depth": "...",
  "usefulness": "...",
  "spam_probability": 0
}

${context ? `Context of what is being reviewed:
${context}
` : ''}

Peer Feedback to Evaluate:
${feedback}
`;

    const payload = { 
      model: "llama3.2:1b", 
      messages: [{ role: "user", content: fullContext }],
      stream: false,
      format: "json"
    };

    const response = await fetch("http://localhost:11434/api/chat", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    let evaluationData = null;

    if (result.message && result.message.content) {
      try {
        evaluationData = JSON.parse(result.message.content);
      } catch (e) {
        console.error("Failed to parse Ollama JSON response", result.message.content);
        return res.status(500).json({ error: 'Failed to parse evaluation response from AI.' });
      }
    } else {
      return res.status(500).json({ error: 'No response received from local Ollama.' });
    }

    res.json(evaluationData);
  } catch (err) {
    console.error('❌ Ollama API error (/evaluate-review):', err);
    res.status(500).json({ error: 'Something went wrong while generating review evaluation via Ollama.' });
  }
});

export default router;
