const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { analyzeResumeAI, matchJobs } = require('../controllers/ai.controller');

const router = express.Router();

router.post('/analyze', protect, analyzeResumeAI);
router.post('/match-jobs', protect, matchJobs);

module.exports = router;
