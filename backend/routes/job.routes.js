const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { getJobs, createJob, seedDefaultJobs } = require('../controllers/job.controller');

const router = express.Router();

router.get('/', protect, getJobs);
router.post('/', protect, createJob);
router.post('/seed', protect, seedDefaultJobs);

module.exports = router;
