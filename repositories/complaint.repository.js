import { Op, fn, col } from "sequelize";
import {
  Complaint,
  ComplaintComment,
  ComplaintStatusHistory,
} from "../models/compalint/complaint.js";
import { AppError } from "../utils/AppError.js";
import User from "../models/Users.js";




const toPositiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

const buildSearchWhere = (tenantId, filters = {}) => {
  const and = [{ tenantId }];

  if (filters.status) and.push({ status: filters.status });
  if (filters.category) and.push({ category: filters.category });
  if (filters.priority) and.push({ priority: filters.priority });
  if (filters.assignedTo) and.push({ assignedTo: filters.assignedTo });
  if (filters.raisedByUserId) and.push({ raisedByUserId: filters.raisedByUserId });

  if (filters.search) {
    and.push({
      title: { [Op.iLike]: `%${filters.search}%` },
    });
  }

  return { [Op.and]: and };
};



export class ComplaintRepository {
 

  async createComplaint(data, options = {}) {
    return await Complaint.create(data, options);
  }

  async getComplaintById(id, tenantId, options = {}) {
    const complaint = await Complaint.findOne({
      where: { id, tenantId },
      include: [
        {
          model: User,
          as: "raisedBy",
          attributes: ["id", "firstName", "lastName", "email"],
        },
        {
          model: User,
          as: "assignee",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
      ...options,
    });
    if (!complaint) throw new AppError("Complaint not found", 404);
    return complaint;
  }

  async listComplaints(tenantId, filters = {}) {
    const page = toPositiveInt(filters.page, 1);
    const limit = toPositiveInt(filters.limit, 10);
    const offset = (page - 1) * limit;

    const where = buildSearchWhere(tenantId, filters);

    const { count, rows } = await Complaint.findAndCountAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "raisedBy",
          attributes: ["id", "firstName", "lastName", "email"],
        },
        {
          model: User,
          as: "assignee",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
      distinct: true,
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      data: rows,
    };
  }

  async updateComplaint(id, tenantId, payload, options = {}) {
    const complaint = await this.getComplaintById(id, tenantId, options);
    return await complaint.update(payload, options);
  }

  async deleteComplaint(id, tenantId, options = {}) {
    const complaint = await this.getComplaintById(id, tenantId, options);
    await complaint.destroy(options); // soft-delete via paranoid
    return complaint;
  }

  async assignComplaint(id, assignedTo, tenantId, options = {}) {
    const complaint = await this.getComplaintById(id, tenantId, options);
    return await complaint.update({ assignedTo }, options);
  }

  async updateStatus(id, newStatus, tenantId, options = {}) {
    const complaint = await this.getComplaintById(id, tenantId, options);
    const oldStatus = complaint.status;
    await complaint.update({ status: newStatus }, options);
    return { complaint, oldStatus };
  }

  // ── Comments ────────────────────────────────────────────────────────────────

  async addComment(payload, options = {}) {
    return await ComplaintComment.create(payload, options);
  }

  async getComments(complaintId, tenantId) {
    return await ComplaintComment.findAll({
      where: { complaintId, tenantId },
      order: [["createdAt", "ASC"]],
      include: [
        {
          model: User,
          as: "commenter",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
    });
  }


  async addStatusHistory(payload, options = {}) {
    return await ComplaintStatusHistory.create(payload, options);
  }

  async getStatusHistory(complaintId, tenantId) {
    return await ComplaintStatusHistory.findAll({
      where: { complaintId, tenantId },
      order: [["changedAt", "ASC"]],
      include: [
        {
          model: User,
          as: "changedByUser",
          attributes: ["id", "firstName", "lastName"],
        },
      ],
    });
  }

 

  async getAnalytics(tenantId) {
    const statusCounts = await Complaint.findAll({
      where: { tenantId },
      attributes: [
        "status",
        [fn("COUNT", col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    const categoryCounts = await Complaint.findAll({
      where: { tenantId },
      attributes: [
        "category",
        [fn("COUNT", col("id")), "count"],
      ],
      group: ["category"],
      raw: true,
    });

    const priorityCounts = await Complaint.findAll({
      where: { tenantId },
      attributes: [
        "priority",
        [fn("COUNT", col("id")), "count"],
      ],
      group: ["priority"],
      raw: true,
    });

    const total = await Complaint.count({ where: { tenantId } });

    return { total, statusCounts, categoryCounts, priorityCounts };
  }


  async getOverdueComplaints(tenantId, slaHours = 48) {
    const cutoff = new Date(Date.now() - slaHours * 60 * 60 * 1000);
    return await Complaint.findAll({
      where: {
        tenantId,
        status: { [Op.in]: ["open", "in_progress"] },
        createdAt: { [Op.lt]: cutoff },
      },
      include: [
        {
          model: User,
          as: "assignee",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });
  }
}
