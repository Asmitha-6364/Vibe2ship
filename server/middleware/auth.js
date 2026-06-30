import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'community_hero_super_secret_jwt_key_2026';

export function authenticateToken(req, res, next) {
  // Check auth header or cookie
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.split(' ')[1];

  if (!token && req.headers.cookie) {
    const cookies = req.headers.cookie.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});
    token = cookies.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const user = jwt.verify(token, JWT_SECRET);
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ 
        error: `Access denied. Action strictly reserved for ${role.replace('_', ' ')} authority.` 
      });
    }
    next();
  };
}

export { JWT_SECRET };
