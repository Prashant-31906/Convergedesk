const mongoose = require('mongoose');

const conferenceSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    startDate: Date,
    endDate: Date,
    venue: String,
    
    // Auto-increment Paper ID Counter
    paperCount: { type: Number, default: 0 },

    // 🔥 Dynamic Tracks (Topics like AI, ML, IoT)
    tracks: [String],

    // Team Management
    team: [
        {
            user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            role: {
                type: String,
                enum: ['CORE_ORGANIZER', 'REVIEWER', 'SESSION_CHAIR', 'VOLUNTEER', 'AUTHOR'],
                default: 'VOLUNTEER'
            }
        }
    ],

    // Ticket Categories for Registration
    tickets: [
        {
            name: { type: String }, 
            price: { type: Number }, 
            currency: { type: String, default: 'INR' },
            description: String
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model('Conference', conferenceSchema);