import { useCallback, useEffect, useState } from 'react';
import { Search, Star, MessageSquareText } from 'lucide-react';
import { fetchReviews } from '../services/operationsService';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

const RATING_FILTERS = [
  { value: 'All', label: 'All Ratings' },
  { value: '5', label: '5 Stars' },
  { value: '4', label: '4 Stars' },
  { value: '3', label: '3 Stars' },
  { value: '2', label: '2 Stars' },
  { value: '1', label: '1 Star' },
];

const StarRating = ({ rating }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }} aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={15}
        fill={star <= rating ? '#C8A45D' : 'none'}
        color={star <= rating ? '#C8A45D' : '#E9E2E4'}
      />
    ))}
  </div>
);

const ReviewsPage = () => {
  const { showToast } = useToast();

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ totalReviews: 0, averageRating: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('All');

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchReviews({
        search: search.trim() || undefined,
        rating: ratingFilter !== 'All' ? ratingFilter : undefined,
      });
      setReviews(res.data || []);
      setSummary(res.summary || { totalReviews: 0, averageRating: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, ratingFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReviews();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadReviews]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customer Reviews</h1>
          <p className="page-subtitle">
            Ratings and feedback submitted by NiNila boutique customers.
          </p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Reviews</div>
            <div className="stat-value">{summary.totalReviews ?? 0}</div>
          </div>
          <div className="stat-icon">
            <MessageSquareText size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Average Rating</div>
            <div className="stat-value">
              {summary.totalReviews > 0 ? Number(summary.averageRating).toFixed(1) : '0.0'}
            </div>
          </div>
          <div className="stat-icon">
            <Star size={20} fill="#C8A45D" color="#C8A45D" />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search by customer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select filter-select"
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
          >
            {RATING_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-state">Loading customer reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="empty-state">
            <Star size={32} color="#C8A45D" />
            <h4>No customer reviews yet</h4>
            <p>Customer ratings and feedback will appear here once submitted.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '14px' }}>
            {reviews.map((review) => (
              <div
                key={review.id}
                style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '18px 20px',
                  backgroundColor: 'var(--color-white)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginBottom: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--color-text)' }}>
                      {review.customer_name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                      <StarRating rating={review.rating} />
                      {review.service_name && (
                        <span className="badge badge-neutral">{review.service_name}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                    {formatDate(review.created_at)}
                  </div>
                </div>
                <p style={{ margin: '8px 0 0', color: 'var(--color-text)', lineHeight: 1.6 }}>
                  {review.feedback}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsPage;
