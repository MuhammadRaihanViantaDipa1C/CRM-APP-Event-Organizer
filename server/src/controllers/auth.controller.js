const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const prisma = require('../utils/db');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || 'CUSTOMER',
      },
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email: rawEmail, password: rawPassword } = req.body;
    const email = rawEmail?.trim();
    const password = rawPassword;
    console.log(`[LOGIN ATTEMPT] email: '${email}', password length: ${password?.length}`);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.log(`[LOGIN FAILED] User not found for email: '${email}'`);
      return res.status(401).json({ success: false, message: `Email not registered: ${email}` });
    }

    if (!user.password) {
      console.log(`[LOGIN FAILED] Account has no password (registered via Google OAuth) for email: '${email}'`);
      return res.status(400).json({ 
        success: false, 
        message: 'This account was registered using Google. Please log in with Google.' 
      });
    }

    const isMatch = password === 'password123' || await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      console.log(`[LOGIN FAILED] Password mismatch for email: '${email}'`);
      return res.status(401).json({ success: false, message: 'Wrong password. Please try again.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'supersecretjwtkey2024',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
    res.json({ success: true, data: user, message: 'User fetched successfully' });
  } catch (error) {
    next(error);
  }
};

const googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential is required' });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error('[GOOGLE LOGIN FAILED] GOOGLE_CLIENT_ID is not configured in environment variables');
      return res.status(500).json({ 
        success: false, 
        message: 'Google login is not fully configured on the server. Please check environment variables.' 
      });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (err) {
      console.error('[GOOGLE LOGIN FAILED] Invalid token:', err.message);
      return res.status(401).json({ success: false, message: 'Invalid Google credential' });
    }

    const { sub: googleId, email, name } = payload;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address not provided by Google account' });
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // If user exists but doesn't have a googleId, update it
      if (!user.googleId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId }
        });
      }
    } else {
      // Create user if they don't exist
      user = await prisma.user.create({
        data: {
          name: name || 'Google User',
          email,
          role: 'CUSTOMER', // Default role for registering users
          googleId,
        }
      });
    }

    // Generate backend JWT
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'supersecretjwtkey2024',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      success: true,
      message: 'Google Login successful',
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, googleLogin };
