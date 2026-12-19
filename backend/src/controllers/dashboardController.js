import { query } from '../config/db.js';

export const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      servicesCountRes,
      activeServicesCountRes,
      newEnquiriesCountRes,
      totalOrdersCountRes,
      recentServicesRes,
      latestEnquiriesRes,
      upcomingAppointmentsRes,
      recentOrdersRes,
    ] = await Promise.all([
      query('SELECT COUNT(*)::int AS count FROM services WHERE is_archived = FALSE'),
      query('SELECT COUNT(*)::int AS count FROM services WHERE is_archived = FALSE AND is_active = TRUE'),
      query("SELECT COUNT(*)::int AS count FROM enquiries WHERE status = 'New'"),
      query('SELECT COUNT(*)::int AS count FROM orders'),
      query(
        `SELECT id, name, category, starting_price, is_active, image_url, created_at
         FROM services
         WHERE is_archived = FALSE
         ORDER BY created_at DESC
         LIMIT 5`
      ),
      query(
        `SELECT e.id, e.customer_name, e.phone, e.status, e.created_at, s.name AS service_name
         FROM enquiries e
         LEFT JOIN services s ON e.service_id = s.id
         ORDER BY e.created_at DESC
         LIMIT 5`
      ),
      query(
        `SELECT a.id, a.customer_name, a.phone, a.appointment_date, a.appointment_time, a.status, s.name AS service_name
         FROM appointments a
         LEFT JOIN services s ON a.service_id = s.id
         WHERE a.appointment_date >= CURRENT_DATE AND a.status IN ('Pending', 'Approved')
         ORDER BY a.appointment_date ASC, a.appointment_time ASC
         LIMIT 5`
      ),
      query(
        `SELECT o.id, o.customer_name, o.order_date, o.expected_delivery_date, o.status, s.name AS service_name
         FROM orders o
         LEFT JOIN services s ON o.service_id = s.id
         ORDER BY o.created_at DESC
         LIMIT 5`
      ),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalServices: servicesCountRes.rows[0].count,
          activeServices: activeServicesCountRes.rows[0].count,
          newEnquiries: newEnquiriesCountRes.rows[0].count,
          totalOrders: totalOrdersCountRes.rows[0].count,
        },
        recentServices: recentServicesRes.rows,
        latestEnquiries: latestEnquiriesRes.rows,
        upcomingAppointments: upcomingAppointmentsRes.rows,
        recentOrders: recentOrdersRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};
