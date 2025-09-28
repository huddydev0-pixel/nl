const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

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
        
        res.status(200).json({ id: session.id });
        
    } catch (error) {
        console.error('Error creating Stripe session:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to create checkout session' 
        });
    }
};
