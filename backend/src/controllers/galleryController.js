import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getGalleryItems = async (req, res, next) => {
  try {
    const category = req.query.category ? req.query.category.trim() : '';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM gallery ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT id, title, category, description, image_url, created_at, updated_at
       FROM gallery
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

export const createGalleryItem = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Design image is required.');
    }

    const { title, category, description = null } = req.body;
    const imageUrl = `/uploads/${req.file.filename}`;

    const result = await query(
      `INSERT INTO gallery (title, category, description, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [title, category, description || null, imageUrl]
    );

    res.status(201).json({
      success: true,
      message: 'Design added to gallery.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateGalleryItem = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid gallery item ID.');
    }

    const existingRes = await query('SELECT * FROM gallery WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) {
      throw new ApiError(404, 'Gallery item not found.');
    }

    const existing = existingRes.rows[0];
    const {
      title = existing.title,
      category = existing.category,
      description = existing.description,
    } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : existing.image_url;

    const result = await query(
      `UPDATE gallery
       SET title = $1, category = $2, description = $3, image_url = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [title, category, description || null, imageUrl, id]
    );

    res.json({
      success: true,
      message: 'Gallery item updated successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const deleteGalleryItem = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid gallery item ID.');
    }

    const result = await query('DELETE FROM gallery WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      throw new ApiError(404, 'Gallery item not found.');
    }

    res.json({
      success: true,
      message: 'Gallery item deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
