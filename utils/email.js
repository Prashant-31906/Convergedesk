const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail', // Ya SMTP details agar koi aur service hai
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendCertificateEmail = async (toEmail, userName, pdfBuffer, conferenceTitle) => {
    try {
        const mailOptions = {
            from: `"ConvergeDesk" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject: `Certificate of Participation - ${conferenceTitle}`,
            html: `
                <h3>Dear ${userName},</h3>
                <p>Thank you for participating in <strong>${conferenceTitle}</strong>.</p>
                <p>Please find your certificate attached to this email.</p>
                <br>
                <p>Regards,<br>Organizing Team</p>
            `,
            attachments: [
                {
                    filename: `Certificate-${userName.replace(/\s+/g, '_')}.pdf`,
                    content: pdfBuffer, // Direct buffer se attach karenge
                    contentType: 'application/pdf'
                }
            ]
        };

        await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent to ${toEmail}`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to send email to ${toEmail}:`, error);
        return false;
    }
};

module.exports = { sendCertificateEmail };