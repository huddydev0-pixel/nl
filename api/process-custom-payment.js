const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');

// Email configuration
const transporter = nodemailer.createTransporter({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Function to send donation receipt email
async function sendDonationReceipt(donationData) {
    try {
        const mailOptions = {
            from: 'Laty\'s Foundation <receipt@latysfoundation.com>',
            to: donationData.donor_email,
            subject: `Thank you for your donation to Laty's Foundation - Receipt #${donationData.donation_id}`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Donation Receipt - Laty's Foundation</title>
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background: #c8102e; color: white; padding: 20px; text-align: center; }
                        .content { padding: 20px; background: #f9f9f9; }
                        .receipt-details { background: white; padding: 20px; margin: 20px 0; border-left: 4px solid #c8102e; }
                        .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
                        .amount { font-size: 24px; font-weight: bold; color: #c8102e; }
                        .message { background: #e8f4f8; padding: 15px; margin: 15px 0; border-radius: 5px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Laty's Foundation</h1>
                            <p>Thank you for your generous donation!</p>
                        </div>
                        
                        <div class="content">
                            <h2>Dear ${donationData.donor_name},</h2>
                            
                            <p>Thank you for your generous donation to Laty's Foundation. Your support helps us continue Noah's legacy and empower young athletes to chase their dreams.</p>
                            
                            <div class="receipt-details">
                                <h3>Donation Receipt</h3>
                                <p><strong>Receipt ID:</strong> ${donationData.donation_id}</p>
                                <p><strong>Date:</strong> ${new Date(donationData.timestamp).toLocaleDateString()}</p>
                                <p><strong>Amount:</strong> <span class="amount">$${donationData.amount.toFixed(2)} CAD</span></p>
                                <p><strong>Payment Method:</strong> Credit Card</p>
                                <p><strong>Transaction ID:</strong> ${donationData.stripe_payment_intent}</p>
                            </div>
                            
                            ${donationData.message ? `
                                <div class="message">
                                    <h4>Your Message:</h4>
                                    <p>"${donationData.message}"</p>
                                </div>
                            ` : ''}
                            
                            <p>As a non-profit organization, your donation supports our mission to honor Noah's legacy and empower young athletes. Please keep this receipt for your records.</p>
                            
                            <p>With gratitude,<br>
                            The Laty's Foundation Team</p>
                        </div>
                        
                        <div class="footer">
                            <p>Laty's Foundation | Honoring a Legacy. Empowering the Future.</p>
                            <p>Contact: contact@latysfoundation.com | (786) 883-5208</p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };
        
        await transporter.sendMail(mailOptions);
        console.log('Donation receipt email sent to:', donationData.donor_email);
    } catch (error) {
        console.error('Error sending donation receipt email:', error);
    }
}

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const data = req.body;
        console.log('Processing custom payment:', data);
        
        // Create payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: data.amount,
            currency: 'cad',
            payment_method: data.payment_method_id,
            confirmation_method: 'manual',
            confirm: true,
            return_url: `https://noahlatimer.vercel.app/stripe-success.html`,
            metadata: {
                first_name: data.first_name,
                last_name: data.last_name,
                email: data.email,
                message: data.message || '',
                donation_type: 'custom'
            }
        });
        
        if (paymentIntent.status === 'succeeded') {
            const donationId = 'LATY-' + Date.now();
            
            // Log successful donation
            const logEntry = {
                donation_id: donationId,
                timestamp: new Date().toISOString(),
                amount: data.amount / 100,
                stripe_payment_intent: paymentIntent.id,
                donor_name: data.first_name + ' ' + data.last_name,
                donor_email: data.email,
                message: data.message || '',
                status: 'success'
            };
            
            console.log('Custom donation logged:', logEntry);
            
            // Send email receipt
            sendDonationReceipt(logEntry);
            
            res.status(200).json({
                success: true,
                donation_id: donationId,
                payment_intent_id: paymentIntent.id,
                amount: data.amount / 100
            });
        } else if (paymentIntent.status === 'requires_action') {
            res.status(200).json({
                success: false,
                error: 'Payment requires additional authentication',
                requires_action: true,
                payment_intent_id: paymentIntent.id
            });
        } else {
            res.status(400).json({
                success: false,
                error: 'Payment failed'
            });
        }
        
    } catch (error) {
        console.error('Error processing custom payment:', error);
        res.status(500).json({
            success: false,
            error: 'Payment processing failed'
        });
    }
};
