const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    paper: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Paper'
    },
    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    
    // Assessment
    novelty: { type: Number, min: 1, max: 5 }, // 1-5 Stars
    clarity: { type: Number, min: 1, max: 5 },
    relevance: { type: Number, min: 1, max: 5 },
    
    overallScore: { type: Number }, // Average
    
    commentsToAuthor: String,
    confidentialComments: String, // Only for Chair

    recommendation: {
        type: String,
        enum: ['STRONG_ACCEPT', 'ACCEPT', 'WEAK_ACCEPT', 'REJECT'],
        default: 'WEAK_ACCEPT'
    }
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);