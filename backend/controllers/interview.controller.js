const InterviewSession = require('../models/Interview.model');
const Resume = require('../models/Resume.model');
const { generateInterviewQuestion, evaluateInterviewAnswer } = require('../services/ai.service');

/**
 * @desc    Start a new interview session
 * @route   POST /api/interview/start
 * @access  Private
 */
const startInterview = async (req, res) => {
  try {
    const { role, difficulty = 'intermediate', focusArea = 'mixed', resumeId } = req.body;

    if (!role) {
      return res.status(400).json({ error: 'Job role is required.' });
    }

    let resumeContext = '';
    if (resumeId) {
      const resume = await Resume.findOne({ _id: resumeId, user: req.user.id });
      if (resume) {
        resumeContext = resume.extractedText.substring(0, 1000);
      }
    }

    // Generate the first question
    const firstQuestion = await generateInterviewQuestion(
      role, difficulty, focusArea, [], resumeContext
    );

    const session = await InterviewSession.create({
      user: req.user.id,
      role,
      difficulty,
      focusArea,
      resumeContext,
      messages: [
        {
          role: 'assistant',
          content: `Welcome to your ${difficulty} ${focusArea} interview for the ${role} position! I'll be your interviewer today. Let's begin.\n\n${firstQuestion}`,
          timestamp: new Date()
        }
      ],
      questionsAsked: 1
    });

    res.status(201).json({
      success: true,
      message: 'Interview session started!',
      session: {
        id: session._id,
        role: session.role,
        difficulty: session.difficulty,
        focusArea: session.focusArea,
        messages: session.messages,
        status: session.status,
        createdAt: session.createdAt
      }
    });
  } catch (error) {
    console.error('Start interview error:', error);
    res.status(500).json({ error: 'Failed to start interview session.' });
  }
};

/**
 * @desc    Submit answer and get next question + feedback
 * @route   POST /api/interview/answer
 * @access  Private
 */
const submitAnswer = async (req, res) => {
  try {
    const { sessionId, answer } = req.body;

    if (!sessionId || !answer) {
      return res.status(400).json({ error: 'Session ID and answer are required.' });
    }

    const session = await InterviewSession.findOne({ _id: sessionId, user: req.user.id });
    if (!session) {
      return res.status(404).json({ error: 'Interview session not found.' });
    }

    if (session.status !== 'active') {
      return res.status(400).json({ error: 'This interview session has already ended.' });
    }

    // Get the last question asked
    const lastAssistantMsg = [...session.messages].reverse().find(m => m.role === 'assistant');
    const lastQuestion = lastAssistantMsg?.content || '';

    // Evaluate the answer
    const evaluation = await evaluateInterviewAnswer(
      lastQuestion, answer, session.role, session.difficulty
    );

    // Add user message with answer
    session.messages.push({
      role: 'user',
      content: answer,
      feedback: {
        technicalAccuracy: evaluation.scores?.technicalAccuracy || 0,
        communication: evaluation.scores?.communication || 0,
        confidence: evaluation.scores?.confidence || 0,
        overallScore: evaluation.scores?.overallScore || 0,
        suggestions: evaluation.improvements || []
      },
      timestamp: new Date()
    });

    // Generate feedback message from assistant
    const feedbackMessage = `📊 **Feedback on your answer:**\n\n${evaluation.feedback}\n\n**Scores:** Technical: ${evaluation.scores?.technicalAccuracy}/10 | Communication: ${evaluation.scores?.communication}/10 | Confidence: ${evaluation.scores?.confidence}/10\n\n💡 **Tip:** ${evaluation.idealAnswerHints || ''}`;

    session.messages.push({
      role: 'assistant',
      content: feedbackMessage,
      timestamp: new Date()
    });

    session.questionsAsked += 1;

    // Generate next question if session is still active (< 10 questions)
    let nextQuestion = null;
    if (session.questionsAsked < 10) {
      const questionHistory = session.messages.map(m => ({ role: m.role, content: m.content }));
      nextQuestion = await generateInterviewQuestion(
        session.role, session.difficulty, session.focusArea,
        questionHistory, session.resumeContext
      );

      session.messages.push({
        role: 'assistant',
        content: `\n\n🎯 **Next Question:**\n\n${nextQuestion}`,
        timestamp: new Date()
      });
    } else {
      // Calculate overall session score
      const userMessages = session.messages.filter(m => m.role === 'user' && m.feedback?.overallScore);
      if (userMessages.length > 0) {
        const avg = userMessages.reduce((sum, m) => sum + (m.feedback?.overallScore || 0), 0) / userMessages.length;
        session.overallScore = Math.round(avg * 10);
      }
      session.status = 'completed';

      session.messages.push({
        role: 'assistant',
        content: `🎉 **Interview Complete!**\n\nExcellent work completing all questions! Your overall score is **${session.overallScore}/100**.\n\nThank you for practicing with AI Interview Coach. Review your answers above and focus on the areas marked for improvement.`,
        timestamp: new Date()
      });
    }

    await session.save();

    res.json({
      success: true,
      evaluation,
      messages: session.messages.slice(-3),
      status: session.status,
      overallScore: session.overallScore,
      questionsAsked: session.questionsAsked
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({ error: 'Failed to process answer.' });
  }
};

/**
 * @desc    Get all interview sessions for user
 * @route   GET /api/interview/sessions
 * @access  Private
 */
const getSessions = async (req, res) => {
  try {
    const sessions = await InterviewSession.find({ user: req.user.id })
      .select('-messages -resumeContext')
      .sort({ createdAt: -1 });

    res.json({ success: true, sessions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sessions.' });
  }
};

/**
 * @desc    Get a single interview session
 * @route   GET /api/interview/sessions/:id
 * @access  Private
 */
const getSessionById = async (req, res) => {
  try {
    const session = await InterviewSession.findOne({ _id: req.params.id, user: req.user.id });
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    res.json({ success: true, session });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch session.' });
  }
};

module.exports = { startInterview, submitAnswer, getSessions, getSessionById };
