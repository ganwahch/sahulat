import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import Service, { CATEGORIES } from "../models/Service.js";

// GET /api/services   (public) - optional ?category= and ?q= search filters.
export const listServices = asyncHandler(async (req, res) => {
  const { category, q } = req.query;
  const filter = { active: true };
  if (category) filter.category = category;
  if (q) filter.title = { $regex: q, $options: "i" }; // case-insensitive search

  const services = await Service.find(filter).sort({ category: 1, title: 1 });
  res.json({ success: true, count: services.length, services });
});

// POST /api/services   (role: admin) - add a new service to the catalogue.
export const createService = asyncHandler(async (req, res) => {
  const { title, category, description, basePrice } = req.body;
  if (!title || !category || basePrice == null) {
    throw new ApiError(400, "title, category and basePrice are required");
  }
  if (!CATEGORIES.includes(category)) {
    throw new ApiError(400, `category must be one of: ${CATEGORIES.join(", ")}`);
  }
  const service = await Service.create({ title, category, description, basePrice });
  res.status(201).json({ success: true, service });
});
