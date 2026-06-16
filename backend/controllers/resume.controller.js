const fs = require('fs');
const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume.model');
const { generateEmbedding } = require('../services/ai.service');

/**
 * @desc    Upload and parse resume PDF
 * @route   POST /api/resume/upload
 * @access  Private
 */
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded.' });
    }

    // Parse PDF text directly from memory buffer
    const pdfData = await pdfParse(req.file.buffer);
    const extractedText = pdfData.text.trim();

    if (!extractedText || extractedText.length < 50) {
      return res.status(400).json({ error: 'Could not extract text from PDF. Ensure the PDF is not image-based.' });
    }

    // Generate embedding for semantic search
    let embedding = [];
    try {
      embedding = await generateEmbedding(extractedText);
    } catch (embErr) {
      console.warn('Embedding generation failed:', embErr.message);
    }

    // Generate unique name for database references
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const fileName = `resume-${req.user.id}-${uniqueSuffix}.pdf`;

    // Save resume to database
    const resume = await Resume.create({
      user: req.user.id,
      fileName,
      originalName: req.file.originalname,
      filePath: 'memory',
      fileSize: req.file.size,
      extractedText,
      embedding
    });

    res.status(201).json({
      success: true,
      message: 'Resume uploaded and parsed successfully!',
      resume: {
        id: resume._id,
        originalName: resume.originalName,
        fileSize: resume.fileSize,
        extractedText: resume.extractedText.substring(0, 500) + '...',
        createdAt: resume.createdAt
      }
    });
  } catch (error) {
    console.error('Resume upload error:', error);
    res.status(500).json({ error: 'Failed to upload resume. Please try again.' });
  }
};

/**
 * @desc    Get all resumes for current user
 * @route   GET /api/resume
 * @access  Private
 */
const getResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user.id })
      .select('-embedding -extractedText')
      .sort({ createdAt: -1 });

    res.json({ success: true, resumes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resumes.' });
  }
};

/**
 * @desc    Get a single resume by ID
 * @route   GET /api/resume/:id
 * @access  Private
 */
const getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user.id })
      .select('-embedding');

    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    res.json({ success: true, resume });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resume.' });
  }
};

/**
 * @desc    Delete a resume
 * @route   DELETE /api/resume/:id
 * @access  Private
 */
const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user.id });

    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    // Delete file from disk
    if (fs.existsSync(resume.filePath)) {
      fs.unlinkSync(resume.filePath);
    }

    await resume.deleteOne();

    res.json({ success: true, message: 'Resume deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete resume.' });
  }
};

module.exports = { uploadResume, getResumes, getResumeById, deleteResume };
