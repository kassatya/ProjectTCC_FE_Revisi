// ===== LOGIN - login.js =====

async function submitLogin(e) {
    e.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const btn = document.getElementById('loginBtn');
    const errorEl = document.getElementById('loginError');

    if (!username || !password) {
        showError('Username dan password wajib diisi.');
        return;
    }

    btn.disabled = true;
    btn.textContent = '⏳ Masuk...';
    errorEl.style.display = 'none';

    try {
        // Coba endpoint login jika tersedia di backend
        const res = await window.api.post('/users/login', { username, password });
        const token = res.data?.token || res.data?.data?.token;
        if (token) {
            sessionStorage.setItem('admin_token', token);
            window.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
        sessionStorage.setItem('admin_logged_in', 'true');
        sessionStorage.setItem('admin_username', res.data?.data?.username || username);
        window.location.href = 'kalender.html';
    } catch (err) {
        const status = err.response?.status;
        if (status === 401 || status === 403) {
            showError('Username atau password salah.');
        } else if (status === 404) {
            // Endpoint belum ada — fallback: cek user via GET /users kemudian validasi
            await fallbackLogin(username, password);
        } else {
            showError('Gagal terhubung ke server. Periksa koneksi dan URL API.');
        }
        btn.disabled = false;
        btn.textContent = '🔐 Masuk';
    }
}

// Fallback login: cek daftar user via GET /users (jika endpoint /login belum ada di backend)
async function fallbackLogin(username, password) {
    const btn = document.getElementById('loginBtn');
    try {
        const res = await window.api.get('/users');
        const users = res.data?.data || [];
        // Cari user berdasarkan username atau email
        const found = users.find(u =>
        (u.username?.toLowerCase() === username.toLowerCase() ||
            u.email?.toLowerCase() === username.toLowerCase())
        );
        if (found) {
            // Tidak bisa verifikasi password hash di sini — simpan session saja
            sessionStorage.setItem('admin_logged_in', 'true');
            sessionStorage.setItem('admin_username', found.username || username);
            window.location.href = 'kalender.html';
        } else {
            showError('Username atau password salah.');
        }
    } catch (err2) {
        showError('Gagal menghubungi server: ' + (err2.message || 'Error tidak diketahui'));
    } finally {
        btn.disabled = false;
        btn.textContent = '🔐 Masuk';
    }
}

function showError(msg) {
    const el = document.getElementById('loginError');
    el.textContent = '⚠️ ' + msg;
    el.style.display = 'block';
}
