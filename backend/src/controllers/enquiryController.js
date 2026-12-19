import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getEnquiries = async (req, res, next) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';
    const status = req.query.status ? req.query.status.trim() : '';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(e.customer_name ILIKE $${params.length} OR e.phone ILIKE $${params.length})`);
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM enquiries e ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT e.id, e.customer_name, e.phone, e.service_id, s.name AS service_name,
              e.message, e.status, e.created_at
       FROM enquiries e
       LEFT JOIN services s ON e.service_id = s.id
       ${whereClause}
       ORDER BY e.created_at DESC, e.id DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getEnquiryById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid enquiry ID.');
    }

    const result = await query(
      `SELECT e.id, e.customer_name, e.phone, e.service_id, s.name AS service_name,
              e.message, e.status, e.created_at
       FROM enquiries e
       LEFT JOIN services s ON e.service_id = s.id
       WHERE e.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Enquiry not found.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateEnquiryStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid enquiry ID.');
    }

    const { status } = req.body;
    const result = await query(
      `UPDATE enquiries
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Enquiry not found.');
    }

    res.json({
      success: true,
      message: 'Enquiry status updated.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
