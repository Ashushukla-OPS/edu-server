import { AppError } from "../../utils/AppError.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const VALID_ROLES = ["student", "teacher", "parent", "staff", "admin"];
const VALID_CATEGORIES = ["academic", "infrastructure", "fee", "transport", "behavior", "other"];
const VALID_PRIORITIES = ["low", "medium", "high", "urgent"];
const VALID_STATUSES = ["open", "in_progress", "resolved", "rejected", "closed"];

// ─── Helpers (same pattern as tenant.validator.js) ────────────────────────────

const ensureString = (value, fieldName, { min = 1, max = 255 } = {}) => {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
    throw new AppError(`${fieldName} must be a string between ${min} and ${max} characters`, 400);
  }
};

const ensureEnum = (value, fieldName, allowed) => {
  if (!allowed.includes(value)) {
    throw new AppError(`${fieldName} must be one of: ${allowed.join(", ")}`, 400);
  }
};

const ensureOptionalEnum = (value, fieldName, allowed) => {
  if (value === undefined || value === null) return;
  ensureEnum(value, fieldName, allowed);
};

const ensureUUID = (value, fieldName) => {
  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (typeof value !== "string" || !UUID_REGEX.test(value)) {
    throw new AppError(`${fieldName} must be a valid UUID`, 400);
  }
};

const createValidator = (validateFn) => (req, res, next) => {
  try {
    validateFn(req);
    next();
  } catch (error) {
    next(error);
  }
};

// ─── Complaint Validators ────────────────────────────────────────────────────

export const createComplaintValidator = createValidator((req) => {
  const { body } = req;

  ensureString(body.title, "title", { min: 3, max: 255 });
  ensureString(body.description, "description", { min: 10, max: 5000 });
  ensureEnum(body.raisedByRole, "raisedByRole", VALID_ROLES);

  ensureOptionalEnum(body.category, "category", VALID_CATEGORIES);
  ensureOptionalEnum(body.priority, "priority", VALID_PRIORITIES);

  if (body.attachments !== undefined && !Array.isArray(body.attachments)) {
    throw new AppError("attachments must be an array", 400);
  }
});

export const updateComplaintValidator = createValidator((req) => {
  const { body } = req;
  const updateableFields = ["title", "description", "category", "priority", "attachments"];
  const hasField = updateableFields.some((f) => body[f] !== undefined);
  if (!hasField) {
    throw new AppError("At least one of title, description, category, priority, or attachments is required", 400);
  }

  if (body.title !== undefined) ensureString(body.title, "title", { min: 3, max: 255 });
  if (body.description !== undefined) ensureString(body.description, "description", { min: 10, max: 5000 });
  ensureOptionalEnum(body.category, "category", VALID_CATEGORIES);
  ensureOptionalEnum(body.priority, "priority", VALID_PRIORITIES);

  if (body.attachments !== undefined && !Array.isArray(body.attachments)) {
    throw new AppError("attachments must be an array", 400);
  }
});

export const assignComplaintValidator = createValidator((req) => {
  const { assignedTo } = req.body;
  if (!assignedTo) throw new AppError("assignedTo is required", 400);
  ensureUUID(assignedTo, "assignedTo");
});

export const updateStatusValidator = createValidator((req) => {
  const { status } = req.body;
  if (!status) throw new AppError("status is required", 400);
  ensureEnum(status, "status", VALID_STATUSES);
});

export const addCommentValidator = createValidator((req) => {
  const { body } = req;
  ensureString(body.message, "message", { min: 1, max: 5000 });

  if (body.attachments !== undefined && !Array.isArray(body.attachments)) {
    throw new AppError("attachments must be an array", 400);
  }
});

export const listComplaintsValidator = createValidator((req) => {
  const { query } = req;

  ensureOptionalEnum(query.status, "status", VALID_STATUSES);
  ensureOptionalEnum(query.category, "category", VALID_CATEGORIES);
  ensureOptionalEnum(query.priority, "priority", VALID_PRIORITIES);

  if (query.page !== undefined && (!Number.isInteger(Number(query.page)) || Number(query.page) < 1)) {
    throw new AppError("page must be a positive integer", 400);
  }
  if (query.limit !== undefined && (!Number.isInteger(Number(query.limit)) || Number(query.limit) < 1 || Number(query.limit) > 100)) {
    throw new AppError("limit must be an integer between 1 and 100", 400);
  }
});
