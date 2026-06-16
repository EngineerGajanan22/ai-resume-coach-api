const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    fileName: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    extractedText: {
      type: String,
      default: ''
    },
    embedding: {
      type: [Number],
      default: []
    },
    analysis: {
      atsScore: { type: Number, default: null },
      skills: {
        technical: [String],
        soft: [String],
        tools: [String]
      },
      missingKeywords: [String],
      suggestions: [String],
      strengths: [String],
      experience: {
        years: { type: Number, default: 0 },
        level: { type: String, default: '' }
      },
      education: [String],
      summary: { type: String, default: '' },
      analyzedAt: { type: Date, default: null }
    }
  },
  {
    timestamps: true
  }
);

const Resume = mongoose.model('Resume', resumeSchema);
module.exports = Resume;
