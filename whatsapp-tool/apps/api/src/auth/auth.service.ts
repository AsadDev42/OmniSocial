// Auth service: owner login + JWT issuing and verification.
// Login checks the users repository (email + scrypt password hash). The
// single owner account is seeded from the environment on first boot
// (see seedOwner below); there is no public sign-up, default deny.

import jwt from "jsonwebtoken";
import type { AppConfig } from "../config/env";
import type { UserRepository } from "../db/repositories";
import { hashPassword, verifyPassword } from "./password";

export interface AuthUser {
  id: string;
  email: string;
  role: "owner";
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

// Valid scrypt hash matching password.ts parameters (N=16384, r=8, p=1,
// 16-byte salt, 64-byte derived key). Used when an email is not found so
// login always runs scrypt (constant-time against email enumeration).
const DUMMY_PASSWORD_HASH =
  "scrypt$16384$8$1$" +
  Buffer.alloc(16, 0x5a).toString("base64") +
  "$" +
  Buffer.alloc(64, 0xa5).toString("base64");

export class AuthService {
  constructor(
    private readonly config: AppConfig,
    private readonly users?: UserRepository,
  ) {}

  /**
   * Verifies credentials against the users table.
   * Returns null for a wrong email or password (the route answers 401).
   * Throws only when no user store is wired at all (misconfiguration).
   */
  async login(email: string, password: string): Promise<LoginResult | null> {
    if (!this.users) {
      throw new Error("not_implemented: AuthService has no user repository");
    }
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    const ok = await verifyPassword(password, user ? user.passwordHash : DUMMY_PASSWORD_HASH);
    if (!user || !ok) return null;
    const authUser: AuthUser = { id: user.id, email: user.email, role: "owner" };
    return { token: this.issueToken(authUser), user: authUser };
  }

  issueToken(user: AuthUser): string {
    if (!this.config.jwtSecret) {
      throw new Error("JWT_SECRET is not set; refusing to issue tokens");
    }
    return jwt.sign({ sub: user.id, email: user.email, role: user.role }, this.config.jwtSecret, {
      algorithm: "HS256",
      expiresIn: "12h",
    });
  }

  verifyToken(token: string): AuthUser | null {
    if (!this.config.jwtSecret) return null;
    try {
      const payload = jwt.verify(token, this.config.jwtSecret, {
        algorithms: ["HS256"],
      }) as jwt.JwtPayload;
      if (!payload.sub || !payload.email) return null;
      return { id: String(payload.sub), email: String(payload.email), role: "owner" };
    } catch {
      return null;
    }
  }
}

/**
 * Creates the owner account from OWNER_EMAIL / OWNER_PASSWORD when it does
 * not exist yet. Runs at boot. The plain password is hashed immediately and
 * never stored or logged. When the env values are absent, nothing is seeded
 * and login stays closed until they are provided.
 */
export async function seedOwner(users: UserRepository, config: AppConfig): Promise<void> {
  const { email, password } = config.owner;
  if (!email || !password) {
    console.log("[auth] OWNER_EMAIL/OWNER_PASSWORD not set, owner seeding skipped");
    return;
  }
  const existing = await users.findByEmail(email);
  if (existing) return;
  const passwordHash = await hashPassword(password);
  await users.create({ email, passwordHash });
  console.log(`[auth] owner account seeded for ${email}`);
}
