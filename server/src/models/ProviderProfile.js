import mongoose from "mongoose";

// A provider's verification status lifecycle.
export const VERIFICATION_STATUS = ["pending", "verified", "rejected"];

const documentSchema = new mongoose.Schema(
  {
    label: { type: String, required: true }, // e.g. "CNIC", "License"
    url: { type: String, required: true }, // path/URL to the uploaded file
  },
  { _id: false }
);

// Extra profile data for a user whose role is "provider".
// Separated from User so customer/admin records stay lightweight.
const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one profile per provider
    },
    businessName: { type: String, trim: true },
    bio: { type: String, trim: true },
    serviceAreas: [{ type: String, trim: true }], // cities/areas they cover
    categories: [{ type: String, trim: true }], // service categories offered

    documents: [documentSchema], // uploaded verification documents

    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS,
      default: "pending",
    },
    // Admin's note when rejecting (shown back to the provider).
    rejectionReason: { type: String, trim: true },
    verifiedAt: { type: Date },

    // Denormalised rating summary (updated when reviews are added).
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Convenience virtual: a provider is "verified" only when status === verified.
providerProfileSchema.virtual("isVerified").get(function () {
  return this.verificationStatus === "verified";
});
providerProfileSchema.set("toJSON", { virtuals: true });

export default mongoose.model("ProviderProfile", providerProfileSchema);
