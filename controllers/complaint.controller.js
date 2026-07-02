import { ComplaintService } from "../services/complaint.service.js";
import { catchAsync } from "../utils/catchAsync.js";

const service = new ComplaintService();

export class ComplaintController {
  // POST /api/v1/complaints
  createComplaint = catchAsync(async (req, res) => {
    const data = await service.createComplaint({
      ...req.body,
      tenantId: req.tenantId,
      raisedByUserId: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: "Complaint created successfully",
      data,
    });
  });

  // GET /api/v1/complaints
  listComplaints = catchAsync(async (req, res) => {
    const result = await service.listComplaints(req.tenantId, req.query);

    res.status(200).json({
      success: true,
      message: "Complaints fetched successfully",
      ...result,
    });
  });

  // GET /api/v1/complaints/:id
  getComplaint = catchAsync(async (req, res) => {
    const data = await service.getComplaint(req.params.id, req.tenantId);

    res.status(200).json({
      success: true,
      message: "Complaint fetched successfully",
      data,
    });
  });

  // PATCH /api/v1/complaints/:id
  updateComplaint = catchAsync(async (req, res) => {
    const data = await service.updateComplaint(
      req.params.id,
      req.tenantId,
      req.body,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Complaint updated successfully",
      data,
    });
  });

  // PATCH /api/v1/complaints/:id/assign
  assignComplaint = catchAsync(async (req, res) => {
    const { assignedTo } = req.body;
    const data = await service.assignComplaint(
      req.params.id,
      req.tenantId,
      assignedTo,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Complaint assigned successfully",
      data,
    });
  });

  // PATCH /api/v1/complaints/:id/status
  updateStatus = catchAsync(async (req, res) => {
    const { status } = req.body;
    const data = await service.updateStatus(
      req.params.id,
      req.tenantId,
      status,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Complaint status updated successfully",
      data,
    });
  });

  // POST /api/v1/complaints/:id/comments
  addComment = catchAsync(async (req, res) => {
    const { message, attachments } = req.body;
    const data = await service.addComment(
      req.params.id,
      req.tenantId,
      req.user.id,
      message,
      attachments
    );

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      data,
    });
  });

  // GET /api/v1/complaints/:id/comments
  getComments = catchAsync(async (req, res) => {
    const data = await service.getComments(req.params.id, req.tenantId);

    res.status(200).json({
      success: true,
      message: "Comments fetched successfully",
      results: data.length,
      data,
    });
  });

  // DELETE /api/v1/complaints/:id
  deleteComplaint = catchAsync(async (req, res) => {
    await service.deleteComplaint(req.params.id, req.tenantId, req.user);

    res.status(200).json({
      success: true,
      message: "Complaint deleted successfully",
    });
  });

  // GET /api/v1/complaints/analytics
  getAnalytics = catchAsync(async (req, res) => {
    const data = await service.getAnalytics(req.tenantId);

    res.status(200).json({
      success: true,
      message: "Complaint analytics fetched successfully",
      data,
    });
  });

  // GET /api/v1/complaints/overdue
  getOverdueComplaints = catchAsync(async (req, res) => {
    const slaHours = Number(req.query.slaHours) || 48;
    const data = await service.getOverdueComplaints(req.tenantId, slaHours);

    res.status(200).json({
      success: true,
      message: "Overdue complaints fetched successfully",
      results: data.length,
      data,
    });
  });
}
