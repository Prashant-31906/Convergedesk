const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
    conference: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conference',
        required: true
    },
    // Paper Details (New)
    paperId: { type: String, default: 'N/A' }, // CMT Paper ID
    paperTitle: { type: String, default: 'N/A' },
    
    // Author Details
    name: { type: String, required: true }, // Primary Author
    coAuthors: { type: String, default: '' }, // Comma separated names
    
    email: { type: String, required: true },
    university: { type: String, required: true },
    contact: { type: String, required: true },
    location: { type: String, required: true },
    
    mode: { 
        type: String, 
        enum: ['Online', 'Offline'],
        required: true 
    },
    
    category: { 
        type: String, 
        enum: ['Student (UG/PG)', 'Research Scholar', 'Academician', 'Industry', 'Listener'],
        required: true 
    },

    // Payment Details
    amount: Number,
    currency: { type: String, default: 'INR' },
    status: {
        type: String,
        enum: ['PENDING', 'COMPLETED', 'FAILED'],
        default: 'PENDING'
    },
    
    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,

    registrationDate: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('Registration', registrationSchema);