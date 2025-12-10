const express = require('express');
const router = express.Router({ mergeParams: true });
const papers = require('../controllers/papers');
const { isLoggedIn } = require('../middleware');
const upload = require('../utils/paperMulter');

// Base Route: /conferences/:id/papers

// 1. Author Console (My Papers)
// Controller function: renderAuthorConsole
router.get('/', isLoggedIn, papers.renderAuthorConsole);

// 2. Submit Paper
router.get('/submit', isLoggedIn, papers.renderSubmitForm);
router.post('/submit', isLoggedIn, upload.array('paperPdf', 5), papers.submitPaper);

// 3. Download
router.get('/download/:paperId', isLoggedIn, papers.downloadPaper);

// 4. Chair Console (Organizer View)
// Controller function: renderChairConsole
router.get('/manage', isLoggedIn, papers.renderChairConsole);

// 5. Actions
router.post('/assign-reviewer', isLoggedIn, express.json(), papers.assignReviewer);
router.post('/ai-review', isLoggedIn, express.json(), papers.generateAiReview);

module.exports = router;