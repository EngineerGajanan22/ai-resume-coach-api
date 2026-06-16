const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  feedback: {
    technicalAccuracy: { type: Number, default: null },
    communication: { type: Number, default: null },
    confidence: { type: Number, default: null },
    overallScore: { type: Number, default: null },
    suggestions: [String]
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    focusArea: {
      type: String,
      enum: ['technical', 'behavioral', 'system-design', 'mixed'],
      default: 'mixed'
    },
    messages: [messageSchema],
    questionsAsked: {
      type: Number,
      default: 0
    },
    overallScore: {
      type: Number,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'abandoned'],
      default: 'active'
    },
    resumeContext: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
module.exports = InterviewSession;
