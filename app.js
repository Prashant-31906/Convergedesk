require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const engine = require('ejs-mate');
const cookieParser = require('cookie-parser');
const { checkUser } = require('./middleware'); // Import

// Routes
const authRoutes = require('./routes/auth');
const conferenceRoutes = require('./routes/conferences');
const certificateRoutes = require('./routes/certificates');
const registrationRoutes = require('./routes/registrations');
const paperRoutes = require('./routes/papers');

const app = express();

// Database
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/convergedesk')
    .then(() => console.log('✅ Database Connected'))
    .catch(err => console.log('❌ DB Error:', err));

app.engine('ejs', engine);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser()); // Cookie parser pehle

// 🔥 CRITICAL: checkUser route se pehle aana chahiye
app.use(checkUser); 

// Debug Middleware (Terminal me dikhega ki current request me user hai ya nahi)
app.use((req, res, next) => {
    // console.log("Current User in Locals:", res.locals.currentUser ? res.locals.currentUser.username : "Guest");
    next();
});

// Routes
app.use('/', authRoutes);
app.use('/conferences', conferenceRoutes);
app.use('/conferences/:id/certificates', certificateRoutes);
app.use('/conferences/:id', registrationRoutes); // Note path structure
app.use('/conferences/:id/papers', paperRoutes);

app.get('/', (req, res) => {
    if (res.locals.currentUser) {
        return res.redirect('/conferences');
    }
    res.render('home');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});