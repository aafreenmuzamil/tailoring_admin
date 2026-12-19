import { useCallback, useEffect, useState } from 'react';
import { Calendar, Check, X as XIcon, Eye } from 'lucide-react';
import {
  fetchAppointments,
  updateAppointmentStatus,
} from '../services/operationsService';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

const APPOINTMENT_STATUSES = ['Pending', 'Approved', 'Rejected', 'Completed'];

const STATUS_BADGE = {
  Pending: 'badge-warning',
  Approved: 'badge-success',
  Rejected: 'badge-danger',
  Completed: 'badge-info',
};

const AppointmentsPage = () => {
  const { showToast } = useToast();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchAppointments({
        date: dateFilter || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setAppointments(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, statusFilter, showToast]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      setUpdating(true);
      await updateAppointmentStatus(id, newStatus);
      showToast(`Appointment ${newStatus.toLowerCase()}.`);
      if (selected?.id === id) {
        setSelected({ ...selected, status: newStatus });
      }
      loadAppointments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="page-subtitle">
            Manage boutique fitting and consultation appointments.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              className="input"
              style={{ width: 'auto' }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDateFilter('')}
              >
                Clear Date
              </button>
            )}
          </div>

          <select
            className="select filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {APPOINTMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-state">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <Calendar size={32} color="#C9A15A" />
            <h4>No appointments found</h4>
            <p>Scheduled customer appointments will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Phone Number</th>
                  <th>Requested Service</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.customer_name}</td>
                    <td>{item.phone}</td>
                    <td>{item.service_name || 'Consultation'}</td>
                    <td>{formatDate(item.appointment_date)}</td>
                    <td>{item.appointment_time}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[item.status] || 'badge-neutral'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        {item.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              className="btn-icon"
                              onClick={() => handleStatusChange(item.id, 'Approved')}
                              title="Approve appointment"
                              disabled={updating}
                            >
                              <Check size={15} color="#56866D" />
                            </button>
                            <button
                              type="button"
                              className="btn-icon danger"
                              onClick={() => handleStatusChange(item.id, 'Rejected')}
                              title="Reject appointment"
                              disabled={updating}
                            >
                              <XIcon size={15} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelected(item)}
                        >
                          <Eye size={14} />
                          <span>Details</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Appointment Details</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelected(null)}
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-row" style={{ marginBottom: '14px' }}>
                <div>
                  <div className="stat-label">Customer</div>
                  <div style={{ fontWeight: 600, marginTop: '4px' }}>{selected.customer_name}</div>
                </div>
                <div>
                  <div className="stat-label">Phone</div>
                  <div style={{ marginTop: '4px' }}>{selected.phone}</div>
                </div>
              </div>

              <div className="form-row" style={{ marginBottom: '14px' }}>
                <div>
                  <div className="stat-label">Service</div>
                  <div style={{ marginTop: '4px' }}>{selected.service_name || 'Consultation'}</div>
                </div>
                <div>
                  <div className="stat-label">Date &amp; Time</div>
                  <div style={{ marginTop: '4px' }}>
                    {formatDate(selected.appointment_date)} at {selected.appointment_time}
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Appointment Status</label>
                <select
                  className="select"
                  value={selected.status}
                  disabled={updating}
                  onChange={(e) => handleStatusChange(selected.id, e.target.value)}
                >
                  {APPOINTMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelected(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
