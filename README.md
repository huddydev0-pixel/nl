# Noah Latimer Foundation Website

## SEO Optimized for:
- Noah Latimer Foundation
- Noah Latimer death
- PEI fire
- Hugh Latimer
- Prince Edward Island
- Young athletes
- Hockey scholarships
- Memorial foundation

## Deployment to Netlify

### 1. Environment Variables
Set these in Netlify dashboard under Site Settings > Environment Variables:

- `STRIPE_SECRET_KEY` - Your Stripe secret key
- `EMAIL_USER` - Gmail address for sending emails
- `EMAIL_PASSWORD` - Gmail app password

### 2. Deploy Steps
1. Connect your GitHub repository to Netlify
2. Set build command: `npm install`
3. Set publish directory: `.` (root)
4. Add environment variables
5. Deploy

### 3. Custom Domain Setup
- **Primary Domain:** `noahlatimer.vercel.app`
- Add custom domain in Netlify dashboard
- Update DNS settings with your domain provider

## SEO Features
- ✅ Meta tags optimized for target keywords
- ✅ Open Graph and Twitter cards
- ✅ Structured data (JSON-LD)
- ✅ XML sitemap
- ✅ Robots.txt
- ✅ Canonical URLs
- ✅ Mobile-first responsive design
- ✅ Fast loading with CDN
- ✅ Security headers

## Local Development
```bash
npm install
node server.js
```

## Features
- Stripe payment processing
- Email receipts
- Responsive design
- Mobile optimized
- SEO optimized
- Security headers
- Performance optimized
