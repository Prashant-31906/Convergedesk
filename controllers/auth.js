const User = require('../models/user');
const jwt = require('jsonwebtoken');

// Token function
const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallbacksecret', {
        expiresIn: '1d'
    });
};

module.exports.renderRegister = (req, res) => {
    res.render('auth/register', { error: null });
};

module.exports.register = async (req, res) => {
    console.log("👉 Registering User:", req.body.username); 

    try {
        const { email, username, password, fullName, affiliation, phone } = req.body;
        
        // 1. Check Duplicate
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            console.log("❌ User already exists");
            return res.render('auth/register', { error: 'Email or Username already taken!' });
        }

        // 2. Create User
        const user = await User.create({ email, username, password, fullName, affiliation, phone });
        
        // 3. Cookie Set
        const token = createToken(user._id);
        
        // ⚠️ Change: Removed 'secure: true' and simplified options to ensure it works on localhost
        res.cookie('token', token, { 
            httpOnly: true, 
            maxAge: 7 * 24 * 60 * 60 * 1000  //<-- Isko comment kiya hai safety ke liye
        });
        
        console.log("✅ Success! Redirecting to /conferences");
        return res.redirect('/conferences');

    } catch (err) {
        console.error("❌ Error:", err);
        // Error user ko dikhao page par
        return res.render('auth/register', { error: err.message });
    }
};

module.exports.renderLogin = (req, res) => {
    const error = req.query.error ? req.query.error : null;
    res.render('auth/login', { error });
};

module.exports.login = async (req, res) => {
    console.log("👉 Logging in:", req.body.username);

    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });

        if (!user) {
            console.log("❌ User not found");
            return res.render('auth/login', { error: 'User not found. Please register first.' });
        }

        // 🛡️ CRASH FIX: Check if user has password field (Handles old Passport users)
        if (!user.password) {
            console.log("❌ Legacy user found (No password field)");
            // Optional: You can delete this user manually from DB to reuse the username
            return res.render('auth/login', { error: 'Old account format detected. Please Register with a NEW username.' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            console.log("❌ Wrong Password");
            return res.render('auth/login', { error: 'Incorrect Password!' });
        }

        const token = createToken(user._id);
        
        res.cookie('token', token, { 
            httpOnly: true 
        });

        console.log("✅ Logged in. Redirecting...");
        res.redirect('/conferences');

    } catch (err) {
        console.error("❌ Login Error:", err);
        res.render('auth/login', { error: 'Server Error. Try again.' });
    }
};

module.exports.logout = (req, res) => {
    res.clearCookie('token');
    res.redirect('/');
};