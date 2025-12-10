const Certificate = require('../models/certificate');
const Conference = require('../models/conference');
const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser'); 
const { sendCertificateEmail } = require('../utils/email'); 

// 1. Show Designer
module.exports.index = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        const type = req.query.type || 'PARTICIPANT';

        let certificate = await Certificate.findOne({ conference: conference._id, type: type });

        // Default field if new
        if (certificate && certificate.fields.length === 0) {
            certificate.fields.push({
                id: 'default_name',
                text: '[Participant Name]',
                x: 0, y: 260, fontSize: 40, color: '#000000', align: 'center', 
                isDynamic: true, csvHeader: 'name', fontFamily: 'Helvetica', fontWeight: 'bold'
            });
            await certificate.save();
        }

        res.render('certificates/designer', { 
            conference, 
            certificate, 
            currentType: type,
            success: req.query.success,
            error: req.query.error
        });
    } catch (e) {
        console.log(e);
        res.redirect('/conferences');
    }
};

// 2. Upload Template
module.exports.uploadTemplate = async (req, res) => {
    const conferenceId = req.params.id;
    const type = req.body.type;

    try {
        if (!req.file) return res.redirect('back');

        let certificate = await Certificate.findOne({ conference: conferenceId, type: type });

        if (!certificate) {
            certificate = new Certificate({
                conference: conferenceId,
                type: type,
                backgroundImage: `/uploads/certificates/${req.file.filename}`,
                fields: [{ 
                    id: 'default_name', text: '[Participant Name]', isDynamic: true, csvHeader: 'name',
                    y: 260, fontSize: 40, align: 'center', fontFamily: 'Helvetica', fontWeight: 'bold'
                }]
            });
        } else {
            certificate.backgroundImage = `/uploads/certificates/${req.file.filename}`;
        }

        await certificate.save();
        res.redirect(`/conferences/${conferenceId}/certificates?type=${type}&success=Background Uploaded`);

    } catch (e) {
        console.log(e);
        res.redirect(`/conferences/${conferenceId}/certificates?error=Upload Failed`);
    }
};

// 3. Save Layout
module.exports.saveLayout = async (req, res) => {
    try {
        const { type, fields } = req.body;
        const conferenceId = req.params.id;

        const certificate = await Certificate.findOne({ conference: conferenceId, type: type });
        if(!certificate) return res.status(404).json({error: "Certificate not found"});

        certificate.fields = fields;
        await certificate.save();

        res.json({ success: true, message: "Design Saved!" });

    } catch (e) {
        console.log(e);
        res.status(500).json({ error: "Server Error" });
    }
};

