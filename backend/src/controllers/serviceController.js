import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getServices = async (req, res, next) => {
  try {
    const isAdmin = Boolean(req.admin);
    const includeInactive = isAdmin && req.query.includeInactive === 'true';

    const search = req.query.search ? req.query.search.trim() : '';
    const category = req.query.category ? req.query.category.trim() : '';
    const status = req.query.status ? req.query.status.trim().toLowerCase() : '';

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = ['is_archived = FALSE'];
    const params = [];

    if (!includeInactive) {
      conditions.push('is_active = TRUE');
    } else if (status === 'active') {
      conditions.push('is_active = TRUE');
    } else if (status === 'inactive') {
      conditions.push('is_active = FALSE');
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM services ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT id, name, category, description, image_url, starting_price, estimated_duration, is_active, created_at, updated_at
       FROM services
       ${whereClause}
       ORDER BY created_at DESC, id DESC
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

export const getServiceById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid service ID.');
    }

    const isAdmin = Boolean(req.admin);
    const sql = isAdmin
      ? 'SELECT * FROM services WHERE id = $1 AND is_archived = FALSE'
      : 'SELECT * FROM services WHERE id = $1 AND is_active = TRUE AND is_archived = FALSE';

    const result = await query(sql, [id]);
    if (result.rows.length === 0) {
      throw new ApiError(404, 'Service not found.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const createService = async (req, res, next) => {
  try {
    const {
      name,
      category,
      description = null,
      starting_price = null,
      estimated_duration = null,
      is_active = true,
    } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const parsedPrice =
      starting_price !== null && starting_price !== '' ? Number(starting_price) : null;

    const result = await query(
      `INSERT INTO services (name, category, description, image_url, starting_price, estimated_duration, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name,
        category,
        description || null,
        imageUrl,
        parsedPrice,
        estimated_duration || null,
        Boolean(is_active),
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Service created successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid service ID.');
    }

    const existingRes = await query(
      'SELECT * FROM services WHERE id = $1 AND is_archived = FALSE',
      [id]
    );
    if (existingRes.rows.length === 0) {
      throw new ApiError(404, 'Service not found.');
    }

    const existing = existingRes.rows[0];
    const {
      name = existing.name,
      category = existing.category,
      description = existing.description,
      starting_price,
      estimated_duration = existing.estimated_duration,
      is_active,
    } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : existing.image_url;
    const parsedPrice =
      starting_price === undefined
        ? existing.starting_price
        : starting_price === null || starting_price === ''
        ? null
        : Number(starting_price);

    const parsedActive =
      is_active === undefined ? existing.is_active : Boolean(is_active);

    const result = await query(
      `UPDATE services
       SET name = $1,
           category = $2,
           description = $3,
           image_url = $4,
           starting_price = $5,
           estimated_duration = $6,
           is_active = $7,
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [
        name,
        category,
        description || null,
        imageUrl,
        parsedPrice,
        estimated_duration || null,
        parsedActive,
        id,
      ]
    );

    res.json({
      success: true,
      message: 'Service updated successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid service ID.');
    }

    const existingRes = await query(
      'SELECT id, name FROM services WHERE id = $1 AND is_archived = FALSE',
      [id]
    );
    if (existingRes.rows.length === 0) {
      throw new ApiError(404, 'Service not found.');
    }

    // Check if referenced by orders, enquiries, or appointments
    const refCheck = await query(
      `SELECT
        (SELECT COUNT(*)::int FROM orders WHERE service_id = $1) AS orders_count,
        (SELECT COUNT(*)::int FROM enquiries WHERE service_id = $1) AS enquiries_count,
        (SELECT COUNT(*)::int FROM appointments WHERE service_id = $1) AS appointments_count`,
      [id]
    );

    const { orders_count, enquiries_count, appointments_count } = refCheck.rows[0];
    const hasReferences = orders_count > 0 || enquiries_count > 0 || appointments_count > 0;

    if (hasReferences) {
      await query(
        `UPDATE services
         SET is_archived = TRUE, is_active = FALSE, updated_at = NOW()
         WHERE id = $1`,
        [id]
      );
      return res.json({
        success: true,
        archived: true,
        message: 'Service is referenced by existing records and has been archived.',
      });
    }

    await query('DELETE FROM services WHERE id = $1', [id]);

    res.json({
      success: true,
      archived: false,
      message: 'Service deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
