import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getAppointments = async (req, res, next) => {
  try {
    const date = req.query.date ? req.query.date.trim() : '';
    const status = req.query.status ? req.query.status.trim() : '';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (date) {
      params.push(date);
      conditions.push(`a.appointment_date = $${params.length}`);
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`a.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM appointments a ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT a.id, a.customer_name, a.phone, a.service_id, s.name AS service_name,
              a.appointment_date, a.appointment_time, a.status, a.created_at
       FROM appointments a
       LEFT JOIN services s ON a.service_id = s.id
       ${whereClause}
       ORDER BY a.appointment_date ASC, a.appointment_time ASC, a.id DESC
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

export const getAppointmentById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid appointment ID.');
    }

    const result = await query(
      `SELECT a.id, a.customer_name, a.phone, a.service_id, s.name AS service_name,
              a.appointment_date, a.appointment_time, a.status, a.created_at
       FROM appointments a
       LEFT JOIN services s ON a.service_id = s.id
       WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Appointment not found.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid appointment ID.');
    }

    const { status } = req.body;
    const result = await query(
      `UPDATE appointments
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Appointment not found.');
    }

    res.json({
      success: true,
      message: `Appointment marked as ${status}.`,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
