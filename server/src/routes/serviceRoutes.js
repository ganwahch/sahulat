import { Router } from "express";
import { listServices, createService } from "../controllers/serviceController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/rbac.js";

const router = Router();

router.get("/", listServices); // public catalogue
router.post("/", protect, authorize("admin"), createService); // admin only

export default router;
