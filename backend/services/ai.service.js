const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Analyze a resume using GPT-4 and return structured JSON
 */
const analyzeResume = async (resumeText) => {
  const prompt = `Act as an expert ATS system and senior technical recruiter with 15+ years of experience. 
Analyze the following resume thoroughly and return a structured JSON response.

RESUME:
${resumeText}

Return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{
  "atsScore": <number 0-100>,
  "summary": "<2-3 sentence professional summary of the candidate>",
  "skills": {
    "technical": ["<skill1>", "<skill2>"],
    "soft": ["<skill1>", "<skill2>"],
    "tools": ["<tool1>", "<tool2>"]
  },
  "experience": {
    "years": <number>,
    "level": "<junior|mid|senior|lead|executive>"
  },
  "education": ["<degree + institution>"],
  "strengths": ["<strength1>", "<strength2>", "<strength3>"],
  "missingKeywords": ["<keyword1>", "<keyword2>"],
  "suggestions": [
    "<specific actionable suggestion 1>",
    "<specific actionable suggestion 2>",
    "<specific actionable suggestion 3>",
    "<specific actionable suggestion 4>",
    "<specific actionable suggestion 5>"
  ]
}

Scoring criteria for atsScore:
- Quantified achievements (0-20 pts)
- Relevant keywords (0-20 pts)
- Clear formatting & structure (0-15 pts)
- Skills alignment (0-20 pts)
- Education & certifications (0-10 pts)
- Action verbs & impact statements (0-15 pts)`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 2000,
    response_format: { type: 'json_object' }
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content);
};

/**
 * Match resume against a job description using LLM
 */
const matchResumeToJob = async (resumeText, jobTitle, jobDescription, matchPercentage) => {
  const prompt = `Act as a senior technical recruiter. Analyze how well this resume matches the job description.

RESUME:
${resumeText.substring(0, 2000)}

JOB TITLE: ${jobTitle}
JOB DESCRIPTION:
${jobDescription.substring(0, 1500)}

The vector similarity match is: ${matchPercentage}%

Provide a detailed explanation of this match. Return ONLY valid JSON:
{
  "explanation": "<2-3 paragraph explanation of match quality>",
  "matchingSkills": ["<skill1>", "<skill2>"],
  "missingSkills": ["<skill1>", "<skill2>"],
  "recommendation": "<Strongly Recommended|Recommended|Moderate Fit|Poor Fit>",
  "tips": ["<tip to improve match 1>", "<tip to improve match 2>"]
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.4,
    max_tokens: 1000,
    response_format: { type: 'json_object' }
  });

  return JSON.parse(response.choices[0].message.content);
};

/**
 * Generate interview question based on role and context
 */
const generateInterviewQuestion = async (role, difficulty, focusArea, previousMessages, resumeContext) => {
  const systemPrompt = `You are an expert technical interviewer at a top tech company. 
You are conducting a ${difficulty} level ${focusArea} interview for a ${role} position.
${resumeContext ? `Candidate's background: ${resumeContext.substring(0, 500)}` : ''}

Your style:
- Ask ONE clear, specific question at a time
- Vary between technical concepts, problem-solving, and experience-based questions
- Build on previous answers when relevant
- Be professional but conversational
- For technical roles, include coding concepts, system design, or algorithmic thinking

Return ONLY the interview question as plain text. Do not include greetings or explanations.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...previousMessages.slice(-6).map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: 'Ask me the next interview question.' }
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages,
    temperature: 0.7,
    max_tokens: 300
  });

  return response.choices[0].message.content;
};

/**
 * Evaluate an interview answer and provide structured feedback
 */
const evaluateInterviewAnswer = async (question, answer, role, difficulty) => {
  const prompt = `Act as an expert interviewer evaluating a candidate's response for a ${role} position (${difficulty} level).

QUESTION: ${question}
CANDIDATE'S ANSWER: ${answer}

Evaluate this answer and return ONLY valid JSON:
{
  "feedback": "<2-3 sentences of constructive feedback>",
  "scores": {
    "technicalAccuracy": <0-10>,
    "communication": <0-10>,
    "confidence": <0-10>,
    "overallScore": <0-10>
  },
  "strengths": ["<strength1>", "<strength2>"],
  "improvements": ["<improvement1>", "<improvement2>"],
  "idealAnswerHints": "<Brief hint about what a great answer would include>"
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 800,
    response_format: { type: 'json_object' }
  });

  return JSON.parse(response.choices[0].message.content);
};

/**
 * Generate embeddings for text using OpenAI
 */
const generateEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.substring(0, 8000)
  });
  return response.data[0].embedding;
};

/**
 * Calculate cosine similarity between two embedding vectors
 */
const cosineSimilarity = (vec1, vec2) => {
  if (!vec1 || !vec2 || vec1.length !== vec2.length) return 0;
  
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    norm1 += vec1[i] ** 2;
    norm2 += vec2[i] ** 2;
  }
  
  if (norm1 === 0 || norm2 === 0) return 0;
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
};

module.exports = {
  analyzeResume,
  matchResumeToJob,
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  generateEmbedding,
  cosineSimilarity
};
