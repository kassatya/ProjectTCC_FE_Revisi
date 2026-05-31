// ===== REVIEW - review.js =====

let lapanganList = [];
let allReviews = [];
let filteredReviews = [];

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
    await loadLapangan();
    await loadReviews();

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', e => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    });
});

// ===== LOAD LAPANGAN =====
async function loadLapangan() {
    try {
        const res = await window.api.get('/lapangan');
        lapanganList = res.data?.data || res.data || [];
        const sel = document.getElementById('filterLapangan');
        lapanganList.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.id || l._id;
            opt.textContent = l.nama_lapangan || l.name;
            sel.appendChild(opt);
        });
    } catch (err) {
        showToast('Gagal memuat lapangan.', 'error');
    }
}

// ===== LOAD REVIEWS =====
async function loadReviews() {
    setLoading(true);
    try {
        const res = await window.api.get('/review');
        allReviews = res.data?.data || res.data || [];
        updateStats(allReviews);
        applyFilter();
    } catch (err) {
        const msg = err.response?.data?.message || err.message;
        // Jika endpoint belum ada, tampilkan info yang ramah
        if (err.response?.status === 404 || err.code === 'ERR_NETWORK') {
            document.getElementById('reviewTableBody').innerHTML = `
            <tr><td colspan="7">
              <div class="empty-state">
                <div class="empty-icon">⭐</div>
                <p>Endpoint review belum tersedia di backend.<br>
                   Tambahkan <code>GET /review</code> pada backend untuk menampilkan data.</p>
              </div>
            </td></tr>`;
        } else {
            showToast('Gagal memuat review: ' + msg, 'error');
        }
        updateStats([]);
    } finally {
        setLoading(false);
    }
}

// ===== STATS =====
function updateStats(reviews) {
    document.getElementById('statTotal').textContent = reviews.length;

    const lapanganIds = new Set(reviews.map(r => r.lapanganId || r.lapangan_id));
    document.getElementById('statLapangan').textContent = lapanganIds.size;

    const avg = reviews.length
        ? (reviews.reduce((s, r) => s + (parseFloat(r.rating) || 0), 0) / reviews.length).toFixed(1)
        : '—';
    document.getElementById('statAvgRating').textContent = avg;
}

// ===== FILTER =====
function applyFilter() {
    const lapId = document.getElementById('filterLapangan').value;
    filteredReviews = lapId
        ? allReviews.filter(r => (r.lapanganId || r.lapangan_id) === lapId)
        : [...allReviews];

    renderRatingSummary(filteredReviews, lapId);
    renderTable(filteredReviews);
}

// ===== RATING SUMMARY =====
function renderRatingSummary(reviews, lapId) {
    const card = document.getElementById('ratingSummaryCard');
    if (!reviews.length) { card.style.display = 'none'; return; }

    card.style.display = '';
    const lapangan = lapId ? lapanganList.find(l => (l.id || l._id) === lapId) : null;
    document.getElementById('summaryLapanganName').textContent = lapangan?.nama_lapangan || 'Semua Lapangan';

    const avg = (reviews.reduce((s, r) => s + (parseFloat(r.rating) || 0), 0) / reviews.length).toFixed(1);
    document.getElementById('avgNum').textContent = avg;

    // Count per star
    const counts = [5, 4, 3, 2, 1].map(star => ({
        star,
        count: reviews.filter(r => Math.round(parseFloat(r.rating)) === star).length
    }));
    const max = Math.max(...counts.map(c => c.count), 1);

    document.getElementById('ratingBars').innerHTML = counts.map(({ star, count }) => `
    <div class="rating-bar-wrap">
      <div class="rating-bar-label">${star}★</div>
      <div class="rating-bar-track">
        <div class="rating-bar-fill" style="width:${(count / max * 100).toFixed(1)}%"></div>
      </div>
      <div class="rating-bar-count">${count}</div>
    </div>`).join('');
}

// ===== RENDER TABLE =====
function renderTable(reviews) {
    const tbody = document.getElementById('reviewTableBody');
    document.getElementById('reviewCount').textContent = `${reviews.length} review`;

    if (!reviews.length) {
        tbody.innerHTML = `
      <tr><td colspan="7">
        <div class="empty-state">
          <div class="empty-icon">⭐</div>
          <p>Belum ada review.</p>
        </div>
      </td></tr>`;
        return;
    }

    tbody.innerHTML = reviews.map((r, idx) => {
        const reviewId = r.id || r._id;
        const lapangan = lapanganList.find(l => (l.id || l._id) === (r.lapanganId || r.lapangan_id));
        const lapNama = lapangan?.nama_lapangan || r.lapanganId || '-';
        const penyewa = r.userId || r.user_id || r.user?.username || r.nama_user || '-';
        const rating = parseFloat(r.rating) || 0;
        const stars = renderStars(rating);
        const komentar = r.komentar || r.comment || r.ulasan || '-';
        const tanggal = r.createdAt ? formatDate(r.createdAt) : '-';

        return `
      <tr>
        <td style="color:var(--gray-400);font-size:12px;">${idx + 1}</td>
        <td>
          <div style="font-weight:600;color:var(--gray-800);">${lapNama}</div>
        </td>
        <td>
          <div style="font-weight:500;">${penyewa}</div>
          ${r.user?.email ? `<div style="font-size:11px;color:var(--gray-400);">${r.user.email}</div>` : ''}
        </td>
        <td>
          <div>${stars}</div>
          <div style="font-size:11px;color:var(--gray-400);margin-top:2px;">${rating.toFixed(1)} / 5.0</div>
        </td>
        <td class="comment-cell" title="${komentar}">${komentar}</td>
        <td style="white-space:nowrap;">${tanggal}</td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="confirmDelete('${reviewId}', '${penyewa.replace(/'/g, '&apos;')}')">
            🗑️ Hapus
          </button>
        </td>
      </tr>`;
    }).join('');
}

// ===== STARS =====
function renderStars(rating) {
    const full = Math.floor(rating);
    return `<span class="star-display">` +
        [1, 2, 3, 4, 5].map(i =>
            `<span class="star ${i <= full ? 'filled' : ''}">★</span>`
        ).join('') +
        `</span>`;
}

// ===== DELETE =====
function confirmDelete(reviewId, userName) {
    document.getElementById('deleteReviewUser').textContent = userName;

    const old = document.getElementById('deleteConfirmBtn');
    const fresh = old.cloneNode(true);
    old.replaceWith(fresh);

    fresh.addEventListener('click', async () => {
        setLoading(true);
        try {
            await window.api.delete(`/review/${reviewId}`);
            showToast('Review berhasil dihapus.', 'success');
            closeModal('deleteModal');
            allReviews = allReviews.filter(r => (r.id || r._id) !== reviewId);
            updateStats(allReviews);
            applyFilter();
        } catch (err) {
            showToast('Gagal menghapus review: ' + (err.response?.data?.message || err.message), 'error');
        } finally {
            setLoading(false);
        }
    });

    openModal('deleteModal');
}
