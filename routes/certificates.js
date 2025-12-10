const express = require('express');
const router = express.Router({ mergeParams: true });
const certificates = require('../controllers/certificates');
const { isLoggedIn } = require('../middleware');
const upload = require('../utils/multer');

// Main Designer Page
router.get('/', isLoggedIn, certificates.index);

// Upload Background
router.post('/upload', isLoggedIn, upload.single('template'), certificates.uploadTemplate);

// Save Coordinates (AJAX)
router.post('/save-layout', isLoggedIn, express.json(), certificates.saveLayout);

// Download PDF
router.get('/generate', isLoggedIn, certificates.generate);

// Bulk Generation Route (CSV Upload)
router.post('/bulk', isLoggedIn, upload.single('csvFile'), certificates.bulkGenerate);

module.exports = router;