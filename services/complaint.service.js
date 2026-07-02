import sequelize from "../config/db.js";
import { ComplaintRepository } from "../repositories/complaint.repository.js";
import { AppError } from "../utils/AppError.js";
import User from "../models/Users.js";

const repo = new ComplaintRepository();



const VALID_TRANSITIONS = {
  open: ["in_progress", "rejected"],
  in_progress: ["resolved", "rejected"],
  resolved: ["closed", "rejected"],
  rejected: [],
  closed: [],
};

const validateTransition = (currentStatus, nextStatus, userPermissions = []) => {
  const isAdmin = userPermissions.includes("*") ||
    userPermissions.includes("resolve:complaints");


  if (nextStatus === "rejected" && isAdmin) return;

  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Cannot transition from '${currentStatus}' to '${nextStatus}'`,
      400
    );
  }
};


export class ComplaintService {


  async createComplaint(data) {
    const { tenantId, raisedByUserId, title, description, raisedByRole, category, priority, attachments } = data;

    if (!title?.trim()) throw new AppError("title is required", 400);
    if (!description?.trim()) throw new AppError("description is required", 400);
    if (!raisedByRole) throw new AppError("raisedByRole is required", 400);

    
    const user = await User.findOne({ where: { id: raisedByUserId, tenantId } });
    if (!user) throw new AppError("Raising user not found in this tenant", 404);

    return await repo.createComplaint({
      tenantId,
      raisedByUserId,
      raisedByRole,
      title: title.trim(),
      description: description.trim(),
      category: category || "other",
      priority: priority || "medium",
      status: "open",
      attachments: attachments || [],
    });
  }



  async getComplaint(id, tenantId) {
    return await repo.getComplaintById(id, tenantId);
  }
//────────────────────────────────────────

  async listComplaints(tenantId, filters = {}) {
    return await repo.listComplaints(tenantId, filters);
  }

 

  async updateComplaint(id, tenantId, payload, requestingUser) {
    const complaint = await repo.getComplaintById(id, tenantId);

    const isOwner = complaint.raisedByUserId === requestingUser.id;
    const isAdmin =
      requestingUser.permissions?.includes("*") ||
      requestingUser.permissions?.includes("update:complaints");

    if (!isOwner && !isAdmin) {
      throw new AppError("You are not allowed to update this complaint", 403);
    }


    const safePayload = {
      ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
      ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
      ...(payload.attachments !== undefined ? { attachments: payload.attachments } : {}),
    };

    return await repo.updateComplaint(id, tenantId, safePayload);
  }
//───────────────────────────────────────

  async assignComplaint(id, tenantId, assignedTo, requestingUser) {
    const isAdmin =
      requestingUser.permissions?.includes("*") ||
      requestingUser.permissions?.includes("assign:complaints");

    if (!isAdmin) {
      throw new AppError("Only admins or staff can assign complaints", 403);
    }

  
    await repo.getComplaintById(id, tenantId);

    const assignee = await User.findOne({ where: { id: assignedTo, tenantId } });
    if (!assignee) throw new AppError("Assignee user not found in this tenant", 404);

    return await repo.assignComplaint(id, assignedTo, tenantId);
  }

  

  async updateStatus(id, tenantId, newStatus, requestingUser) {
    const transaction = await sequelize.transaction();
    try {
      const { complaint, oldStatus } = await repo.updateStatus(
        id,
        newStatus,
        tenantId,
        { transaction }
      );

      validateTransition(oldStatus, newStatus, requestingUser.permissions);

    
      await complaint.update({ status: newStatus }, { transaction });

     
      await repo.addStatusHistory(
        {
          complaintId: id,
          tenantId,
          oldStatus,
          newStatus,
          changedBy: requestingUser.id,
          changedAt: new Date(),
        },
        { transaction }
      );

      await transaction.commit();
      return await repo.getComplaintById(id, tenantId);
    } catch (error) {
      if (!transaction.finished) await transaction.rollback();
      throw error;
    }
  }


  async addComment(complaintId, tenantId, userId, message, attachments = []) {
    if (!message?.trim()) throw new AppError("message is required", 400);

    await repo.getComplaintById(complaintId, tenantId);

    return await repo.addComment({
      complaintId,
      tenantId,
      userId,
      message: message.trim(),
      attachments,
    });
  }



  async getComments(complaintId, tenantId) {
    await repo.getComplaintById(complaintId, tenantId);
    return await repo.getComments(complaintId, tenantId);
  }



  async deleteComplaint(id, tenantId, requestingUser) {
    const complaint = await repo.getComplaintById(id, tenantId);

    const isOwner = complaint.raisedByUserId === requestingUser.id;
    const isAdmin =
      requestingUser.permissions?.includes("*") ||
      requestingUser.permissions?.includes("delete:complaints");

    if (!isOwner && !isAdmin) {
      throw new AppError("Only admin or the complaint owner can delete it", 403);
    }

    return await repo.deleteComplaint(id, tenantId);
  }

  

  async getAnalytics(tenantId) {
    const raw = await repo.getAnalytics(tenantId);

   
    const byStatus = Object.fromEntries(
      raw.statusCounts.map((r) => [r.status, Number(r.count)])
    );
    const byCategory = Object.fromEntries(
      raw.categoryCounts.map((r) => [r.category, Number(r.count)])
    );
    const byPriority = Object.fromEntries(
      raw.priorityCounts.map((r) => [r.priority, Number(r.count)])
    );

    return {
      total: raw.total,
      open: byStatus.open || 0,
      in_progress: byStatus.in_progress || 0,
      resolved: byStatus.resolved || 0,
      rejected: byStatus.rejected || 0,
      closed: byStatus.closed || 0,
      byCategory,
      byPriority,
    };
  }

  

  async getOverdueComplaints(tenantId, slaHours) {
    return await repo.getOverdueComplaints(tenantId, slaHours);
  }
}
