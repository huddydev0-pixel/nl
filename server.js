const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');

const port = 8000;

// Email configuration
const transporter = nodemailer.createTransport({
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

// MIME types for different file extensions
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.woff': 'application/font-woff',
    '.ttf': 'application/font-ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.otf': 'application/font-otf',
    '.wasm': 'application/wasm'
};

const server = http.createServer((req, res) => {
    console.log(`${req.method} ${req.url}`);

    // Parse URL
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // Handle Stripe Checkout Session creation
    if (pathname === '/create-stripe-session' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', async () => {
            try {
                const data = JSON.parse(body);
                console.log('Creating Stripe session for amount:', data.amount);
                
                const session = await stripe.checkout.sessions.create({
                    payment_method_types: ['card'],
                    line_items: [{
                        price_data: {
                            currency: 'cad',
                            product_data: {
                                name: 'Laty\'s Foundation Donation',
                                description: 'Supporting young athletes in their dreams',
                            },
                            unit_amount: data.amount,
                        },
                        quantity: 1,
                    }],
                    mode: 'payment',
                    success_url: `https://noahlatimer.vercel.app/stripe-success.html?session_id={CHECKOUT_SESSION_ID}`,
                    cancel_url: `https://noahlatimer.vercel.app/custom-donate.html`,
                    metadata: {
                        donation_type: 'general',
                        foundation: 'latys'
                    }
                });
                
                res.writeHead(200, {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'POST',
                    'Access-Control-Allow-Headers': 'Content-Type'
                });
                res.end(JSON.stringify({ id: session.id }));
                
            } catch (error) {
                console.error('Error creating Stripe session:', error);
                res.writeHead(500, {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end(JSON.stringify({ success: false, error: 'Failed to create checkout session' }));
            }
        });
        return;
    }

    // Handle custom payment processing
    if (pathname === '/process-custom-payment' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', async () => {
            try {
                const data = JSON.parse(body);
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
                    
                    fs.appendFileSync('donations.log', JSON.stringify(logEntry) + '\n');
                    console.log('Custom donation logged:', logEntry);
                    
                    // Send email receipt
                    sendDonationReceipt(logEntry);
                    
                    res.writeHead(200, {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Methods': 'POST',
                        'Access-Control-Allow-Headers': 'Content-Type'
                    });
                    res.end(JSON.stringify({
                        success: true,
                        donation_id: donationId,
                        payment_intent_id: paymentIntent.id,
                        amount: data.amount / 100
                    }));
                } else if (paymentIntent.status === 'requires_action') {
                    res.writeHead(200, {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    });
                    res.end(JSON.stringify({
                        success: false,
                        error: 'Payment requires additional authentication',
                        requires_action: true,
                        payment_intent_id: paymentIntent.id
                    }));
                } else {
                    res.writeHead(400, {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    });
                    res.end(JSON.stringify({
                        success: false,
                        error: 'Payment failed'
                    }));
                }
                
            } catch (error) {
                console.error('Error processing custom payment:', error);
                res.writeHead(500, {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end(JSON.stringify({
                    success: false,
                    error: 'Payment processing failed'
                }));
            }
        });
        return;
    }

    // Handle Stripe webhook for successful payments
    if (pathname === '/stripe-webhook' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', async () => {
            try {
                const event = JSON.parse(body);
                
                if (event.type === 'checkout.session.completed') {
                    const session = event.data.object;
                    const donationId = 'LATY-' + Date.now();
                    
                    // Log successful donation
                    const logEntry = {
                        donation_id: donationId,
                        timestamp: new Date().toISOString(),
                        amount: session.amount_total / 100,
                        stripe_session_id: session.id,
                        stripe_payment_intent: session.payment_intent,
                        customer_email: session.customer_details?.email,
                        status: 'success'
                    };
                    
                    fs.appendFileSync('donations.log', JSON.stringify(logEntry) + '\n');
                    console.log('Donation logged:', logEntry);
                }
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ received: true }));
                
            } catch (error) {
                console.error('Error processing webhook:', error);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Webhook processing failed' }));
            }
        });
        return;
    }


    // Serve static files
    let filePath = pathname === '/' ? '/index.html' : pathname;
    filePath = path.join(__dirname, filePath);
    
    const extname = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end(`
                    <html>
                        <head><title>404 Not Found</title></head>
                        <body>
                            <h1>404 - File Not Found</h1>
                            <p>The requested file ${pathname} was not found.</p>
                            <a href="/">Go to Homepage</a>
                        </body>
                    </html>
                `);
            } else {
                res.writeHead(500);
                res.end(`Server Error: ${error.code}`);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/`);
    console.log('Press Ctrl+C to stop the server');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down server...');
    server.close(() => {
        console.log('Server stopped.');
        process.exit(0);
    });
});
