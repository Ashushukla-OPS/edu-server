import express from "express";
import { ComplaintController } from "../controllers/complaint.controller.js";
import {
  identifyUser,
  checkPermission,
} from "../middlewares/security/index.js";
import {
  createComplaintValidator,
  updateComplaintValidator,
  assignComplaintValidator,
  updateStatusValidator,
  addCommentValidator,
  listComplaintsValidator,
} from "../middlewares/validators/complaint.validator.js";

const router = express.Router();
const ctrl = new ComplaintController();


router.use(identifyUser);

router.get(
  "/analytics",
  checkPermission("read:complaints"),
  ctrl.getAnalytics
);

router.get(
  "/overdue",
  checkPermission("read:complaints"),
  ctrl.getOverdueComplaints
);


router
  .route("/")
  .get(checkPermission("read:complaints"), listComplaintsValidator, ctrl.listComplaints)
  .post(checkPermission("create:complaints"), createComplaintValidator, ctrl.createComplaint);

router
  .route("/:id")
  .get(checkPermission("read:complaints"), ctrl.getComplaint)
  .patch(checkPermission("update:complaints"), updateComplaintValidator, ctrl.updateComplaint)
  .delete(checkPermission("delete:complaints"), ctrl.deleteComplaint);


router.patch(
  "/:id/assign",
  checkPermission("assign:complaints"),
  assignComplaintValidator,
  ctrl.assignComplaint
);

router.patch(
  "/:id/status",
  checkPermission("resolve:complaints"),
  updateStatusValidator,
  ctrl.updateStatus
);


router
  .route("/:id/comments")
  .get(checkPermission("read:complaints"), ctrl.getComments)
  .post(checkPermission("create:complaints"), addCommentValidator, ctrl.addComment);

export default router;
