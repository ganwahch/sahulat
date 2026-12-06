import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Service from "../models/Service.js";
import ProviderProfile from "../models/ProviderProfile.js";
import Booking from "../models/Booking.js";
import Counter from "../models/Counter.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import Review from "../models/Review.js";
import { generateTrackingNumber } from "../utils/ids.js";

// Seeds a clean, demo-ready database with one user per role, a service
// catalogue, a verified + a pending provider, and a sample booking.
// Run with:  npm run seed
const run = async () => {
  await connectDB();

  // 1) Wipe existing data for a predictable demo.
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    ProviderProfile.deleteMany({}),
    Booking.deleteMany({}),
    Counter.deleteMany({}),
    Payment.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log("🧹 Cleared old data");

  // 2) Users (passwords are hashed by the model's pre-save hook).
  const admin = await User.create({
    name: "Sahulat Admin", email: "admin@sahulat.pk", password: "Admin@123",
    role: "admin", city: "Karachi",
  });
  const customer = await User.create({
    name: "Ayesha Khan", email: "customer@sahulat.pk", password: "Customer@123",
    role: "customer", city: "Karachi", walletBalance: 5000,
  });
  const providerVerified = await User.create({
    name: "Bilal Ahmed", email: "provider@sahulat.pk", password: "Provider@123",
    role: "provider", city: "Karachi",
  });
  const providerPending = await User.create({
    name: "Sana Malik", email: "provider2@sahulat.pk", password: "Provider@123",
    role: "provider", city: "Lahore",
  });
  console.log("👤 Created users (admin / customer / 2 providers)");

  // 3) Services catalogue.
  const services = await Service.insertMany([
    { title: "AC Repair & Service", category: "home", basePrice: 2500, description: "Split/window AC servicing." },
    { title: "Home Deep Cleaning", category: "home", basePrice: 4000, description: "Full house cleaning." },
    { title: "Plumbing", category: "home", basePrice: 1500, description: "Leaks, taps, drainage." },
    { title: "Doctor Home Visit", category: "health", basePrice: 3000, description: "GP visit at home." },
    { title: "Lab Sample Collection", category: "health", basePrice: 800, description: "Blood sample at home." },
    { title: "Electricity Bill Payment", category: "bills", basePrice: 50, description: "Assisted bill payment." },
    { title: "Math Tutoring (O-Level)", category: "tutoring", basePrice: 2000, description: "Per session." },
  ]);
  console.log(`🛠️  Created ${services.length} services`);

  // 4) Provider profiles: one verified (with a badge), one pending.
  await ProviderProfile.create({
    user: providerVerified._id,
    businessName: "Bilal Home Experts",
    bio: "10+ years in home services.",
    serviceAreas: ["Karachi", "Clifton", "DHA"],
    categories: ["home"],
    documents: [{ label: "CNIC (sample)", url: "/uploads/sample-cnic.png" }],
    verificationStatus: "verified",
    verifiedAt: new Date(),
  });
  await ProviderProfile.create({
    user: providerPending._id,
    businessName: "Sana Health Care",
    bio: "Certified lab technician.",
    serviceAreas: ["Lahore"],
    categories: ["health"],
    documents: [{ label: "License (sample)", url: "/uploads/sample-license.png" }],
    verificationStatus: "pending",
  });
  console.log("✅ Created provider profiles (1 verified, 1 pending)");

  // 5) A sample booking (Requested) so the dashboard isn't empty.
  const svc = services[0];
  const booking = await Booking.create({
    trackingNumber: await generateTrackingNumber(),
    customer: customer._id,
    provider: providerVerified._id,
    service: svc._id,
    category: svc.category,
    area: "Clifton",
    address: "Block 5, Clifton, Karachi",
    amount: svc.basePrice,
    status: "Requested",
    statusHistory: [
      { status: "Requested", changedBy: customer._id, note: "Booking created", at: new Date() },
    ],
  });
  console.log(`📦 Created sample booking ${booking.trackingNumber}`);

  console.log("\n🎉 Seed complete. Login credentials:");
  console.table([
    { role: "admin", email: "admin@sahulat.pk", password: "Admin@123" },
    { role: "customer", email: "customer@sahulat.pk", password: "Customer@123" },
    { role: "provider (verified)", email: "provider@sahulat.pk", password: "Provider@123" },
    { role: "provider (pending)", email: "provider2@sahulat.pk", password: "Provider@123" },
  ]);
  console.log(`\nAdmin invite code (for registering new admins): ${process.env.ADMIN_INVITE_CODE}`);

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
