import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getOrders = async (req, res, next) => {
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
      conditions.push(
        `(o.customer_name ILIKE $${params.length} OR o.phone ILIKE $${params.length} OR CAST(o.id AS TEXT) ILIKE $${params.length})`
      );
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM orders o ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT o.id, o.customer_name, o.phone, o.service_id, s.name AS service_name,
              o.order_date, o.expected_delivery_date, o.status, o.created_at, o.updated_at
       FROM orders o
       LEFT JOIN services s ON o.service_id = s.id
       ${whereClause}
       ORDER BY o.created_at DESC, o.id DESC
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

export const getOrderById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid order ID.');
    }

    const result = await query(
      `SELECT o.id, o.customer_name, o.phone, o.service_id, s.name AS service_name,
              o.order_date, o.expected_delivery_date, o.status, o.created_at, o.updated_at
       FROM orders o
       LEFT JOIN services s ON o.service_id = s.id
       WHERE o.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Order not found.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid order ID.');
    }

    const { status } = req.body;
    const result = await query(
      `UPDATE orders
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Order not found.');
    }

    res.json({
      success: true,
      message: `Order status updated to ${status}.`,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
