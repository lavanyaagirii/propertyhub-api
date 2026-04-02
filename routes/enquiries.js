const express   = require('express');
const router    = express.Router();
const Enquiry   = require('../models/Enquiry');
const Property  = require('../models/Property');
const nodemailer = require('nodemailer');
const { protect, adminOnly } = require('../middleware/auth');

// ── EMAIL TRANSPORTER ──
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ────────────────────────────────────────
//  POST /api/enquiries
//  Public — submit a new enquiry
// ────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, message, propertyId, interestedIn, budget, locality, userType, source } = req.body;

    // Basic validation
    if (!name || !phone || !email) {
      return res.status(400).json({ error: 'Name, phone and email are required' });
    }

    // Build enquiry object
    const enquiryData = { name, phone, email, message, userType, source };
    if (propertyId) enquiryData.property = propertyId;
    if (interestedIn) enquiryData.interestedIn = interestedIn;
    if (budget)       enquiryData.budget = budget;
    if (locality)     enquiryData.locality = locality;

    const enquiry = await Enquiry.create(enquiryData);

    // Increment enquiry counter on property
    if (propertyId) {
      await Property.findByIdAndUpdate(propertyId, { $inc: { enquiries: 1 } });
    }

    // ── SEND EMAIL TO ADMIN ──
    let propertyTitle = interestedIn || 'General Enquiry';
    if (propertyId) {
      const prop = await Property.findById(propertyId).select('title');
      if (prop) propertyTitle = prop.title;
    }

    const adminMail = {
      from: `"Property Hub Website" <${process.env.EMAIL_USER}>`,
      to:   process.env.ADMIN_EMAIL,
      subject: `🏠 New Enquiry: ${propertyTitle} — ${name}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#C9A84C;padding:20px 28px;">
            <h2 style="color:#0F0E0B;margin:0;font-size:22px;">New Property Enquiry</h2>
          </div>
          <div style="background:#1A1915;padding:28px;color:#F0EDE6;">
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;width:140px;">Name</td><td style="padding:8px 0;font-size:15px;font-weight:bold;">${name}</td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">Phone</td><td style="padding:8px 0;font-size:15px;"><a href="tel:${phone}" style="color:#C9A84C;">${phone}</a></td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">Email</td><td style="padding:8px 0;font-size:15px;"><a href="mailto:${email}" style="color:#C9A84C;">${email}</a></td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">Property</td><td style="padding:8px 0;font-size:15px;">${propertyTitle}</td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">User Type</td><td style="padding:8px 0;font-size:15px;">${userType || '—'}</td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">Budget</td><td style="padding:8px 0;font-size:15px;">${budget || '—'}</td></tr>
              <tr><td style="padding:8px 0;color:#7A7870;font-size:13px;">Locality</td><td style="padding:8px 0;font-size:15px;">${locality || '—'}</td></tr>
            </table>
            ${message ? `<div style="margin-top:16px;padding:16px;background:#252420;border-radius:6px;font-size:14px;color:#F0EDE6;">${message}</div>` : ''}
            <div style="margin-top:24px;">
              <a href="https://wa.me/${phone?.replace(/[^0-9]/g,'')}" style="background:#25D366;color:white;padding:12px 24px;border-radius:4px;text-decoration:none;font-size:13px;margin-right:10px;">📱 WhatsApp</a>
              <a href="tel:${phone}" style="background:#C9A84C;color:#0F0E0B;padding:12px 24px;border-radius:4px;text-decoration:none;font-size:13px;">📞 Call Now</a>
            </div>
          </div>
          <div style="background:#252420;padding:14px 28px;font-size:11px;color:#7A7870;text-align:center;">
            Property Hub · LBS Marg, Thane West · sales@propertyhub.in
          </div>
        </div>
      `
    };

    // ── AUTO-REPLY TO CLIENT ──
    const clientMail = {
      from: `"Property Hub" <${process.env.EMAIL_USER}>`,
      to:   email,
      subject: `Thank you for your enquiry — Property Hub`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#C9A84C;padding:20px 28px;">
            <h2 style="color:#0F0E0B;margin:0;">Thank You, ${name}!</h2>
          </div>
          <div style="background:#1A1915;padding:28px;color:#F0EDE6;font-size:14px;line-height:1.7;">
            <p>We've received your enquiry about <strong style="color:#C9A84C;">${propertyTitle}</strong> and our team will get back to you within 30 minutes.</p>
            <p style="margin-top:16px;">For immediate assistance, you can also reach us on:</p>
            <p>📞 <a href="tel:+919833636699" style="color:#C9A84C;">+91 98336 36699</a></p>
            <p>💬 <a href="https://wa.me/919833636699" style="color:#C9A84C;">WhatsApp us</a></p>
            <p style="margin-top:24px;color:#7A7870;">— The Property Hub Team<br>LBS Marg, Thane West, Maharashtra 400604</p>
          </div>
        </div>
      `
    };

    // Send emails (don't block response if email fails)
    Promise.all([
      transporter.sendMail(adminMail),
      transporter.sendMail(clientMail)
    ]).catch(err => console.error('Email error:', err.message));

    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully. We will contact you within 30 minutes.',
      enquiryId: enquiry._id
    });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  GET /api/enquiries
//  Admin only — list all enquiries
// ────────────────────────────────────────
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const total = await Enquiry.countDocuments(query);
    const enquiries = await Enquiry
      .find(query)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('property', 'title')
      .populate('assignedTo', 'name');

    res.json({ success: true, total, data: enquiries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  PUT /api/enquiries/:id
//  Admin only — update status or assign
// ────────────────────────────────────────
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!enquiry) return res.status(404).json({ error: 'Enquiry not found' });
    res.json({ success: true, data: enquiry });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
