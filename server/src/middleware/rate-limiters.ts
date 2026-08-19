import rateLimit from 'express-rate-limit';

function createLimiter(windowMs: number, limit: number) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) => response.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } })
  });
}

export const bookingLimiter = createLimiter(15 * 60 * 1000, 10);
export const trackingLimiter = createLimiter(15 * 60 * 1000, 30);
export const negotiationLimiter = createLimiter(15 * 60 * 1000, 15);
export const contactLimiter = createLimiter(15 * 60 * 1000, 8);
