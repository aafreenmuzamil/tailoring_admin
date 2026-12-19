import { useCallback, useEffect, useState } from 'react';
import { Search, ShoppingBag, Eye, X } from 'lucide-react';
import { fetchOrders, updateOrderStatus } from '../services/operationsService';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

const ORDER_STATUSES = ['Received', 'In Progress', 'Ready', 'Delivered'];

const STATUS_BADGE = {
  Received: 'badge-info',
  'In Progress': 'badge-warning',
  Ready: 'badge-success',
  Delivered: 'badge-neutral',
};

const OrdersPage = () => {
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchOrders({
        search: search.trim() || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setOrders(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrders();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      setUpdating(true);
      await updateOrderStatus(id, newStatus);
      showToast(`Order #${id} updated to ${newStatus}.`);
      if (selected?.id === id) {
        setSelected({ ...selected, status: newStatus });
      }
      loadOrders();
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
          <h1>Orders</h1>
          <p className="page-subtitle">
            Track tailoring orders from receipt through delivery.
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
              placeholder="Search by order ID, customer name, or phone..."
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
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-state">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={32} color="#C9A15A" />
            <h4>No orders found</h4>
            <p>Customer tailoring orders will appear here once created.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer Name</th>
                  <th>Service Name</th>
                  <th>Order Date</th>
                  <th>Expected Delivery</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 600 }}>#{order.id}</td>
                    <td>{order.customer_name}</td>
                    <td>{order.service_name || 'Tailoring'}</td>
                    <td>{formatDate(order.order_date)}</td>
                    <td>{formatDate(order.expected_delivery_date)}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[order.status] || 'badge-neutral'}`}>
                        {order.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelected(order)}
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
              <h3>Order #{selected.id}</h3>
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
                  <div className="stat-label">Service</div>
                  <div style={{ marginTop: '4px' }}>{selected.service_name || 'Tailoring'}</div>
                </div>
                <div>
                  <div className="stat-label">Order Date</div>
                  <div style={{ marginTop: '4px' }}>{formatDate(selected.order_date)}</div>
                </div>
              </div>

              <div className="form-group">
                <div className="stat-label">Expected Delivery Date</div>
                <div style={{ marginTop: '4px' }}>{formatDate(selected.expected_delivery_date)}</div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Order Status</label>
                <select
                  className="select"
                  value={selected.status}
                  disabled={updating}
                  onChange={(e) => handleStatusChange(selected.id, e.target.value)}
                >
                  {ORDER_STATUSES.map((st) => (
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

export default OrdersPage;
