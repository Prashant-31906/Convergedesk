const express = require('express');
const router = express.Router();
const conferences = require('../controllers/conferences'); 
const { isLoggedIn } = require('../middleware');

// 1. Public List (Entry Point)
router.get('/list', conferences.listPublic);

// 2. Organizer View (My Events)
router.get('/', isLoggedIn, conferences.index); 

// 3. Create New Conference
router.get('/new', isLoggedIn, conferences.renderNewForm);
router.post('/', isLoggedIn, conferences.createConference);

// 4. Redirect helper (ID pe click karne se dashboard jaye)
router.get('/:id', isLoggedIn, conferences.showConference);

// 🔥 5. DASHBOARD ROUTE (YE MISSING THA - AB ADDED HAI)
router.get('/:id/dashboard', isLoggedIn, conferences.renderDashboard);

// 6. Team Management
router.get('/:id/team', isLoggedIn, conferences.renderTeam);
router.post('/:id/team', isLoggedIn, conferences.addTeamMember);

module.exports = router;