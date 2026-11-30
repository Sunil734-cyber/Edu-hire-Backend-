import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { UserRole } from "../../types/express";
import { AppError } from "../../utils/AppError";
import { verifyFirebaseIdToken } from "./firebase-auth";

interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

function signToken(user: { id: number; email: string; role: UserRole }): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.JWT_SECRET,
    options
  );
}

export async function registerUser(input: {
  email: string;
  password: string;
  role: UserRole;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();

  const [existing] = await pool.query<UserRow[]>(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );
  if (existing.length > 0) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)",
    [normalizedEmail, passwordHash, input.role]
  );

  const user = {
    id: result.insertId,
    email: normalizedEmail,
    role: input.role,
  };

  return {
    token: signToken(user),
    user,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();

  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, email, password_hash, role FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );
  if (rows.length === 0) {
    throw new AppError("Invalid email or password", 401);
  }

  const userRow = rows[0];
  const isMatch = await bcrypt.compare(input.password, userRow.password_hash);
  if (!isMatch) {
    throw new AppError("Invalid email or password", 401);
  }

  const user = {
    id: userRow.id,
    email: userRow.email,
    role: userRow.role,
  };

  return {
    token: signToken(user),
    user,
  };
}

/**
 * Exchange a verified Firebase ID token for an application JWT.
 *
 * Firebase owns the credentials, so SQL never validates a password. This links
 * the Firebase identity to a row in `users` (creating it on first sign-in) that
 * stores the portal role and joins to the institution/teacher profile data.
 */
export async function createFirebaseSession(input: {
  idToken: string;
  role?: UserRole;
}) {
  const identity = await verifyFirebaseIdToken(input.idToken);
  if (identity.email !== identity.email.toLowerCase()) {
    throw new AppError("Email address must use lowercase letters", 400);
  }
  const normalizedEmail = identity.email.trim().toLowerCase();

  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, email, role FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );

  if (rows.length > 0) {
    const existing = rows[0];
    const user = {
      id: existing.id,
      email: existing.email,
      role: existing.role,
    };
    return { token: signToken(user), user };
  }

  if (!input.role) {
    throw new AppError("A role is required to create the account", 400);
  }

  // Placeholder hash: the credential lives in Firebase, so this value can never
  // satisfy a password login. It only satisfies the NOT NULL column.
  const placeholderHash = await bcrypt.hash(
    `firebase:${identity.uid}:${Date.now()}`,
    10
  );

  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)",
    [normalizedEmail, placeholderHash, input.role]
  );

  const user = {
    id: result.insertId,
    email: normalizedEmail,
    role: input.role,
  };

  return { token: signToken(user), user };
}

export async function getCurrentUser(userId: number) {
  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, email, role, created_at FROM users WHERE id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError("User not found", 404);
  }

  const row = rows[0];
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}
