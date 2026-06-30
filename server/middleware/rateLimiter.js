import rateLimit from 'express-rate-limit';

export const issueSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 report submissions per windowMs
  message: { error: 'Rate limit exceeded: Too many issue reports submitted from this IP. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

export const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Limit each IP to 30 verifications per windowMs
  message: { error: 'Rate limit exceeded: Too many verifications submitted in a short period.' },
  standardHeaders: true,
  legacyHeaders: false
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many authentication attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false
});
