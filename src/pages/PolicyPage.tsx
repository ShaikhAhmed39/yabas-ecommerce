import { useStoreConfig } from '@/lib/storeConfig';
import { fillPolicyTokens } from '@/lib/policies';
import { useSeo } from '@/lib/seo';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const policies = {
  '/privacy-policy': {
    title: 'Privacy Policy', eyebrow: 'Your privacy matters', updated: '[EFFECTIVE DATE]', sections: [
      ['1. Who we are', "This website is run by [LEGAL BUSINESS NAME], [BUSINESS ADDRESS] (GSTIN [GSTIN]). We decide why and how your personal data is used, so under India's data protection law we are the “data fiduciary”. Privacy questions: [SUPPORT EMAIL] or [SUPPORT PHONE]."],
      ['2. What we collect and why', "• Account: your name, e-mail, phone number and password (the password is kept securely by our login provider; we cannot see it). Used to create your account and sign you in.\n• Delivery: name, phone, address and PIN code. Used to deliver your order and shared with the courier.\n• Order and payment: items, amounts, payment status and payment reference. Used to confirm and deliver your order, issue invoices and send refunds. We never see or store your card number, UPI PIN, OTP or net-banking login. The payment provider handles those.\n• Returns and support: your messages and any photos you upload with a return request. Used only to review and settle your request.\n• Reviews: if you write a review, your rating, words, photos and your first name with last initial are shown on the product page after we approve it.\n• “Notify me” requests: your e-mail address, used to tell you once when a sold-out piece is back.\n• Technical: basic device and security information that our hosting provider processes to keep the website running and safe."],
      ['3. How we use it', "We use your data only for the purposes above. We do not sell your data. We send only order, delivery, return and account messages, and a “Notify me” message if you asked for it. If we ever start offers by e-mail or WhatsApp, we will ask your permission first, and you can say stop at any time."],
      ['4. Who we share it with', "Only what each one needs to do its job:\n• Payment: Razorpay, to take your payment and process refunds.\n• Delivery: our courier booking partner and the courier company that delivers your parcel (they receive your name, phone and address).\n• Website systems: Supabase (database and login), Cloudflare (website hosting, speed and security) and Resend (order e-mails).\n• Sign-in: if you choose \"Continue with Google\", Google tells us your name and e-mail address. We never receive your Google password.\n• Our own team: order alerts on the owners' phones (order number, amount and first name only).\n• Authorities, where the law requires it.\nThese providers act on our instructions and may not use your data for their own marketing."],
      ['5. Where your data is kept', "Our database is hosted in Mumbai, India. Some providers, such as our e-mail service and website delivery network, may handle data on servers outside India. We share only what is needed and use providers with security safeguards."],
      ['6. How long we keep it', "• Order, invoice and payment records: for as long as tax and accounting laws require.\n• Account details and saved addresses: while your account is open. We delete them when you ask, except records we must keep by law.\n• Return photos and support messages: as long as needed to settle the request and any dispute, and not used for anything else.\n• Reviews you published: until you ask us to remove them."],
      ['7. How we protect it', "We use encrypted connections (HTTPS), keep access to orders limited to authorised staff, and use secure, well-known providers. No online system can be completely safe. If a personal data breach affects you, we will tell you and the Data Protection Board of India as the law requires."],
      ['8. Your rights', "You can ask us to: show you the personal data we hold about you; correct, complete or update it; erase it; stop using it where you gave consent (withdraw consent); or answer a complaint. You can also name another person to exercise these rights for you if you die or cannot act yourself.\nHow: write to our grievance officer at [GRIEVANCE EMAIL] or call [GRIEVANCE PHONE], with your order number or account e-mail so we can confirm it is you. We acknowledge within 48 hours and answer within 30 days. If you are not satisfied, you can complain to the Data Protection Board of India."],
      ['9. Children', "Our store is for adults. You must be 18 or older to create an account or place an order. We do not knowingly collect children's data. If you think a child has given us data, tell us and we will delete it."],
      ['10. Cookies and browser storage', "We use only essential browser storage: to keep you signed in, remember your cart and wishlist, and make pages load faster. We do not use advertising cookies. If you tap Accept on our cookie notice, we also use Google Analytics 4 to count visits: which pages and pieces are viewed, what is added to the cart, whether an order was completed (order number and amount only), and your device type and approximate city. It never receives your name, phone number, e-mail or address. Google Analytics sets cookies named _ga and _ga_*. If you tap Decline, nothing is sent to Google. You can change your choice any time with “Cookie choices” at the bottom of the website, or by clearing your browser data. Google may process this data on servers outside India under its own privacy terms. The store map on our home page is shown by Google Maps, which may set its own cookies. Links to other websites are covered by their own policies."],
      ['11. Changes and contact', "When we change this policy we update the date above, and ask you to accept the new version at checkout if the change matters to you. Questions: [SUPPORT EMAIL] or [SUPPORT PHONE]."]
    ]
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions', eyebrow: 'Using our store', updated: '[EFFECTIVE DATE]', sections: [
      ['1. About these terms', "These terms apply to your use of this website and to orders placed on it. The seller is [LEGAL BUSINESS NAME], [BUSINESS ADDRESS], GSTIN [GSTIN]. By creating an account or placing an order you agree to these terms, our Privacy Policy and the other policies linked in the footer."],
      ['2. Who can buy', "You must be 18 or older, and give us correct name, phone and delivery details. We deliver to serviceable addresses in India."],
      ['3. Our products', "We sell imitation jewellery with a gold-plated finish (such as 1-gram gold). It is not solid gold or silver. Each listing shows the material, finish, size and care details we have for that piece. Photos can look slightly different on your screen. We do not claim a piece is waterproof, hypoallergenic or anti-tarnish unless that piece's listing says so. See Jewellery Care for how to look after it."],
      ['4. Prices and charges', "Prices are in Indian rupees. The delivery fee and any other charge are shown before you pay: [SHIPPING RULE] If we find a clear pricing mistake after you order, we will contact you, and you can choose to continue at the correct price or cancel for a full refund."],
      ['5. Orders and payment', "We accept prepaid online payment only, through Razorpay, using the options shown at checkout. Cash on Delivery is not available. An order is confirmed when your payment is verified and the piece is in stock. If money was deducted but you got no confirmation, contact us with your payment reference. Never share an OTP, UPI PIN or banking password with anyone, including us."],
      ['6. Delivery, cancellation, returns and refunds', "These are covered in our Shipping & Delivery, Cancellation and Return & Refund policies. Nothing in these terms removes rights the law gives you."],
      ['7. Reviews', "Only customers whose order has been delivered can review a piece. We read each review before it appears. We do not change your rating or words, but we may decline reviews that are abusive, off-topic or contain personal details. By posting a review you allow us to show it, with your first name and last initial and any photos, on this website."],
      ['8. Our fair-shopping promise', "We do not use fake countdown timers, invented “people viewing” or “sold” numbers, made-up ratings, pre-ticked boxes or hidden charges. “Only a few left” messages show our real stock."],
      ['9. Your account and use of the website', "Keep your login private and tell us if you suspect someone else used it. Do not misuse the website, interfere with its security, post unlawful content or try to reach another person's account."],
      ['10. Our responsibility', "To the extent the law allows, our responsibility for any order is limited to the amount you paid for it. This does not limit your rights under the Consumer Protection Act, 2019 or any other law."],
      ['11. Law and complaints', "These terms follow the laws of India. Please first send any complaint to our grievance officer (see Contact & Grievance) so we can fix it. This does not affect your right to complain to a consumer forum where you live or work. For other disputes, the courts at Thane, Maharashtra have jurisdiction."],
      ['12. Contact', "[SUPPORT EMAIL], [SUPPORT PHONE], [DAYS AND HOURS]."]
    ]
  },
  '/return-refund-policy': {
    title: 'Return & Refund Policy', eyebrow: 'Shopping with confidence', updated: '[EFFECTIVE DATE]', sections: [
      ['1. Return window', "You can request a return within 7 calendar days after your order is delivered."],
      ['2. What can be returned', "Pieces that are unused and in their original packaging, and pieces that arrive damaged, faulty, wrong, or clearly different from their listing."],
      ['3. How to start a return', "Sign in, open My Orders, choose the piece and tap Request return. Choose the reason and add clear photos of the piece and its packaging. You can also write to [SUPPORT EMAIL] or call [SUPPORT PHONE] with your order number. Please do not send the piece back yourself before we approve the request."],
      ['4. Pickup and return shipping cost', "If we approve your return, we arrange a courier pickup from your delivery address. You pay nothing for return shipping on an approved return. Please pack the piece with its box, tags and any accessories."],
      ['5. Checking the piece', "When the piece reaches us, we check that it is in the condition described in your request. If it passes, we approve your refund. If it does not, we tell you why and what we can do next."],
      ['6. Refund', "Refunds go back to the payment method you used, so you do not need to share any bank details. After the check passes, we start your refund within 3–5 working days. Your bank or payment provider may take a few more days to show it."],
      ['7. What we cannot accept', "Pieces that show use or damage caused after delivery, pieces with missing parts, and requests made after the 7-day window. Your legal rights for faulty or wrongly described goods always remain."],
      ['8. Exchanges and warranty', "We do not offer exchanges at the moment. You can return a piece and place a new order. Our imitation jewellery does not come with a separate manufacturer warranty or guarantee. This does not affect your legal rights."],
      ['9. Need help?', "[SUPPORT EMAIL] · [SUPPORT PHONE] · [DAYS AND HOURS]. Never send payment PINs or passwords."]
    ]
  },
  '/shipping-policy': {
    title: 'Shipping & Delivery', eyebrow: 'Delivery information', updated: '[EFFECTIVE DATE]', sections: [
      ['1. Where we deliver', "We deliver to serviceable PIN codes across India. Enter your PIN code on any product page to check."],
      ['2. How long it takes', "We pack your order within [PROCESSING TIME] working days. After dispatch, delivery usually takes [DELIVERY ESTIMATE] working days, depending on your location and the courier. After you check your PIN code, the product page shows a likely arrival date. It is an estimate, not a guarantee."],
      ['3. Delivery charges', "[SHIPPING RULE] The fee is shown before you pay."],
      ['4. Payment', "Orders are prepaid online. Cash on Delivery is not available."],
      ['5. Tracking', "When your parcel ships, we send you the tracking details. You can also follow it in My Orders or on the Track Order page. Please make sure your address and phone number are correct, as the courier may call you."],
      ['6. Damaged, missing or late parcels', "If a parcel arrives damaged, does not arrive within the estimated time, or something is missing, write to [SUPPORT EMAIL] or call [SUPPORT PHONE] with your order number and photos if you have them. We will check with the courier and sort it out. For damaged or wrong pieces, please tell us within 7 days of delivery."],
      ['7. Contact', "[SUPPORT EMAIL] · [SUPPORT PHONE] · [DAYS AND HOURS]."]
    ]
  },
  '/cancellation-policy': {
    title: 'Cancellation Policy', eyebrow: 'Changes to your order', updated: '[EFFECTIVE DATE]', sections: [
      ['1. Cancelling your order', "You can cancel yourself in My Orders (tap Cancel order) any time before the courier picks up your parcel. Once it has been picked up it can no longer be cancelled, but you can return it under our Return & Refund Policy after it arrives."],
      ['2. Your refund', "A cancelled prepaid order is refunded in full to the payment method you used. We start the refund as soon as the order is cancelled. Your bank or payment provider may take a few working days to show it."],
      ['3. If we cancel', "We may have to cancel an order if a piece is out of stock, we cannot deliver to your address, there was a clear pricing or system error, or we suspect fraud. We will tell you and refund the full amount you paid."],
      ['4. Payment failed or pending', "A payment is not treated as paid until it is verified. If money was deducted but you got no order confirmation, write to [SUPPORT EMAIL] or call [SUPPORT PHONE] with your payment reference. Never share OTPs, PINs or passwords."]
    ]
  },
  '/jewellery-care': {
    title: 'Jewellery Product Disclosure & Care', eyebrow: 'Know your jewellery', updated: '[EFFECTIVE DATE]', sections: [
      ['1. What you are buying', "Our pieces are imitation jewellery with a gold-plated finish (for example 1-gram gold). They are not solid gold or silver, and we do not claim BIS hallmarking or precious-metal content. Each listing shows the material, finish, size and other details we have for that piece."],
      ['2. Caring for your jewellery', "Keep it dry and away from direct sunlight. Avoid perfume, cosmetics, detergent, chlorine and other chemicals. Remove it before bathing, swimming or exercising. Wipe gently with a soft, dry cloth and store each piece separately in its box or pouch."],
      ['3. Colour and finish', "Lighting and screen settings can make a piece look slightly different from its photo. Plating can wear over time, especially with sweat, water and chemicals. We do not claim any piece is waterproof, hypoallergenic, nickel-free or anti-tarnish unless its listing says so."],
      ['4. Questions about a piece', "Ask before you buy: [SUPPORT EMAIL] or [SUPPORT PHONE]."]
    ]
  },
  '/contact-grievance': {
    title: 'Contact & Grievance', eyebrow: 'We are here to help', updated: '[EFFECTIVE DATE]', sections: [
      ['1. Seller details', "Brand: Yaba's Jewellery. Legal seller name: [LEGAL BUSINESS NAME]. Address: [FULL BUSINESS ADDRESS]. Website: [WEBSITE URL]. GSTIN: [GSTIN]."],
      ['2. Customer care', "E-mail: [SUPPORT EMAIL]. Phone: [SUPPORT PHONE]. Hours: [DAYS AND HOURS]."],
      ['3. Grievance officer', "Name: [FULL NAME AND DESIGNATION]. E-mail: [GRIEVANCE EMAIL]. Phone: [GRIEVANCE PHONE]. Address: [ADDRESS]."],
      ['4. How we handle a complaint', "Write to the grievance officer with your order number and what went wrong. Please do not include passwords, OTPs or UPI PINs. We acknowledge your complaint within 48 hours, send you a copy of it as we recorded it, and aim to settle it within one month."],
      ['5. Still not resolved?', "You can contact the National Consumer Helpline (toll-free 1915, or consumerhelpline.gov.in). For a complaint about how your personal data was handled, you can approach the Data Protection Board of India."],
      ['6. Privacy requests', "To see, correct or delete your personal data, or to withdraw consent, write to the grievance officer above. See our Privacy Policy for details."]
    ]
  }
};

