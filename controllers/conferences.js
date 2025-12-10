const Conference = require('../models/conference');
const User = require('../models/user');

// 1. Public List (Jahan Author Aayega Paper Submit karne - "All Conferences")
module.exports.listPublic = async (req, res) => {
    try {
        // Fetch ALL conferences for public viewing
        const conferences = await Conference.find({});
        
        // Show list with NO create button
        res.render('conferences/list', { 
            conferences, 
            showCreateButton: false, 
            viewTitle: "All Active Conferences" 
        });
    } catch (e) {
        console.log(e);
        res.redirect('/');
    }
};

// 2. Organizer View (My Organized Events)
module.exports.index = async (req, res) => {
    try {
        // Only show conferences where the user is part of the team
        const conferences = await Conference.find({ "team.user": req.user._id });
        
        res.render('conferences/index', { 
            conferences, 
            showCreateButton: true, 
            viewTitle: "My Organized Conferences" 
        });
    } catch (e) {
        console.log(e);
        res.redirect('/');
    }
};

// 3. Render New Conference Form
module.exports.renderNewForm = (req, res) => {
    res.render('conferences/new');
};

// 4. Create Conference Logic
module.exports.createConference = async (req, res) => {
    try {
        // Extract basic fields
        const { title, description, startDate, endDate, venue, tracksInput } = req.body.conference;
        
        // Convert comma separated tracks string to array
        const tracks = tracksInput ? tracksInput.split(',').map(t => t.trim()).filter(t => t) : ['General'];

        const conference = new Conference({
            title, description, startDate, endDate, venue, tracks
        });
        
        // LOGIC: Creator becomes CORE_ORGANIZER
        conference.team.push({
            user: req.user._id,
            role: 'CORE_ORGANIZER'
        });

        await conference.save();
        
        res.redirect(`/conferences/${conference._id}/dashboard`); 
    } catch (e) {
        console.log(e);
        res.redirect('/conferences/new');
    }
};

// 5. Render Conference Dashboard
module.exports.renderDashboard = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id)
            .populate('team.user'); 

        // Security Check: Is user part of this conference?
        const member = conference.team.find(m => m.user._id.equals(req.user._id));
        
        if (!member) {
            return res.redirect('/conferences?error=Access Denied');
        }

        // View me data bhej rahe hain
        res.render('conferences/dashboard', { 
            conference, 
            userRole: member.role,
            teamMembers: conference.team 
        });

    } catch (e) {
        console.log(e);
        res.redirect('/conferences');
    }
};

// 6. Render Team Management Page
module.exports.renderTeam = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id).populate('team.user');
        
        // Check permission (Only Core Organizer can access)
        const member = conference.team.find(m => m.user._id.equals(req.user._id));
        if (!member || member.role !== 'CORE_ORGANIZER') {
            return res.redirect(`/conferences/${conference._id}/dashboard?error=Unauthorized`);
        }

        res.render('conferences/team', { conference });
    } catch (e) {
        console.log(e);
        res.redirect('back');
    }
};

// 7. Add New Team Member Logic
module.exports.addTeamMember = async (req, res) => {
    try {
        const { email, role } = req.body;
        const conference = await Conference.findById(req.params.id);

        // Find user by email
        const userToAdd = await User.findOne({ email });
        
        if (!userToAdd) {
            return res.render('conferences/team', { 
                conference, 
                error: 'User not found! Ask them to register on ConvergeDesk first.' 
            });
        }

        // Check duplicates
        const exists = conference.team.find(m => m.user.equals(userToAdd._id));
        if (exists) {
            return res.render('conferences/team', { 
                conference, 
                error: 'User is already in the team.' 
            });
        }

        // Add to team
        conference.team.push({ user: userToAdd._id, role });
        await conference.save();

        res.redirect(`/conferences/${conference._id}/team`);

    } catch (e) {
        console.log(e);
        res.redirect(`/conferences/${conference._id}/team`);
    }
};

// 8. Show Conference (Helper redirect)
module.exports.showConference = async (req, res) => {
    res.redirect(`/conferences/${req.params.id}/dashboard`);
};