// 4. Generate Single PDF (Preview)
module.exports.generate = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        const type = req.query.type || 'PARTICIPANT';
        const isPreview = req.query.preview === 'true'; 

        const certificate = await Certificate.findOne({ conference: conference._id, type: type });
        if (!certificate) return res.send('Template not found.');

        // Dummy Data for Preview
        const dummyData = {
            name: req.query.name || (req.user ? req.user.fullName : "Participant Name"),
            institute: "ABC Institute of Technology",
            paper_title: "AI in Healthcare",
            date: new Date().toDateString()
        };

        const doc = new PDFDocument({ layout: 'landscape', size: 'A4', margin: 0 });
        const cleanName = (dummyData.name || "cert").replace(/\s+/g, '_');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=${type}-${cleanName}.pdf`);
        doc.pipe(res);

        // Background
        const imagePath = path.join(__dirname, '../public', certificate.backgroundImage);
        if (fs.existsSync(imagePath)) {
            doc.image(imagePath, 0, 0, { width: 841.89, height: 595.28 });
        }

        const getFont = (family, weight) => {
            if (family === 'Times-Roman') return weight === 'bold' ? 'Times-Bold' : 'Times-Roman';
            if (family === 'Courier') return weight === 'bold' ? 'Courier-Bold' : 'Courier';
            return weight === 'bold' ? 'Helvetica-Bold' : 'Helvetica';
        };

        certificate.fields.forEach(field => {
            let textContent = field.text;

            // Preview replacement logic
            if (!isPreview && field.isDynamic && field.csvHeader) {
                const key = field.csvHeader.toLowerCase();
                // Check if dummyData has this key (e.g. name, institute)
                // If not, try to use the header name itself as a placeholder
                textContent = dummyData[key] || `[${field.csvHeader}]`;
            }

            const fontToUse = getFont(field.fontFamily, field.fontWeight);
            const Y_CORRECTION = 4;
            const xPos = field.align === 'center' ? 0 : field.x;
            
            doc.font(fontToUse)
               .fontSize(field.fontSize)
               .fillColor(field.color)
               .text(textContent, xPos, field.y + Y_CORRECTION, {
                   align: field.align,
                   width: field.align === 'center' ? 841.89 : undefined
               });
        });

        doc.end();

    } catch (e) { console.log(e); res.send("Error generating PDF"); }
};

// --- BULK ENGINE ---

// Helper: Sanitize Text (Removes garbage characters)
const sanitizeText = (text) => {
    if(!text) return "";
    // Removes non-printable ASCII characters to prevent PDFKit garbage
    return text.toString().replace(/[^\x20-\x7E]/g, '').trim();
};

// Helper: Map CSV Row to Certificate Fields
const getMappedText = (field, row) => {
    if (!field.isDynamic || !field.csvHeader) return field.text;

    // Find matching column in CSV (Case Insensitive)
    const csvKeys = Object.keys(row);
    const matchKey = csvKeys.find(k => k.trim().toLowerCase() === field.csvHeader.trim().toLowerCase());

    if (matchKey && row[matchKey]) {
        return sanitizeText(row[matchKey]);
    }
    
    return `[Missing: ${field.csvHeader}]`;
};

// Generate PDF Buffer
const generatePDFBuffer = (certificate, row) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ layout: 'landscape', size: 'A4', margin: 0 });
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
            const pdfData = Buffer.concat(buffers);
            resolve(pdfData);
        });

        const imagePath = path.join(__dirname, '../public', certificate.backgroundImage);
        if (fs.existsSync(imagePath)) {
            doc.image(imagePath, 0, 0, { width: 841.89, height: 595.28 });
        }

        const getFont = (family, weight) => {
            if (family === 'Times-Roman') return weight === 'bold' ? 'Times-Bold' : 'Times-Roman';
            if (family === 'Courier') return weight === 'bold' ? 'Courier-Bold' : 'Courier';
            return weight === 'bold' ? 'Helvetica-Bold' : 'Helvetica';
        };

        certificate.fields.forEach(field => {
            // Get text mapped from CSV row
            const textContent = getMappedText(field, row);

            const fontToUse = getFont(field.fontFamily, field.fontWeight);
            const xPos = field.align === 'center' ? 0 : field.x;
            const Y_CORRECTION = 4;

            doc.font(fontToUse)
               .fontSize(field.fontSize)
               .fillColor(field.color)
               .text(textContent, xPos, field.y + Y_CORRECTION, {
                   align: field.align,
                   width: field.align === 'center' ? 841.89 : undefined
               });
        });
        doc.end();
    });
};

// 5. Bulk Generate & Email Logic
module.exports.bulkGenerate = async (req, res) => {
    const conferenceId = req.params.id;
    const type = req.body.type; 

    if (!req.file) return res.status(400).json({ success: false, message: 'Please upload a CSV file.' });

    try {
        const conference = await Conference.findById(conferenceId);
        const certificate = await Certificate.findOne({ conference: conferenceId, type: type });

        if (!certificate) return res.status(400).json({ success: false, message: 'Please design the certificate template first.' });

        const results = [];
        const filePath = req.file.path;

        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                let successCount = 0;
                let failCount = 0;
                let errorLog = [];

                for (const row of results) {
                    // Find Email Column dynamically
                    const emailKey = Object.keys(row).find(k => k.toLowerCase().includes('email'));
                    const email = emailKey ? row[emailKey] : null;
                    
                    // Find Name Column dynamically (for filename/greeting)
                    const nameKey = Object.keys(row).find(k => k.toLowerCase().includes('name'));
                    const name = nameKey ? row[nameKey] : "Participant";

                    if (email) {
                        try {
                            const pdfBuffer = await generatePDFBuffer(certificate, row); // Pass full row
                            const sent = await sendCertificateEmail(email, name, pdfBuffer, conference.title);
                            
                            if (sent) successCount++;
                            else {
                                failCount++;
                                errorLog.push(`Failed to send to: ${email}`);
                            }
                        } catch (err) {
                            failCount++;
                            errorLog.push(`Error for ${email}: ${err.message}`);
                        }
                    } else {
                        failCount++; // Skip rows without email
                    }
                }

                try { fs.unlinkSync(filePath); } catch(e) {}

                if (successCount > 0) {
                    res.json({ success: true, message: `Sent ${successCount} emails. Failed: ${failCount}`, details: errorLog });
                } else {
                    res.status(500).json({ success: false, message: 'Failed to send. Check Credentials.', details: errorLog });
                }
            });

    } catch (e) {
        console.log(e);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
};