export function isPolicyPath(pathname: string) {
  return Object.prototype.hasOwnProperty.call(policies, pathname.replace(/\/$/, '') || '/');
}

export function PolicyPage() {
  const { config } = useStoreConfig();
  const fill = (t: string) => fillPolicyTokens(t, config);
  const path = window.location.pathname.replace(/\/$/, '') || '/privacy-policy';
  const policy = policies[path as keyof typeof policies] ?? policies['/privacy-policy'];
  useSeo({ title: policy.title, description: `${policy.title} of Yaba's Imitation & Jewellery, Mumbai.`, path });
  // Back goes to the page the customer came from; opened directly (no history), it goes to the home page.
  const goBack = (e: React.MouseEvent) => {
    let sameSite = false;
    try { sameSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch { /* ignore */ }
    if (sameSite && window.history.length > 1) { e.preventDefault(); window.history.back(); }
  };
  return (
    <div className="min-h-screen bg-cream-100 text-onyx-300">
      <header className="border-b border-gold-400/25 bg-cream-100/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3" aria-label="Back to Yaba's Jewellery home">
            <img src="/yabas_logo.png" alt="Yaba's Jewellery" className="h-10 w-10 rounded-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            <span className="font-display text-lg font-bold">Yaba's <span className="text-gold-400">Jewellery</span></span>
          </a>
          <a href="/" onClick={goBack} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-onyx-300 transition hover:text-gold-400"><ArrowLeft size={16} /> Back to store</a>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="mb-8 rounded-2xl border border-gold-400/25 bg-white/70 p-6 sm:p-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-500"><ShieldCheck size={16} /> {policy.eyebrow}</div>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-5xl">{policy.title}</h1>
          <p className="mt-4 text-sm text-onyx-300/65">Effective / last updated: {fill(policy.updated)}</p>
        </div>
        <article className="space-y-5">
          {policy.sections.map(([heading, body]) => (
            <section key={heading} className="rounded-xl border border-onyx-300/10 bg-white/65 p-5 sm:p-7">
              <h2 className="font-serif text-lg font-semibold sm:text-xl">{fill(heading)}</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-onyx-300/80 sm:text-base">{fill(body)}</p>
            </section>
          ))}
        </article>
        <div className="mt-8 rounded-xl bg-onyx-300 p-5 text-sm leading-6 text-cream-100/80 sm:p-6">
          <strong className="text-cream-100">Need help?</strong> Contact {fillPolicyTokens('[SUPPORT EMAIL]', config) === '[SUPPORT EMAIL]' ? '' : fillPolicyTokens('[SUPPORT EMAIL]', config) + ' or '}{fillPolicyTokens('[SUPPORT PHONE]', config)}.
        </div>
        <nav aria-label="Other policies" className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {Object.entries(policies).filter(([url]) => url !== path).map(([url, item]) => <a key={url} href={url} className="inline-flex min-h-11 items-center text-onyx-300/70 underline decoration-gold-400/60 underline-offset-4 hover:text-gold-500">{item.title}</a>)}
        </nav>
      </main>
      <footer className="border-t border-gold-400/20 px-4 py-6 text-center text-xs text-onyx-300/60">© {new Date().getFullYear()} Yaba's Jewellery · Crafted with love in Mumbai</footer>
    </div>
  );
}
