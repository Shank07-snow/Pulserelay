import mongoose from "mongoose";

const callSessionSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    participants: [
      {
        userId: { type: String, required: true, index: true },
        displayName: { type: String, required: true },
        interests: { type: [String], default: [] },
      },
    ],
    sharedInterests: {
      type: [String],
      default: [],
    },
    matchType: {
      type: String,
      enum: ["interest", "fallback"],
      default: "fallback",
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    durationSec: {
      type: Number,
      default: 0,
      min: 0,
    },
    endReason: {
      type: String,
      enum: ["active", "skip", "hangup", "disconnect", "reported"],
      default: "active",
    },
    telemetry: {
      avgRttMs: { type: Number, default: null },
      packetLossPct: { type: Number, default: null },
      connectionType: { type: String, default: null },
    },
  },
  { timestamps: true }
);

callSessionSchema.index({ "participants.userId": 1, startedAt: -1 });

export const CallSession = mongoose.model("CallSession", callSessionSchema);
