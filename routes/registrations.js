const express = require('express');
const router = express.Router({ mergeParams: true });
const registrations = require('../controllers/registrations');
const { isLoggedIn } = require('../middleware');

// --- PUBLIC ROUTES (No Login Required) ---
router.get('/register/public', registrations.renderPublicForm);
router.post('/register/init', express.json(), registrations.createPublicOrder);
router.post('/register/verify', express.json(), registrations.verifyPublicPayment);
router.get('/ticket/:regId', registrations.downloadTicket);

// --- ORGANIZER ROUTES (Login Required) ---
router.get('/registrations', isLoggedIn, registrations.listRegistrations);
router.get('/registrations/export', isLoggedIn, registrations.exportExcel);

// Old routes (Manage Tickets) can stay if needed, or remove if unused.
// ...

module.exports = router;