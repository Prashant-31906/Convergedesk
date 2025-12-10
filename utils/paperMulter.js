const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../public/uploads/papers');
if (!fs.existsSync(uploadDir)) { fs.mkdirSync(uploadDir, { recursive: true }); }

const storage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, uploadDir); },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'paper-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// No Size Limit, Allow PDF/Docx
const fileFilter = (req, file, cb) => {
    // Basic check, can be expanded
    if (file.mimetype === 'application/pdf' || file.mimetype.includes('word')) {
        cb(null, true);
    } else {
        cb(new Error('Only PDF/Docx files allowed!'), false);
    }
};

const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB Limit (Enough for thesis)
});

module.exports = upload;