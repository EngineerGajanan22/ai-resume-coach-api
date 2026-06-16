const Resume = require('../models/Resume.model');
const Job = require('../models/Job.model');
const { analyzeResume, matchResumeToJob, generateEmbedding, cosineSimilarity } = require('../services/ai.service');

/**
 * @desc    Analyze resume with AI
 * @route   POST /api/ai/analyze
 * @access  Private
 */
const analyzeResumeAI = async (req, res) => {
  try {
    const { resumeId } = req.body;

    if (!resumeId) {
      return res.status(400).json({ error: 'Resume ID is required.' });
    }

    const resume = await Resume.findOne({ _id: resumeId, user: req.user.id });
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    if (!resume.extractedText || resume.extractedText.length < 50) {
      return res.status(400).json({ error: 'Resume text is too short to analyze.' });
    }

    // Call AI service
    const analysis = await analyzeResume(resume.extractedText);

    // Save analysis to resume document
    resume.analysis = {
      ...analysis,
      analyzedAt: new Date()
    };
    await resume.save();

    res.json({
      success: true,
      message: 'Resume analyzed successfully!',
      analysis: resume.analysis
    });
  } catch (error) {
    console.error('AI analyze error:', error);
    res.status(500).json({ error: 'AI analysis failed. Please try again.' });
  }
};

/**
 * @desc    Match resume against all job descriptions using embeddings
 * @route   POST /api/ai/match-jobs
 * @access  Private
 */
const matchJobs = async (req, res) => {
  try {
    const { resumeId } = req.body;

    if (!resumeId) {
      return res.status(400).json({ error: 'Resume ID is required.' });
    }

    const resume = await Resume.findOne({ _id: resumeId, user: req.user.id });
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    // Ensure resume has embedding
    let resumeEmbedding = resume.embedding;
    if (!resumeEmbedding || resumeEmbedding.length === 0) {
      resumeEmbedding = await generateEmbedding(resume.extractedText);
      resume.embedding = resumeEmbedding;
      await resume.save();
    }

    // Fetch all active jobs
    const jobs = await Job.find({ isActive: true });

    if (jobs.length === 0) {
      return res.json({ success: true, matches: [], message: 'No jobs available for matching.' });
    }

    // Process jobs and compute similarities
    const matchPromises = jobs.map(async (job) => {
      let jobEmbedding = job.embedding;

      // Generate embedding for job if not cached
      if (!jobEmbedding || jobEmbedding.length === 0) {
        const jobText = `${job.title} ${job.company} ${job.description} ${job.requirements.join(' ')} ${job.skills.join(' ')}`;
        jobEmbedding = await generateEmbedding(jobText);
        job.embedding = jobEmbedding;
        await job.save();
      }

      const similarity = cosineSimilarity(resumeEmbedding, jobEmbedding);
      const matchPercentage = Math.round(similarity * 100);

      return { job, matchPercentage, similarity };
    });

    const rawMatches = await Promise.all(matchPromises);

    // Sort by similarity and take top 5
    const topMatches = rawMatches
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    // Get LLM explanations for top matches
    const enrichedMatches = await Promise.all(
      topMatches.map(async ({ job, matchPercentage }) => {
        let explanation = null;
        try {
          explanation = await matchResumeToJob(
            resume.extractedText,
            job.title,
            job.description,
            matchPercentage
          );
        } catch (err) {
          console.warn('Match explanation failed:', err.message);
        }

        return {
          job: {
            id: job._id,
            title: job.title,
            company: job.company,
            location: job.location,
            type: job.type,
            level: job.level,
            salary: job.salary,
            skills: job.skills
          },
          matchPercentage,
          explanation: explanation?.explanation || 'Analysis not available.',
          matchingSkills: explanation?.matchingSkills || [],
          missingSkills: explanation?.missingSkills || [],
          recommendation: explanation?.recommendation || 'Moderate Fit',
          tips: explanation?.tips || []
        };
      })
    );

    res.json({
      success: true,
      matches: enrichedMatches
    });
  } catch (error) {
    console.error('Job match error:', error);
    res.status(500).json({ error: 'Job matching failed. Please try again.' });
  }
};

module.exports = { analyzeResumeAI, matchJobs };
