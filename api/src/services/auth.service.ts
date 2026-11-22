import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { AppError } from '../http/errors.js';

const BCRYPT_COST = 10;
// Compared against when the email is unknown, so both failure paths take similar time.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', BCRYPT_COST);

export interface PublicUser {
  id: number;
  email: string;
}

const toPublic = (user: { id: number; email: string }): PublicUser => ({ id: user.id, email: user.email });

export async function registerUser(email: string, password: string): Promise<PublicUser> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  try {
    return toPublic(await prisma.user.create({ data: { email, passwordHash } }));
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }
}

export async function authenticate(email: string, password: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  return toPublic(user);
}

export async function findUser(id: number): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
  return toPublic(user);
}
