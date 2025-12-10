const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: [true, 'Username is required'], 
        unique: true 
    },
    email: { 
        type: String, 
        required: [true, 'Email is required'], 
        unique: true 
    },
    password: { 
        type: String, 
        required: [true, 'Password is required'] 
    },
    fullName: String,
    affiliation: String,
    phone: String,
}, { timestamps: true });

// Password Hashing Logic
userSchema.pre('save', async function(next) {
    // Agar password change nahi hua to hash mat karo
    if (!this.isModified('password')) return next();
    
    // Hash karo (12 rounds salt)
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Compare Password Logic
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);