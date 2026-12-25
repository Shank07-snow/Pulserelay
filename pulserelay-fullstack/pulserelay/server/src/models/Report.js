import mongoose from "mongoose";

export const REPORT_REASONS = [
  "harassment",
  "nudity_or_explicit",
  "spam_or_scam",
  "hate_speech",
  "other",
];

const reportSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    reporterId: {
      type: String,
      required: true,
      index: true,
    },
    reportedUserId: {
      type: String,
      required: true,
      index: true,
    },
    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: ["open", "reviewed", "dismissed"],
      default: "open",
      index: true,
    },
  },
  { timestamps: true }
);

reportSchema.index({ reporterId: 1, roomId: 1 }, { unique: true });

export const Report = mongoose.model("Report", reportSchema);
