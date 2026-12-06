import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ROLES allowed in the system. Kept as a constant so we validate everywhere.
export const ROLES = ["customer", "provider", "admin"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Password is stored only as a bcrypt hash, never in plain text.
    // select:false -> password is NOT returned in normal queries by default.
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: "customer" },
    phone: { type: String, trim: true },
    city: { type: String, trim: true },

    // Simulated money balance (in PKR). Used by the wallet payment feature.
    walletBalance: { type: Number, default: 5000, min: 0 },
  },
  { timestamps: true }
);

// Hash the password automatically BEFORE saving, but only if it changed.
// This way controllers never deal with hashing directly.
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance helper to compare a plain password with the stored hash at login.
userSchema.methods.matchPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

export default mongoose.model("User", userSchema);
