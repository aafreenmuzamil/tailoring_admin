import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Image as ImageIcon, X } from 'lucide-react';
import {
  fetchGalleryItems,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
} from '../services/galleryService';
import { useToast } from '../context/ToastContext';
import { getImageUrl } from '../utils/formatters';

const GALLERY_CATEGORIES = [
  'Bridal Blouse',
  'Aari Embroidery',
  'Hand Embroidery',
  'Saree Designs',
  'Fabric Painting',
  'Other Designs',
];

const INITIAL_FORM = {
  title: '',
  category: 'Bridal Blouse',
  description: '',
};

const GalleryPage = () => {
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadGallery = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchGalleryItems({
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      });
      setItems(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, showToast]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setImageFile(null);
    setImagePreview(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      category: item.category || 'Bridal Blouse',
      description: item.description || '',
    });
    setImageFile(null);
    setImagePreview(getImageUrl(item.image_url));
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
    if (!form.title.trim()) {
      showToast('Design title is required.', 'error');
      return;
    }
    if (!editingItem && !imageFile) {
      showToast('Please select an image to upload.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('category', form.category);
    formData.append('description', form.description.trim());
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSaving(true);
      if (editingItem) {
        await updateGalleryItem(editingItem.id, formData);
        showToast('Design updated successfully.');
      } else {
        await createGalleryItem(formData);
        showToast('Design added to gallery.');
      }
      setModalOpen(false);
      loadGallery();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteGalleryItem(deleteTarget.id);
      showToast('Design deleted from gallery.');
      setDeleteTarget(null);
      loadGallery();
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
          <h1>Design Gallery</h1>
          <p className="page-subtitle">
            Curate showcase photography of NiNila's bridal, embroidery, and custom creations.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={17} />
          <span>Upload Design</span>
        </button>
      </div>

      <div className="toolbar">
        <select
          className="select filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          {GALLERY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-state">Loading design gallery...</div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <ImageIcon size={32} color="#C9A15A" />
          <h4>No designs uploaded yet</h4>
          <p>Upload your first boutique design image to showcase your craft.</p>
        </div>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => (
            <div key={item.id} className="gallery-card">
              <img
                src={getImageUrl(item.image_url)}
                alt={item.title}
                className="gallery-img"
              />
              <div className="gallery-body">
                <span className="badge badge-neutral" style={{ alignSelf: 'flex-start', marginBottom: '8px' }}>
                  {item.category}
                </span>
                <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>{item.title}</h4>
                {item.description && (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                    {item.description}
                  </p>
                )}
                <div className="gallery-actions">
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => openEditModal(item)}
                    title="Edit design"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger"
                    onClick={() => setDeleteTarget(item)}
                    title="Delete design"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? 'Edit Design' : 'Upload Design'}</h3>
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
                  <label className="form-label">Design Title *</label>
                  <input
                    type="text"
                    className="input"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Zardosi Bridal Blouse"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional notes about fabric, embroidery, or motif..."
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    Design Image {editingItem ? '(optional to replace)' : '*'}
                  </label>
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
                          maxHeight: '200px',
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
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Upload Design'}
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
              <h3>Delete Design</h3>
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
                Are you sure you want to delete <strong>{deleteTarget.title}</strong> from the gallery?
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
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryPage;
