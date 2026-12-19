import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Scissors, X } from 'lucide-react';
import {
  fetchServices,
  createService,
  updateService,
  deleteService,
} from '../services/serviceApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency, getImageUrl } from '../utils/formatters';

const SERVICE_CATEGORIES = [
  'Embroidery',
  'Bridal & Designer',
  'Blouse Tailoring',
  'Saree Services',
  'Custom Dresses',
  'Art & Painting',
];

const INITIAL_FORM = {
  name: '',
  category: 'Embroidery',
  description: '',
  starting_price: '',
  estimated_duration: '',
  is_active: true,
};

const ServicesPage = () => {
  const { showToast } = useToast();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchServices({
        search: search.trim() || undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      });
      setServices(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadServices();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadServices]);

  const openAddModal = () => {
    setEditingService(null);
    setForm(INITIAL_FORM);
    setImageFile(null);
    setImagePreview(null);
    setModalOpen(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setForm({
      name: service.name || '',
      category: service.category || 'Embroidery',
      description: service.description || '',
      starting_price: service.starting_price ?? '',
      estimated_duration: service.estimated_duration || '',
      is_active: Boolean(service.is_active),
    });
    setImageFile(null);
    setImagePreview(getImageUrl(service.image_url));
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Service name is required.', 'error');
      return;
    }
    if (!form.category.trim()) {
      showToast('Category is required.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('name', form.name.trim());
    formData.append('category', form.category.trim());
    formData.append('description', form.description.trim());
    if (form.starting_price !== '') {
      formData.append('starting_price', form.starting_price);
    }
    formData.append('estimated_duration', form.estimated_duration.trim());
    formData.append('is_active', String(form.is_active));
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSaving(true);
      if (editingService) {
        await updateService(editingService.id, formData);
        showToast('Service updated successfully.');
      } else {
        await createService(formData);
        showToast('New service added successfully.');
      }
      setModalOpen(false);
      loadServices();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (service) => {
    const formData = new FormData();
    formData.append('name', service.name);
    formData.append('category', service.category);
    formData.append('description', service.description || '');
    if (service.starting_price !== null && service.starting_price !== undefined) {
      formData.append('starting_price', service.starting_price);
    }
    formData.append('estimated_duration', service.estimated_duration || '');
    formData.append('is_active', String(!service.is_active));

    try {
      await updateService(service.id, formData);
      showToast(
        `${service.name} is now ${!service.is_active ? 'active' : 'inactive'}.`
      );
      loadServices();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await deleteService(deleteTarget.id);
      showToast(res.message || 'Service removed.');
      setDeleteTarget(null);
      loadServices();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Manage Services</h1>
          <p className="page-subtitle">
            Active services are automatically displayed on the NiNila customer website.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={17} />
          <span>Add New Service</span>
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search services by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {SERVICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-state">Loading services...</div>
        ) : services.length === 0 ? (
          <div className="empty-state">
            <Scissors size={32} color="#C9A15A" />
            <h4>No services found</h4>
            <p>Try adjusting your search or add a new tailoring service.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Service Name</th>
                  <th>Category</th>
                  <th>Starting Price</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => {
                  const imgUrl = getImageUrl(service.image_url);
                  return (
                    <tr key={service.id}>
                      <td>
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={service.name}
                            className="service-thumb"
                          />
                        ) : (
                          <div className="service-thumb-placeholder">
                            <Scissors size={18} />
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{service.name}</div>
                        {service.estimated_duration && (
                          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                            Est. {service.estimated_duration}
                          </div>
                        )}
                      </td>
                      <td>{service.category}</td>
                      <td>{formatCurrency(service.starting_price)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(service)}
                          className={`badge ${
                            service.is_active ? 'badge-success' : 'badge-neutral'
                          }`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          title="Click to toggle active status"
                        >
                          {service.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => openEditModal(service)}
                            title="Edit service"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon danger"
                            onClick={() => setDeleteTarget(service)}
                            title="Delete service"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingService ? 'Edit Service' : 'Add New Service'}</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service Name *</label>
                  <input
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Bridal Aari Blouse"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="select"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {SERVICE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Starting Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input"
                      value={form.starting_price}
                      onChange={(e) =>
                        setForm({ ...form, starting_price: e.target.value })
                      }
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Duration</label>
                    <input
                      type="text"
                      className="input"
                      value={form.estimated_duration}
                      onChange={(e) =>
                        setForm({ ...form, estimated_duration: e.target.value })
                      }
                      placeholder="e.g., 5-7 days"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Visibility Status</label>
                    <select
                      className="select"
                      value={form.is_active ? 'active' : 'inactive'}
                      onChange={(e) =>
                        setForm({ ...form, is_active: e.target.value === 'active' })
                      }
                    >
                      <option value="active">Active (Visible on Website)</option>
                      <option value="inactive">Inactive (Hidden)</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    placeholder="Describe the tailoring craft and details..."
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Service Image</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageChange}
                  />
                  {imagePreview && (
                    <div style={{ marginTop: '10px' }}>
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{
                          width: '100%',
                          maxHeight: '180px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid var(--color-border)',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingService ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delete Service</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setDeleteTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0 }}>
                Are you sure you want to remove <strong>{deleteTarget.name}</strong>?
                If it is linked to existing orders or enquiries, it will be safely archived.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Removing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesPage;
