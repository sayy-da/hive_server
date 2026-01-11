import { Schema, model, Types } from "mongoose";
import { UserRole } from "../type/auth";

export interface IRefreshToken {
  tokenHash: string; // Changed to hash for security
  userId: Types.ObjectId;
  role: UserRole;
  expiresAt: Date;
  revokedAt?: Date; // For token rotation
}

const RefreshTokenSchema = new Schema<IRefreshToken>(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["company", "admin", "employee"],
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const RefreshTokenModel = model<IRefreshToken>(
  "RefreshToken",
  RefreshTokenSchema
);

// Auto-migration: Drop old 'token' index if it exists (one-time fix)
// This prevents E11000 duplicate key errors when old schema had 'token' field
RefreshTokenModel.collection.getIndexes().then((indexes) => {
  // Check if old 'token' index exists
  for (const [indexName, indexSpec] of Object.entries(indexes)) {
    // indexSpec is an array of [field, direction] pairs
    const hasTokenField = Array.isArray(indexSpec) && 
      indexSpec.some(([field]) => field === 'token');
    
    if (hasTokenField && indexName !== '_id_') {
      RefreshTokenModel.collection
        .dropIndex(indexName)
        .then(() => {
          console.log(`[RefreshToken] Dropped old 'token' index: ${indexName}`);
        })
        .catch((err: any) => {
          // Index might not exist or already dropped, ignore error
          if (err.code !== 27) {
            // 27 = IndexNotFound
            console.warn(`[RefreshToken] Could not drop old index: ${err.message}`);
          }
        });
      break; // Only drop the first matching index
    }
  }
}).catch(() => {
  // Ignore errors during index check (e.g., collection doesn't exist yet)
});
