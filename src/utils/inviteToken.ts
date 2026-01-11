import crypto from "crypto";

/**
 * Generate a secure random invite token (raw token for URL)
 */
export const generateInviteToken = (): string => {
    return crypto.randomBytes(32).toString('base64url');
};

/**
 * Hash invite token for secure storage in DB
 */
export const hashInviteToken = (token: string): string => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate invite token expiry date
 */
export const generateInviteTokenExpiry = (days: number = 7): Date => {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    return expiryDate;
};

