import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, MessageSquare, X } from 'lucide-react';
import { fetchEnquiries, updateEnquiryStatus } from '../services/operationsService';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

const ENQUIRY_STATUSES = ['New', 'Contacted', 'Confirmed', 'Closed'];

const STATUS_BADGE = {
  New: 'badge-info',
  Contacted: 'badge-warning',
  Confirmed: 'badge-success',
  Closed: 'badge-neutral',
};

const EnquiriesPage = () => {
  const { showToast } = useToast();

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadEnquiries = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchEnquiries({
        search: search.trim() || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setEnquiries(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEnquiries();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadEnquiries]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      setUpdating(true);
      await updateEnquiryStatus(id, newStatus);
      showToast(`Enquiry marked as ${newStatus}.`);
      if (selected?.id === id) {
        setSelected({ ...selected, status: newStatus });
      }
      loadEnquiries();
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
          <h1>Customer Enquiries</h1>
          <p className="page-subtitle">
            Review incoming tailoring enquiries and track follow-ups.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search by customer name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-state">Loading enquiries...</div>
        ) : enquiries.length === 0 ? (
          <div className="empty-state">
            <MessageSquare size={32} color="#C9A15A" />
            <h4>No enquiries found</h4>
            <p>Customer enquiries submitted from the website will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Phone Number</th>
                  <th>Requested Service</th>
                  <th>Enquiry Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.customer_name}</td>
                    <td>{item.phone}</td>
                    <td>{item.service_name || 'General Enquiry'}</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[item.status] || 'badge-neutral'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelected(item)}
                      >
                        <Eye size={14} />
                        <span>View Details</span>
                      </button>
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
              <h3>Enquiry Details</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelected(null)}
              >
                <X size={16} />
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
                  <div className="stat-label">Requested Service</div>
                  <div style={{ marginTop: '4px' }}>{selected.service_name || 'General Enquiry'}</div>
                </div>
                <div>
                  <div className="stat-label">Date</div>
                  <div style={{ marginTop: '4px' }}>{formatDate(selected.created_at)}</div>
                </div>
              </div>

              <div className="form-group">
                <div className="stat-label">Customer Message</div>
                <p
                  style={{
                    marginTop: '6px',
                    padding: '12px',
                    backgroundColor: 'var(--color-ivory)',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  {selected.message || 'No message provided.'}
                </p>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Update Status</label>
                <select
                  className="select"
                  value={selected.status}
                  disabled={updating}
                  onChange={(e) => handleStatusChange(selected.id, e.target.value)}
                >
                  {ENQUIRY_STATUSES.map((st) => (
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

export default EnquiriesPage;
