import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "jwt-secret-tomates-2024";
const JWT_EXPIRES_IN = "1h";

const VALID_USER = {
  email: "admin@tomates.com",
  password: "1234",
  name: "Admin",
  role: "Administrador",
};

export interface JWTPayload {
  email: string;
  name: string;
  role: string;
  iat?: number;
  exp?: number;
}

export function validateCredentials(
  email: string,
  password: string
): { email: string; name: string; role: string } | null {
  if (email === VALID_USER.email && password === VALID_USER.password) {
    return { email: VALID_USER.email, name: VALID_USER.name, role: VALID_USER.role };
  }
  return null;
}

export function signToken(payload: { email: string; name: string; role: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}
