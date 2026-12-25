import mongoose from "mongoose";

export const ALLOWED_INTERESTS = [
  "tech",
  "career",
  "music",
  "movies",
  "gaming",
  "fitness",
  "travel",
  "books",
  "startups",
  "languages",
];

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 32,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    isGuest: {
      type: Boolean,
      default: true,
      index: true,
    },
    interests: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) =>
          arr.length <= 5 && arr.every((tag) => ALLOWED_INTERESTS.includes(tag)),
        message: "Up to 5 valid interest tags are allowed.",
      },
    },
    blockedUserIds: {
      type: [{ type: String }],
      default: [],
    },
    stats: {
      totalCalls: { type: Number, default: 0 },
      totalDurationSec: { type: Number, default: 0 },
    },
    reportCount: {
      type: Number,
      default: 0,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    displayName: this.displayName,
    email: this.email || null,
    isGuest: this.isGuest,
    interests: this.interests,
    stats: this.stats,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model("User", userSchema);
