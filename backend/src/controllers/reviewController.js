import { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getReviews = async (req, res, next) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';
    const ratingParam = req.query.rating ? parseInt(req.query.rating, 10) : null;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`r.customer_name ILIKE $${params.length}`);
    }

    if (ratingParam && ratingParam >= 1 && ratingParam <= 5) {
      params.push(ratingParam);
      conditions.push(`r.rating = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [statsRes, countRes, listRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total_reviews,
                COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float AS average_rating
         FROM reviews`
      ),
      query(`SELECT COUNT(*)::int AS total FROM reviews r ${whereClause}`, params),
      query(
        `SELECT r.id, r.customer_name, r.rating, r.feedback, r.service_id,
                s.name AS service_name, r.created_at
         FROM reviews r
         LEFT JOIN services s ON r.service_id = s.id
         ${whereClause}
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    const total = countRes.rows[0].total;

    res.json({
      success: true,
      summary: {
        totalReviews: statsRes.rows[0].total_reviews,
        averageRating: statsRes.rows[0].average_rating,
      },
      data: listRes.rows,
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

export const getReviewById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new ApiError(400, 'Invalid review ID.');
    }

    const result = await query(
      `SELECT r.id, r.customer_name, r.rating, r.feedback, r.service_id,
              s.name AS service_name, r.created_at
       FROM reviews r
       LEFT JOIN services s ON r.service_id = s.id
       WHERE r.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(404, 'Review not found.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const createReview = async (req, res, next) => {
  try {
    const { customer_name, rating, feedback, service_id = null } = req.body;

    const result = await query(
      `INSERT INTO reviews (customer_name, rating, feedback, service_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, customer_name, rating, feedback, service_id, created_at`,
      [customer_name.trim(), rating, feedback.trim(), service_id || null]
    );

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
