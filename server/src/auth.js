import jwt from "jsonwebtoken";

export function signToken({ user, jwtSecret }) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, name: user.name },
    jwtSecret,
    { expiresIn: "7d" }
  );
}

export function getBearerToken(req) {
  const h = req.headers.authorization || "";
  const [type, token] = h.split(" ");
  if (type?.toLowerCase() !== "bearer") return null;
  return token || null;
}

export function requireAuth({ jwtSecret }) {
  return (req, res, next) => {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ error: "Missing Authorization Bearer token" });
    try {
      const payload = jwt.verify(token, jwtSecret);
      req.auth = payload;
      next();
    } catch {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  };
}

export function optionalAuth({ jwtSecret }) {
  return (req, _res, next) => {
    const token = getBearerToken(req);
    if (!token) return next();
    try {
      const payload = jwt.verify(token, jwtSecret);
      req.auth = payload;
    } catch {
      // ignore
    }
    next();
  };
}

export function requireRole(roles) {
  const allowed = new Set(roles);
  return (req, res, next) => {
    const role = req.auth?.role;
    if (!role) return res.status(401).json({ error: "Not authenticated" });
    if (!allowed.has(role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

