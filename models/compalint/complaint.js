import { DataTypes } from "sequelize";
import sequelize from "../../config/db.js";
import { withTenant } from "../withTenant.js";


export const Complaint = sequelize.define(
  "Complaint",
  withTenant({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    raisedByUserId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
    },

    raisedByRole: {
      type: DataTypes.ENUM("student", "teacher", "parent", "staff", "admin"),
      allowNull: false,
    },

    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    category: {
      type: DataTypes.ENUM(
        "academic",
        "infrastructure",
        "fee",
        "transport",
        "behavior",
        "other"
      ),
      defaultValue: "other",
    },

    priority: {
      type: DataTypes.ENUM("low", "medium", "high", "urgent"),
      defaultValue: "medium",
    },

    status: {
      type: DataTypes.ENUM(
        "open",
        "in_progress",
        "resolved",
        "rejected",
        "closed"
      ),
      defaultValue: "open",
    },

    assignedTo: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
    },

    attachments: {
      type: DataTypes.JSON,
      defaultValue: [],
    },
  }),
  {
    timestamps: true,
    paranoid: true,
    underscored: true,
    tableName: "complaints",

    indexes: [
      { fields: ["tenant_id"] },
      { fields: ["raised_by_user_id"] },
      { fields: ["status"] },
      { fields: ["priority"] },
      { fields: ["category"] },
      { fields: ["assigned_to"] },
      { fields: ["tenant_id", "status"] },
    ],
  }
);

export const ComplaintComment = sequelize.define(
  "ComplaintComment",
  withTenant({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    complaintId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "complaints", key: "id" },
      onDelete: "CASCADE",
    },

    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
    },

    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    attachments: {
      type: DataTypes.JSON,
      defaultValue: [],
    },
  }),
  {
    timestamps: true,
    underscored: true,
    tableName: "complaint_comments",
    indexes: [
      { fields: ["complaint_id"] },
      { fields: ["tenant_id", "complaint_id"] },
    ],
  }
);

export const ComplaintStatusHistory = sequelize.define(
  "ComplaintStatusHistory",
  withTenant({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    complaintId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "complaints", key: "id" },
      onDelete: "CASCADE",
    },

    oldStatus: {
      type: DataTypes.ENUM(
        "open",
        "in_progress",
        "resolved",
        "rejected",
        "closed"
      ),
      allowNull: true,
    },

    newStatus: {
      type: DataTypes.ENUM(
        "open",
        "in_progress",
        "resolved",
        "rejected",
        "closed"
      ),
      allowNull: false,
    },

    changedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
    },

    changedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  }),
  {
    timestamps: true,
    underscored: true,
    tableName: "complaint_status_histories",
    indexes: [
      { fields: ["complaint_id"] },
      { fields: ["tenant_id", "complaint_id"] },
    ],
  }
);
