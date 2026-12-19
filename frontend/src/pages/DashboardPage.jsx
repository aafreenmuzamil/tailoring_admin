import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scissors, CheckCircle2, MessageSquare, ShoppingBag } from 'lucide-react';
import { fetchDashboardStats } from '../services/dashboardService';
import { formatCurrency, formatDate } from '../utils/formatters';

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchDashboardStats()
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="loading-state">Loading boutique overview...</div>;
  }

  if (error) {
    return <div className="alert-error">{error}</div>;
  }

  const summary = data?.summary || {};
  const recentServices = data?.recentServices || [];
  const latestEnquiries = data?.latestEnquiries || [];
  const upcomingAppointments = data?.upcomingAppointments || [];
  const recentOrders = data?.recentOrders || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Boutique Overview</h1>
          <p className="page-subtitle">
            Welcome back to NiNila – Tailoring and Designs.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Services</div>
            <div className="stat-value">{summary.totalServices ?? 0}</div>
          </div>
          <div className="stat-icon">
            <Scissors size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Active Services</div>
            <div className="stat-value">{summary.activeServices ?? 0}</div>
          </div>
          <div className="stat-icon">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">New Enquiries</div>
            <div className="stat-value">{summary.newEnquiries ?? 0}</div>
          </div>
          <div className="stat-icon">
            <MessageSquare size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{summary.totalOrders ?? 0}</div>
          </div>
          <div className="stat-icon">
            <ShoppingBag size={20} />
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-header">
            <h3>Recently Added Services</h3>
            <Link to="/services" className="section-link">
              Manage all
            </Link>
          </div>
          {recentServices.length === 0 ? (
            <div className="empty-state">No services added yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentServices.map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{s.category}</td>
                      <td>{formatCurrency(s.starting_price)}</td>
                      <td>
                        <span className={`badge ${s.is_active ? 'badge-success' : 'badge-neutral'}`}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Latest Customer Enquiries</h3>
            <Link to="/enquiries" className="section-link">
              View all
            </Link>
          </div>
          {latestEnquiries.length === 0 ? (
            <div className="empty-state">No customer enquiries yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {latestEnquiries.map((e) => (
                    <tr key={e.id}>
                      <td>{e.customer_name}</td>
                      <td>{e.service_name || 'General'}</td>
                      <td>{formatDate(e.created_at)}</td>
                      <td>
                        <span className="badge badge-info">{e.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Upcoming Appointments</h3>
            <Link to="/appointments" className="section-link">
              View all
            </Link>
          </div>
          {upcomingAppointments.length === 0 ? (
            <div className="empty-state">No upcoming appointments scheduled.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>Date &amp; Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingAppointments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.customer_name}</td>
                      <td>{a.service_name || 'Consultation'}</td>
                      <td>
                        {formatDate(a.appointment_date)} · {a.appointment_time}
                      </td>
                      <td>
                        <span className="badge badge-warning">{a.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Recent Orders</h3>
            <Link to="/orders" className="section-link">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="empty-state">No orders recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.customer_name}</td>
                      <td>{o.service_name || 'Tailoring'}</td>
                      <td>
                        <span className="badge badge-neutral">{o.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
