const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { startInterview, submitAnswer, getSessions, getSessionById } = require('../controllers/interview.controller');

const router = express.Router();

router.post('/start', protect, startInterview);
router.post('/answer', protect, submitAnswer);
router.get('/sessions', protect, getSessions);
router.get('/sessions/:id', protect, getSessionById);

module.exports = router;
