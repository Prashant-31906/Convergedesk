const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema({
    conference: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // CMT Style ID
    paperId: { type: Number, required: true }, // e.g. 101, 102
    
    title: { type: String, required: true },
    abstract: { type: String, required: true },
    coAuthors: { type: String }, // "Name <email>, Name <email>" format
    
    // Multiple Files
    files: [
        {
            filename: String,
            path: String,
            uploadedAt: { type: Date, default: Date.now }
        }
    ],

    track: { type: String, default: 'General' },
    status: {
        type: String,
        enum: ['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'REVISION_REQ'],
        default: 'SUBMITTED'
    },

    // Review Management
    assignedReviewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    
    // AI & Reviews
    reviews: [{
        reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        score: Number,
        commentsAuthor: String,
        commentsChair: String,
        isAiGenerated: { type: Boolean, default: false }
    }]

}, { timestamps: true });

module.exports = mongoose.model('Paper', paperSchema);