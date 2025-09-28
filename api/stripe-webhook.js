const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const event = req.body;
        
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
            
            console.log('Donation logged:', logEntry);
        }
        
        res.status(200).json({ received: true });
        
    } catch (error) {
        console.error('Error processing webhook:', error);
        res.status(400).json({ error: 'Webhook processing failed' });
    }
};
