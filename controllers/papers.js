const Paper = require('../models/paper');
const Conference = require('../models/conference');
const User = require('../models/user');

// Gemini API Key
const apiKey = process.env.GEMINI_API_KEY || ""; 

// ===========================
// 🟢 AUTHOR ZONE
// ===========================

// 1. Author Console
module.exports.renderAuthorConsole = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        const myPapers = await Paper.find({ 
            conference: conference._id, 
            author: req.user._id 
        });

        res.render('papers/dashboard', { 
            conference, 
            myPapers,
            viewType: 'AUTHOR' 
        });
    } catch (e) {
        console.log(e);
        res.redirect('/conferences');
    }
};

// 2. Render Submit Form
module.exports.renderSubmitForm = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        res.render('papers/submit', { conference });
    } catch (e) {
        res.redirect('back');
    }
};

// 3. Submit Paper Logic
module.exports.submitPaper = async (req, res) => {
    try {
        const conferenceId = req.params.id;
        const { title, abstract, coAuthors, track } = req.body;

        if (!req.files || req.files.length === 0) {
            if (!req.file) return res.redirect('back');
            req.files = [req.file];
        }

        const conference = await Conference.findByIdAndUpdate(
            conferenceId, 
            { $inc: { paperCount: 1 } }, 
            { new: true }
        );

        const fileData = req.files.map(f => ({
            filename: f.originalname,
            path: `/uploads/papers/${f.filename}`
        }));

        const paper = new Paper({
            conference: conferenceId,
            author: req.user._id,
            paperId: conference.paperCount,
            title,
            abstract,
            coAuthors,
            track,
            files: fileData,
            status: 'SUBMITTED'
        });

        await paper.save();

        const isMember = conference.team.some(m => m.user.equals(req.user._id));
        if (!isMember) {
            conference.team.push({ user: req.user._id, role: 'AUTHOR' }); 
            await conference.save();
        }

        res.redirect(`/conferences/${conferenceId}/papers?success=Paper Submitted`);

    } catch (e) {
        console.log(e);
        res.redirect('back');
    }
};

// 4. Download Paper
module.exports.downloadPaper = async (req, res) => {
    try {
        const paper = await Paper.findById(req.params.paperId);
        if(paper.files && paper.files.length > 0) {
             res.download('./public' + paper.files[0].path, paper.files[0].filename);
        } else if (paper.filePath) {
             res.download('./public' + paper.filePath, paper.originalName);
        } else {
            res.send("File not found");
        }
    } catch(e) {
        res.redirect('back');
    }
};

// ===========================
// 🔴 CHAIR ZONE
// ===========================

// 5. Chair Console
module.exports.renderChairConsole = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id).populate('team.user');
        
        const member = conference.team.find(m => m.user._id.equals(req.user._id));
        const allowedRoles = ['CORE_ORGANIZER', 'REVIEWER', 'SESSION_CHAIR'];
        
        if (!member || !allowedRoles.includes(member.role)) {
            return res.redirect(`/conferences/${req.params.id}/papers?error=Access Denied`);
        }

        const papers = await Paper.find({ conference: conference._id })
            .populate('author')
            .populate('assignedReviewers');

        const availableReviewers = conference.team.filter(m => m.role === 'REVIEWER' || m.role === 'CORE_ORGANIZER');

        res.render('papers/manage', { 
            conference, 
            papers, 
            availableReviewers,
            currentUserRole: member.role 
        });
    } catch (e) {
        console.log(e);
        res.redirect('back');
    }
};

// 6. Assign Reviewer
module.exports.assignReviewer = async (req, res) => {
    try {
        await Paper.findByIdAndUpdate(req.body.paperId, {
            $addToSet: { assignedReviewers: req.body.reviewerId }
        });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Failed" });
    }
};

// 7. AI Generate Review
module.exports.generateAiReview = async (req, res) => {
    try {
        const paper = await Paper.findById(req.body.paperId);
        const abstract = paper.abstract;
        const title = paper.title;

        const prompt = `
            Act as an academic reviewer. Analyze this paper abstract.
            Title: "${title}"
            Abstract: "${abstract}"
            
            Output JSON format only:
            {
                "commentsToAuthor": "Constructive feedback on clarity, novelty, and methodology...",
                "commentsToChair": "Confidential assessment on accept/reject likelihood...",
                "score": 7 
            }
        `;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" }
            })
        });

        const data = await response.json();
        
        if(data.candidates && data.candidates[0].content) {
             const aiResult = JSON.parse(data.candidates[0].content.parts[0].text);
             res.json({ success: true, data: aiResult });
        } else {
             res.status(500).json({ error: "AI Response Error" });
        }

    } catch (e) {
        console.log(e);
        res.status(500).json({ error: "AI Busy" });
    }
};