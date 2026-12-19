import bcrypt from 'bcryptjs';
import { Restaurant } from '../models/Restaurant.js';
import { User, type UserRole } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  restaurant: {
    id: string;
    name: string;
    slug: string;
    taxPercent: number;
    serviceChargePercent: number;
    currency: string;
  };
}

interface AuthResult {
  user: AuthUserDTO;
  accessToken: string;
  refreshToken: string;
}

const toSlug = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'restaurant';

const buildUserDTO = (
  user: { _id: unknown; name: string; email: string; role: UserRole },
  restaurant: {
    _id: unknown;
    name: string;
    slug: string;
    taxPercent: number;
    serviceChargePercent: number;
    currency: string;
  }
): AuthUserDTO => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  restaurant: {
    id: String(restaurant._id),
    name: restaurant.name,
    slug: restaurant.slug,
    taxPercent: restaurant.taxPercent,
    serviceChargePercent: restaurant.serviceChargePercent,
    currency: restaurant.currency,
  },
});

const issueTokens = async (user: {
  _id: unknown;
  restaurant: unknown;
  role: UserRole;
  email: string;
}): Promise<{ accessToken: string; refreshToken: string }> => {
  const userId = String(user._id);
  const accessToken = signAccessToken({
    userId,
    restaurantId: String(user.restaurant),
    role: user.role,
    email: user.email,
  });
  const refreshToken = signRefreshToken({ userId });

  await User.findByIdAndUpdate(userId, { refreshTokenHash: hashToken(refreshToken) });
  return { accessToken, refreshToken };
};

export const register = async (input: {
  name: string;
  email: string;
  password: string;
  restaurantName?: string;
}): Promise<AuthResult> => {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const baseName = input.restaurantName || `${input.name}'s Restaurant`;
  const baseSlug = toSlug(baseName);
  const slugTaken = await Restaurant.exists({ slug: baseSlug });
  const slug = slugTaken ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}` : baseSlug;

  const restaurant = await Restaurant.create({ name: baseName, slug });
  const password = await bcrypt.hash(input.password, 10);

  // Public self-signup always creates a new restaurant owned by the registrant.
  const user = await User.create({
    restaurant: restaurant._id,
    name: input.name,
    email: input.email.toLowerCase(),
    password,
    role: 'owner',
  });

  const { accessToken, refreshToken } = await issueTokens(user);
  return { user: buildUserDTO(user, restaurant), accessToken, refreshToken };
};

export const login = async (email: string, password: string): Promise<AuthResult> => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const restaurant = await Restaurant.findById(user.restaurant);
  if (!restaurant) {
    throw new AppError('Associated restaurant not found', 404);
  }

  const { accessToken, refreshToken } = await issueTokens(user);
  return { user: buildUserDTO(user, restaurant), accessToken, refreshToken };
};

export const refresh = async (token?: string): Promise<AuthResult> => {
  if (!token) {
    throw new AppError('Refresh token missing', 401);
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await User.findById(payload.userId).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
    throw new AppError('Refresh token revoked or invalid', 401);
  }

  const restaurant = await Restaurant.findById(user.restaurant);
  if (!restaurant) {
    throw new AppError('Associated restaurant not found', 404);
  }

  const { accessToken, refreshToken } = await issueTokens(user);
  return { user: buildUserDTO(user, restaurant), accessToken, refreshToken };
};

export const logout = async (token?: string): Promise<void> => {
  if (!token) return;
  try {
    const payload = verifyRefreshToken(token);
    await User.findByIdAndUpdate(payload.userId, { refreshTokenHash: null });
  } catch {
    // Token already invalid/expired; clearing the cookie is enough.
  }
};

export const getCurrentUser = async (userId: string): Promise<AuthUserDTO> => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  const restaurant = await Restaurant.findById(user.restaurant);
  if (!restaurant) throw new AppError('Restaurant not found', 404);

  return buildUserDTO(user, restaurant);
};
