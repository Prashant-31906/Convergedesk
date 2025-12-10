const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
    conference: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conference',
        required: true
    },
    type: {
        type: String,
        required: true, 
        enum: ['PARTICIPANT', 'AUTHOR', 'REVIEWER', 'WINNER', 'COORDINATOR', 'SPEAKER', 'SESSION_CHAIR'],
        default: 'PARTICIPANT'
    },
    backgroundImage: {
        type: String, 
        required: true
    },
    fields: [
        {
            id: String,
            text: String,
            x: { type: Number, default: 421 },
            y: { type: Number, default: 300 },
            fontSize: { type: Number, default: 20 },
            color: { type: String, default: '#000000' },
            align: { type: String, default: 'center' },
            fontFamily: { type: String, default: 'Helvetica' },
            fontWeight: { type: String, default: 'normal' },
            
            // 👇 NEW: Make any field dynamic
            isDynamic: { type: Boolean, default: false },
            csvHeader: { type: String, default: '' } // e.g. "name", "institute", "paper_title"
        }
    ]
}, { timestamps: true });

certificateSchema.index({ conference: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Certificate', certificateSchema);