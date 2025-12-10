const jwt = require('jsonwebtoken');
const User = require('./models/user');

module.exports.isLoggedIn = async (req, res, next) => {
    const token = req.cookies.token;
    if (!token) return res.redirect('/login?error=Please login first');

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallbacksecret');
        const user = await User.findById(decoded.id);
        if (!user) {
            res.clearCookie('token');
            return res.redirect('/login?error=User not found');
        }
        req.user = user;
        res.locals.currentUser = user;
        next();
    } catch (err) {
        res.clearCookie('token');
        return res.redirect('/login?error=Session expired');
    }
};

// 👇 ISKO DHYAN SE DEKHO
module.exports.checkUser = async (req, res, next) => {
    const token = req.cookies.token;
    res.locals.currentUser = null; // Default null

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallbacksecret');
            const user = await User.findById(decoded.id);
            
            if (user) {
                console.log(`✅ checkUser: User found -> ${user.username}`); // Terminal me ye aana chahiye
                res.locals.currentUser = user; // Ye variable EJS me jayega
            } else {
                console.log("❌ checkUser: Token valid but user not found in DB");
                res.locals.currentUser = null;
            }
        } catch (err) {
            console.log("❌ checkUser: Token invalid");
            res.locals.currentUser = null;
        }
    } else {
        console.log("⚠️ checkUser: No token found in cookies");
    }
    next();
};