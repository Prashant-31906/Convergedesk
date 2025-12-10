const Conference = require('../models/conference');
const Registration = require('../models/registration');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// 1. Show Public Form
module.exports.renderPublicForm = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        if (!conference) return res.send("Conference not found");
        res.render('registrations/public_form', { conference, keyId: process.env.RAZORPAY_KEY_ID });
    } catch (e) {
        console.log(e);
        res.send("Error loading form");
    }
};

// 2. Init Registration & Payment Order
module.exports.createPublicOrder = async (req, res) => {
    try {
        // Updated Destructuring with new fields
        const { 
            name, email, university, contact, mode, category, location,
            paperId, paperTitle, coAuthors 
        } = req.body;
        
        const conference = await Conference.findById(req.params.id);

        // Pricing Logic
        let price = 500; 
        if (category === 'Research Scholar') price = 1000;
        if (category === 'Academician') price = 1500;
        if (category === 'Industry') price = 2000;
        if (category === 'Listener') price = 500; // Just attending

        const options = {
            amount: price * 100, 
            currency: "INR",
            receipt: `rcpt_${Date.now()}`
        };

        const order = await razorpay.orders.create(options);

        // Create Pending Registration with Paper Details
        const reg = new Registration({
            conference: conference._id,
            name, email, university, contact, mode, category, location,
            paperId, paperTitle, coAuthors,
            amount: price,
            razorpayOrderId: order.id,
            status: 'PENDING'
        });
        await reg.save();

        res.json({ order, key_id: process.env.RAZORPAY_KEY_ID, regId: reg._id });

    } catch (e) {
        console.log(e);
        res.status(500).json({ error: 'Failed to initiate payment' });
    }
};

// 3. Verify Payment
module.exports.verifyPublicPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, regId } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature === razorpay_signature) {
            await Registration.findByIdAndUpdate(regId, {
                status: 'COMPLETED',
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature
            });
            res.json({ success: true, regId });
        } else {
            res.status(400).json({ success: false, message: 'Invalid Signature' });
        }
    } catch (e) {
        res.status(500).json({ success: false });
    }
};

// 4. Download Ticket (Public) - Updated Receipt
module.exports.downloadTicket = async (req, res) => {
    try {
        const reg = await Registration.findById(req.params.regId).populate('conference');
        if (!reg || reg.status !== 'COMPLETED') return res.send("Invalid Ticket");

        const doc = new PDFDocument({ size: 'A4', margin: 50 });
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=Receipt-${reg.paperId || 'Ticket'}.pdf`);
        doc.pipe(res);

        // Header
        doc.fontSize(20).text('Conference Registration Receipt', { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(reg.conference.title, { align: 'center', color: '#2563eb' });
        doc.moveDown();

        doc.moveTo(50, 150).lineTo(550, 150).stroke();
        doc.moveDown();

        // Details
        const startY = 180;
        const addField = (label, value, y) => {
            doc.fontSize(12).fillColor('black').text(label, 50, y, { width: 150 });
            doc.font('Helvetica-Bold').text(value || 'N/A', 200, y);
            doc.font('Helvetica');
        };

        addField('Paper ID:', reg.paperId, startY);
        addField('Primary Author:', reg.name, startY + 25);
        addField('Paper Title:', reg.paperTitle.substring(0, 50) + (reg.paperTitle.length>50?'...':''), startY + 50);
        addField('Category:', reg.category, startY + 75);
        addField('University:', reg.university, startY + 100);
        addField('Transaction ID:', reg.razorpayPaymentId, startY + 125);
        addField('Amount Paid:', `INR ${reg.amount}`, startY + 150);
        addField('Date:', reg.registrationDate.toDateString(), startY + 175);

        doc.rect(450, 180, 80, 80).stroke();
        doc.fontSize(10).text('Paid', 475, 215);

        doc.end();

    } catch (e) {
        res.send("Error generating ticket");
    }
};

// 5. List Registrations (Admin)
module.exports.listRegistrations = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        const registrations = await Registration.find({ 
            conference: conference._id,
            status: 'COMPLETED' 
        }).sort({ registrationDate: -1 });

        res.render('registrations/list', { conference, registrations });
    } catch (e) {
        console.log(e);
        res.redirect('/conferences');
    }
};

// 6. Export Excel (Updated Columns)
module.exports.exportExcel = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        const registrations = await Registration.find({ conference: conference._id, status: 'COMPLETED' });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Registrations');

        worksheet.columns = [
            { header: 'Paper ID', key: 'paperId', width: 15 },
            { header: 'Primary Author', key: 'name', width: 20 },
            { header: 'Co-Authors', key: 'coAuthors', width: 25 },
            { header: 'Paper Title', key: 'paperTitle', width: 30 },
            { header: 'Email', key: 'email', width: 25 },
            { header: 'University', key: 'university', width: 25 },
            { header: 'Category', key: 'category', width: 20 },
            { header: 'Mode', key: 'mode', width: 10 },
            { header: 'Amount', key: 'amount', width: 10 },
            { header: 'Transaction ID', key: 'paymentId', width: 25 },
            { header: 'Date', key: 'date', width: 20 },
        ];

        registrations.forEach(reg => {
            worksheet.addRow({
                paperId: reg.paperId,
                name: reg.name,
                coAuthors: reg.coAuthors,
                paperTitle: reg.paperTitle,
                email: reg.email,
                university: reg.university,
                category: reg.category,
                mode: reg.mode,
                amount: reg.amount,
                paymentId: reg.razorpayPaymentId,
                date: reg.registrationDate.toLocaleString()
            });
        });

        worksheet.getRow(1).font = { bold: true };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=Registrations-${conference.title}.xlsx`);

        await workbook.xlsx.write(res);
        res.end();

    } catch (e) {
        console.log(e);
        res.send("Error exporting excel");
    }
};