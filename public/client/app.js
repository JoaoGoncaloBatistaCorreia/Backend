// Base API URLs (relative since we serve from the same origin)
const API_BASE = '';

// App State
let token = localStorage.getItem('token') || '';
let currentUser = null;
let currentView = 'feed';
let feedFilter = 'all'; // 'all' or 'following'
let activeCommentsTweetId = null;
let imageUploadFile = null;

// Parse stored user safely
try {
  currentUser = JSON.parse(localStorage.getItem('user') || 'null');
} catch (e) {
  currentUser = null;
}

// ----------------------------------------------------
// HTTP Logger Console Implementation
// ----------------------------------------------------
function appendLogEntry(logId, method, url, status, requestPayload) {
  const container = document.getElementById('log-console-container');
  
  // Remove placeholder if present
  if (container.innerHTML.includes('Nenhum pedido executado ainda')) {
    container.innerHTML = '';
  }

  const logItem = document.createElement('div');
  logItem.className = `log-item ${method}`;
  logItem.id = logId;
  
  logItem.innerHTML = `
    <div class="log-item-header">
      <span class="log-method">${method}</span>
      <span class="log-status ${status === 'Pending...' ? '' : (status >= 200 && status < 300 ? 'success' : 'error')}">${status}</span>
    </div>
    <div class="log-path">${url}</div>
    <div class="log-payload-toggle" onclick="toggleLogDetails('${logId}')">Ver Detalhes { }</div>
    <div class="log-details" id="details-${logId}">
      <strong>Request Body:</strong>
      <pre>${requestPayload || 'None'}</pre>
      <hr style="margin: 0.5rem 0; border-color: rgba(255,255,255,0.1);">
      <strong>Response Body:</strong>
      <pre class="response-pre">Waiting...</pre>
    </div>
  `;
  
  container.insertBefore(logItem, container.firstChild);
}

function updateLogEntry(logId, status, responsePayload, isError = false) {
  const logItem = document.getElementById(logId);
  if (!logItem) return;

  const statusSpan = logItem.querySelector('.log-status');
  if (statusSpan) {
    statusSpan.textContent = status;
    statusSpan.className = `log-status ${!isError && status >= 200 && status < 300 ? 'success' : 'error'}`;
  }

  const detailsDiv = document.getElementById(`details-${logId}`);
  if (detailsDiv) {
    const resPre = detailsDiv.querySelector('.response-pre');
    if (resPre) {
      resPre.textContent = responsePayload;
    }
  }
}

function toggleLogDetails(logId) {
  const details = document.getElementById(`details-${logId}`);
  if (details) {
    details.style.display = details.style.display === 'block' ? 'none' : 'block';
  }
}

function clearLogs() {
  document.getElementById('log-console-container').innerHTML = `
    <div style="color: var(--text-muted); font-size: 0.75rem; text-align: center; margin-top: 2rem;">
      Nenhum pedido executado ainda.<br>Interaja com o cliente para ver logs HTTP em tempo real.
    </div>
  `;
}

// ----------------------------------------------------
// Custom Fetch wrapper with auto-logging
// ----------------------------------------------------
async function apiCall(endpoint, options = {}) {
  options.headers = options.headers || {};
  
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }
  
  // Format body payload for display
  let reqBodyLog = '';
  if (options.body) {
    if (options.body instanceof FormData) {
      reqBodyLog = '[FormData Object]\n';
      for (let [key, value] of options.body.entries()) {
        reqBodyLog += `  ${key}: ${value instanceof File ? `File (${value.name}, ${value.size}B)` : value}\n`;
      }
    } else {
      reqBodyLog = typeof options.body === 'string' ? options.body : JSON.stringify(options.body, null, 2);
    }
  }

  const logId = 'log-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  appendLogEntry(logId, options.method || 'GET', endpoint, 'Pending...', reqBodyLog);

  try {
    const response = await fetch(endpoint, options);
    const contentType = response.headers.get('content-type');
    let resData;
    
    if (contentType && contentType.includes('application/json')) {
      resData = await response.clone().json();
      updateLogEntry(logId, response.status, JSON.stringify(resData, null, 2));
    } else {
      resData = await response.clone().text();
      updateLogEntry(logId, response.status, resData);
    }

    if (!response.ok) {
      // Throw an error with the backend message if available
      const errMsg = (resData && resData.message) ? resData.message : `HTTP Error ${response.status}`;
      throw new Error(errMsg);
    }

    return resData;
  } catch (error) {
    updateLogEntry(logId, 'FAIL', error.message, true);
    showToast(error.message, 'error');
    throw error;
  }
}

// ----------------------------------------------------
// Toast Notification System
// ----------------------------------------------------
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-alerts-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = type === 'success' ? '✓' : '✗';
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ----------------------------------------------------
// Form Switching & UI Views navigation
// ----------------------------------------------------
function toggleAuthForms(showSignup) {
  document.getElementById('card-login').style.display = showSignup ? 'none' : 'block';
  document.getElementById('card-signup').style.display = showSignup ? 'block' : 'none';
}

function switchView(viewName) {
  if (!token) {
    document.getElementById('view-auth').style.display = 'flex';
    document.getElementById('app-sidebar').style.display = 'none';
    document.getElementById('mobile-navigation').style.display = 'none';
    document.getElementById('view-feed').style.display = 'none';
    document.getElementById('view-users').style.display = 'none';
    document.getElementById('view-profile').style.display = 'none';
    document.getElementById('view-admin').style.display = 'none';
    return;
  }

  // Update tabs states
  const tabs = ['feed', 'users', 'profile', 'admin'];
  tabs.forEach(t => {
    const el = document.getElementById(`nav-${t}`);
    const mobEl = document.getElementById(`mobile-nav-${t}`);
    if (el) el.classList.remove('active');
    if (mobEl) mobEl.classList.remove('active');
  });

  const activeTab = document.getElementById(`nav-${viewName}`);
  const activeMobTab = document.getElementById(`mobile-nav-${viewName}`);
  if (activeTab) activeTab.classList.add('active');
  if (activeMobTab) activeMobTab.classList.add('active');

  // Hide all screens
  document.getElementById('view-auth').style.display = 'none';
  document.getElementById('view-feed').style.display = 'none';
  document.getElementById('view-users').style.display = 'none';
  document.getElementById('view-profile').style.display = 'none';
  document.getElementById('view-admin').style.display = 'none';

  // Show active screen
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) targetView.style.display = 'block';

  currentView = viewName;

  // Execute view-specific initialization
  if (viewName === 'feed') {
    fetchFeed();
  } else if (viewName === 'users') {
    fetchUsersDirectory();
  } else if (viewName === 'profile') {
    fetchUserProfile(currentUser.utilizador_id);
  } else if (viewName === 'admin') {
    fetchAdminDashboard();
  }
}

// ----------------------------------------------------
// Authentication Handlers
// ----------------------------------------------------
async function handleLogin(event) {
  event.preventDefault();
  const usernameOrEmail = document.getElementById('login-username').value;
  const pass = document.getElementById('login-password').value;

  const payload = {};
  if (usernameOrEmail.includes('@') && !usernameOrEmail.startsWith('@')) {
    // Looks like an email
    payload.email = usernameOrEmail;
  } else {
    payload.username = usernameOrEmail;
  }
  payload.password = pass;

  try {
    const res = await apiCall('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    token = res.token;
    currentUser = res.user;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));

    showToast('Login efetuado com sucesso!', 'success');
    initializeClientUI();
  } catch (err) {
    // Error is handled inside apiCall
  }
}

async function handleSignup(event) {
  event.preventDefault();
  const arroba = document.getElementById('signup-arroba').value;
  const nome = document.getElementById('signup-nome').value;
  const email = document.getElementById('signup-email').value;
  const phone = document.getElementById('signup-phone').value;
  const datanasc = document.getElementById('signup-datanasc').value;
  const password = document.getElementById('signup-password').value;
  const bio = document.getElementById('signup-bio').value;

  const payload = {
    arroba,
    nome,
    email,
    phone: Number(phone),
    datanasc,
    password,
    bio
  };

  try {
    const res = await apiCall('/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    token = res.token;
    currentUser = res.user;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));

    showToast('Conta criada com sucesso!', 'success');
    initializeClientUI();
  } catch (err) {
    // Handled inside apiCall
  }
}

async function logout() {
  try {
    await apiCall('/auth/logout', { method: 'POST' });
  } catch (e) {
    // Suppress error in case backend logout fails
  }

  token = '';
  currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  
  // Clear forms
  document.getElementById('form-login').reset();
  document.getElementById('form-signup').reset();

  showToast('Sessão terminada.', 'success');
  
  // Hide UI
  document.getElementById('app-sidebar').style.display = 'none';
  document.getElementById('mobile-navigation').style.display = 'none';
  switchView('auth');
}

function initializeClientUI() {
  if (!token || !currentUser) {
    switchView('auth');
    return;
  }

  // Show navigation bars
  document.getElementById('app-sidebar').style.display = 'flex';
  document.getElementById('mobile-navigation').style.display = 'flex';

  // Fill in User Info in sidebar
  document.getElementById('sidebar-user-name').textContent = currentUser.nome;
  document.getElementById('sidebar-user-arroba').textContent = currentUser.arroba;
  
  const initials = getInitials(currentUser.nome);
  document.getElementById('sidebar-user-avatar').textContent = initials;
  document.getElementById('composer-user-avatar').textContent = initials;
  document.getElementById('comment-avatar-logo').textContent = initials;

  // Toggle admin sidebar tab if user is admin
  const adminTab = document.getElementById('nav-admin');
  if (currentUser.is_admin === true) {
    adminTab.style.display = 'block';
  } else {
    adminTab.style.display = 'none';
  }

  // Switch to Feed default view
  switchView('feed');
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  if (parts.length > 1) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// ----------------------------------------------------
// Compose Tweet Functions
// ----------------------------------------------------
function updateCharCount() {
  const text = document.getElementById('composer-text').value;
  const count = 280 - text.length;
  const counter = document.getElementById('composer-counter');
  
  counter.textContent = count;
  if (count < 20) {
    counter.classList.add('danger');
  } else {
    counter.classList.remove('danger');
  }
}

function previewImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  imageUploadFile = file;
  const reader = new FileReader();
  
  reader.onload = function(e) {
    const img = document.getElementById('compose-image-preview');
    img.src = e.target.result;
    document.getElementById('compose-preview-container').style.display = 'block';
  };
  
  reader.readAsDataURL(file);
}

function clearImageUpload() {
  imageUploadFile = null;
  document.getElementById('composer-file').value = '';
  document.getElementById('compose-image-preview').src = '';
  document.getElementById('compose-preview-container').style.display = 'none';
}

async function submitTweet() {
  const text = document.getElementById('composer-text').value.trim();
  
  if (!text && !imageUploadFile) {
    showToast('Escreva algo ou insira uma imagem!', 'error');
    return;
  }

  try {
    let res;
    // Check if we need multipart/form-data for image upload
    if (imageUploadFile) {
      const formData = new FormData();
      formData.append('conteudo', text);
      formData.append('imagem', imageUploadFile);

      res = await apiCall('/tweets', {
        method: 'POST',
        body: formData
        // Note: fetch automatically adds the correct Content-Type header with boundaries when using FormData
      });
    } else {
      res = await apiCall('/tweets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conteudo: text })
      });
    }

    showToast('Tweet publicado com sucesso!', 'success');
    
    // Clear composer
    document.getElementById('composer-text').value = '';
    updateCharCount();
    clearImageUpload();

    // Reload feed
    fetchFeed();
  } catch (err) {
    // Handled inside apiCall
  }
}

// ----------------------------------------------------
// Feed & Tweet Listing Handlers
// ----------------------------------------------------
function setFeedFilter(filter) {
  feedFilter = filter;
  
  // Style active button
  const allBtn = document.getElementById('feed-filter-all');
  const followBtn = document.getElementById('feed-filter-following');
  
  if (filter === 'all') {
    allBtn.style.background = 'var(--accent-light)';
    allBtn.style.borderColor = 'var(--accent-color)';
    followBtn.style.background = 'transparent';
    followBtn.style.borderColor = 'transparent';
  } else {
    followBtn.style.background = 'var(--accent-light)';
    followBtn.style.borderColor = 'var(--accent-color)';
    allBtn.style.background = 'transparent';
    allBtn.style.borderColor = 'transparent';
  }

  fetchFeed();
}

async function fetchFeed() {
  const container = document.getElementById('tweets-feed-container');
  container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">Carregando tweets...</div>';

  const endpoint = feedFilter === 'all' ? '/tweets' : '/feed';

  try {
    const tweets = await apiCall(endpoint);
    renderTweetsList(tweets, container);
  } catch (err) {
    container.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--error-color);">Erro ao obter feed: ${err.message}</div>`;
  }
}

function renderTweetsList(tweets, container) {
  if (!tweets || tweets.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">Nenhum tweet encontrado. Publique o primeiro!</div>';
    return;
  }

  container.innerHTML = '';
  tweets.forEach(tweet => {
    const card = document.createElement('div');
    card.className = 'tweet-card';
    // Clicking the card opens details/comments, unless clicking an interactive element
    card.onclick = (e) => {
      if (!e.target.closest('button') && !e.target.closest('a')) {
        openCommentsModal(tweet.tweet_id);
      }
    };

    const authorName = tweet.autor ? tweet.autor.nome : 'Utilizador Removido';
    const authorArroba = tweet.autor ? tweet.autor.arroba : '@desconhecido';
    const initials = getInitials(authorName);
    const dateFormatted = formatTimeAgo(tweet.created_at);

    // Check if user is owner or admin to allow deleting
    const isOwner = tweet.utilizador_id === currentUser.utilizador_id;
    const canDelete = isOwner || currentUser.is_admin === true;

    // Image block
    let imageHtml = '';
    if (tweet.imagem) {
      // The backend saves the relative upload path e.g. "uploads/17000...jpg"
      // Since public folder is static root, path "/uploads/17..." will work
      const src = tweet.imagem.startsWith('/') ? tweet.imagem : `/${tweet.imagem}`;
      imageHtml = `<img src="${src}" class="tweet-image" alt="Imagem do tweet" onerror="this.style.display='none'">`;
    }

    card.innerHTML = `
      <div class="user-avatar" style="width:40px; height:40px;">${initials}</div>
      <div class="tweet-content-wrapper">
        <div class="tweet-meta">
          <span class="tweet-author">${authorName}</span>
          <span class="tweet-arroba">${authorArroba}</span>
          <span class="tweet-dot">•</span>
          <span class="tweet-date" title="${new Date(tweet.created_at).toLocaleString()}">${dateFormatted}</span>
        </div>
        <div class="tweet-body">${tweet.conteudo}</div>
        ${imageHtml}
        <div class="tweet-footer">
          <button class="action-btn comment-btn" onclick="openCommentsModal(${tweet.tweet_id})">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
            </svg>
            <span class="comments-qty-${tweet.tweet_id}">...</span>
          </button>
          
          <button class="action-btn like-btn ${tweet.liked_by_me ? 'liked' : ''}" onclick="toggleLike(event, ${tweet.tweet_id}, this)">
            <svg fill="${tweet.liked_by_me ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
            </svg>
            <span class="likes-count">${tweet.likes_count}</span>
          </button>

          ${canDelete ? `
            <button class="action-btn delete-btn" onclick="deleteTweet(event, ${tweet.tweet_id})" style="margin-left: auto;">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          ` : ''}
        </div>
      </div>
    `;

    container.appendChild(card);
    
    // Fetch comment count asynchronously for this tweet (simulates microservices / clean API architecture)
    fetchCommentCount(tweet.tweet_id);
  });
}

async function fetchCommentCount(tweetId) {
  try {
    const comments = await apiCall(`/tweets/${tweetId}/comments`);
    const elements = document.querySelectorAll(`.comments-qty-${tweetId}`);
    elements.forEach(el => {
      el.textContent = comments.length;
    });
  } catch (err) {
    // Fail silently in feed count
  }
}

async function toggleLike(event, tweetId, button) {
  event.stopPropagation();
  const isLiked = button.classList.contains('liked');
  const countEl = button.querySelector('.likes-count');
  let count = Number(countEl.textContent);

  try {
    if (isLiked) {
      await apiCall(`/tweets/${tweetId}/like`, { method: 'DELETE' });
      button.classList.remove('liked');
      button.querySelector('svg').setAttribute('fill', 'none');
      countEl.textContent = Math.max(0, count - 1);
    } else {
      await apiCall(`/tweets/${tweetId}/like`, { method: 'POST' });
      button.classList.add('liked');
      button.querySelector('svg').setAttribute('fill', 'currentColor');
      countEl.textContent = count + 1;
    }
  } catch (err) {
    // API log shows full details, UI is kept in sync
  }
}

async function deleteTweet(event, tweetId) {
  event.stopPropagation();
  if (!confirm('Tem a certeza que deseja eliminar este tweet?')) return;

  try {
    await apiCall(`/tweets/${tweetId}`, { method: 'DELETE' });
    showToast('Tweet eliminado.', 'success');
    
    // Reload whatever view is active
    if (currentView === 'feed') fetchFeed();
    else if (currentView === 'profile') fetchUserProfile(currentUser.utilizador_id);
    else if (currentView === 'admin') fetchAdminDashboard();
  } catch (err) {
    // Error is toasted inside apiCall
  }
}

// ----------------------------------------------------
// Comments Modal Section
// ----------------------------------------------------
async function openCommentsModal(tweetId) {
  activeCommentsTweetId = tweetId;
  const overlay = document.getElementById('modal-comments');
  const tweetContainer = document.getElementById('modal-focused-tweet');
  const commentsContainer = document.getElementById('modal-comments-list');

  tweetContainer.innerHTML = '<div style="color:var(--text-secondary);">Carregando tweet...</div>';
  commentsContainer.innerHTML = '';
  document.getElementById('comment-textarea').value = '';

  overlay.classList.add('active');

  try {
    // 1. Fetch focused tweet info
    const tweet = await apiCall(`/tweets/${tweetId}`);
    const authorName = tweet.autor ? tweet.autor.nome : 'Utilizador Removido';
    const authorArroba = tweet.autor ? tweet.autor.arroba : '@desconhecido';
    const dateFormatted = formatTimeAgo(tweet.created_at);
    
    let imageHtml = '';
    if (tweet.imagem) {
      const src = tweet.imagem.startsWith('/') ? tweet.imagem : `/${tweet.imagem}`;
      imageHtml = `<img src="${src}" class="tweet-image" alt="Imagem do tweet">`;
    }

    tweetContainer.innerHTML = `
      <div style="display: flex; gap: 1rem;">
        <div class="user-avatar" style="width:40px; height:40px;">${getInitials(authorName)}</div>
        <div style="flex-grow: 1;">
          <div class="tweet-meta">
            <span class="tweet-author">${authorName}</span>
            <span class="tweet-arroba">${authorArroba}</span>
            <span class="tweet-dot">•</span>
            <span class="tweet-date">${dateFormatted}</span>
          </div>
          <div class="tweet-body" style="font-size:1.1rem;">${tweet.conteudo}</div>
          ${imageHtml}
        </div>
      </div>
    `;

    // 2. Fetch comments list
    const comments = await apiCall(`/tweets/${tweetId}/comments`);
    renderCommentsList(comments, commentsContainer);
  } catch (err) {
    tweetContainer.innerHTML = `<div style="color:var(--error-color);">Erro ao carregar detalhes: ${err.message}</div>`;
  }
}

function renderCommentsList(comments, container) {
  if (!comments || comments.length === 0) {
    container.innerHTML = '<div style="text-align: center; color: var(--text-secondary); font-size: 0.9rem;">Ninguém comentou ainda. Seja o primeiro!</div>';
    return;
  }

  container.innerHTML = '';
  comments.forEach(comment => {
    const item = document.createElement('div');
    item.className = 'comment-item';

    const authorName = comment.autor ? comment.autor.nome : 'Utilizador Removido';
    const authorArroba = comment.autor ? comment.autor.arroba : '@desconhecido';
    const dateFormatted = formatTimeAgo(comment.created_at);

    const isOwner = comment.utilizador_id === currentUser.utilizador_id;
    const canDelete = isOwner || currentUser.is_admin === true;

    item.innerHTML = `
      <div class="user-avatar" style="width:32px; height:32px; font-size: 0.85rem;">${getInitials(authorName)}</div>
      <div style="flex-grow:1;">
        <div class="comment-meta">
          <div>
            <span class="tweet-author" style="font-size:0.9rem;">${authorName}</span>
            <span class="tweet-arroba" style="font-size:0.8rem;">${authorArroba}</span>
            <span class="tweet-dot">•</span>
            <span class="tweet-date" style="font-size:0.8rem;">${dateFormatted}</span>
          </div>
          ${canDelete ? `
            <button class="btn-icon-sm" onclick="deleteComment(${comment.comentario_id})" title="Apagar Comentário">
              <svg style="width:14px; height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          ` : ''}
        </div>
        <div class="tweet-body" style="font-size:0.9rem; margin-top:0.25rem; margin-bottom: 0;">${comment.conteudo}</div>
      </div>
    `;

    container.appendChild(item);
  });
}

async function submitComment() {
  const text = document.getElementById('comment-textarea').value.trim();
  if (!text) return;

  try {
    await apiCall(`/tweets/${activeCommentsTweetId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conteudo: text })
    });

    document.getElementById('comment-textarea').value = '';
    showToast('Comentário adicionado!', 'success');

    // Reload comments
    const comments = await apiCall(`/tweets/${activeCommentsTweetId}/comments`);
    renderCommentsList(comments, document.getElementById('modal-comments-list'));
    
    // Asynchronously update feed count if we are on Feed View
    if (currentView === 'feed') {
      fetchCommentCount(activeCommentsTweetId);
    }
  } catch (err) {
    // Handled inside apiCall
  }
}

async function deleteComment(commentId) {
  if (!confirm('Deseja eliminar este comentário?')) return;

  try {
    await apiCall(`/tweets/comments/${commentId}`, { method: 'DELETE' });
    showToast('Comentário apagado.', 'success');

    // Reload comments
    const comments = await apiCall(`/tweets/${activeCommentsTweetId}/comments`);
    renderCommentsList(comments, document.getElementById('modal-comments-list'));

    // Asynchronously update feed count if we are on Feed View
    if (currentView === 'feed') {
      fetchCommentCount(activeCommentsTweetId);
    }
  } catch (err) {
    // Handled inside apiCall
  }
}

function closeCommentsModal(event) {
  const overlay = document.getElementById('modal-comments');
  overlay.classList.remove('active');
  activeCommentsTweetId = null;
}

// ----------------------------------------------------
// Users Directory Tab Handlers
// ----------------------------------------------------
async function fetchUsersDirectory() {
  const container = document.getElementById('users-directory-container');
  container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">Carregando utilizadores...</div>';

  try {
    // 1. Fetch all users
    const allUsers = await apiCall('/users');
    
    // 2. Fetch users that current user is following to determine "Follow" button status
    const following = await apiCall(`/users/${currentUser.utilizador_id}/following`);
    const followingIds = new Set(following.map(u => u.utilizador_id));

    renderUsersDirectory(allUsers, followingIds, container);
  } catch (err) {
    container.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--error-color);">Erro ao carregar directório: ${err.message}</div>`;
  }
}

function renderUsersDirectory(users, followingIds, container) {
  if (!users || users.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">Nenhum utilizador registado na rede.</div>';
    return;
  }

  container.innerHTML = '';
  // Exclude current user from the listing to make it look cleaner (can't follow yourself anyway)
  const filteredUsers = users.filter(u => u.utilizador_id !== currentUser.utilizador_id);

  if (filteredUsers.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">Só você está registado na rede neste momento.</div>';
    return;
  }

  filteredUsers.forEach(user => {
    const card = document.createElement('div');
    card.className = 'directory-card';

    const isFollowing = followingIds.has(user.utilizador_id);
    const initials = getInitials(user.nome);

    card.innerHTML = `
      <div class="directory-avatar">${initials}</div>
      <div class="directory-name">${user.nome}</div>
      <div class="directory-arroba">${user.arroba}</div>
      <div class="directory-bio">${user.bio || 'Sem biografia disponível.'}</div>
      
      <button class="btn-primary btn-follow" 
              style="${isFollowing ? 'background:transparent; border: 1px solid var(--border-color); color: var(--text-primary);' : ''}"
              onclick="toggleFollowUser(${user.utilizador_id}, ${isFollowing}, this)">
        ${isFollowing ? 'Seguindo' : 'Seguir'}
      </button>
    `;

    container.appendChild(card);
  });
}

async function toggleFollowUser(targetId, isFollowingNow, button) {
  try {
    if (isFollowingNow) {
      await apiCall(`/users/${targetId}/follow`, { method: 'DELETE' });
      showToast('Deixou de seguir o utilizador.', 'success');
      button.textContent = 'Seguir';
      button.style.background = 'var(--accent-color)';
      button.style.borderColor = 'transparent';
      button.style.color = '#fff';
      button.setAttribute('onclick', `toggleFollowUser(${targetId}, false, this)`);
    } else {
      await apiCall(`/users/${targetId}/follow`, { method: 'POST' });
      showToast('Utilizador seguido com sucesso!', 'success');
      button.textContent = 'Seguindo';
      button.style.background = 'transparent';
      button.style.borderColor = 'var(--border-color)';
      button.style.color = 'var(--text-primary)';
      button.setAttribute('onclick', `toggleFollowUser(${targetId}, true, this)`);
    }
  } catch (err) {
    // Handled inside apiCall
  }
}

// ----------------------------------------------------
// Profile Details & Edit Profile Handlers
// ----------------------------------------------------
async function fetchUserProfile(userId) {
  try {
    // 1. Fetch user detailed stats
    const details = await apiCall(`/users/${userId}`);
    
    document.getElementById('profile-avatar-display').textContent = getInitials(details.nome);
    document.getElementById('profile-name-display').textContent = details.nome;
    document.getElementById('profile-arroba-display').textContent = details.arroba;
    document.getElementById('profile-bio-display').textContent = details.bio || 'Nenhuma biografia disponível.';
    
    // Stats
    document.getElementById('profile-following-count').textContent = details.estatisticas ? details.estatisticas.seguindo : 0;
    document.getElementById('profile-followers-count').textContent = details.estatisticas ? details.estatisticas.seguidores : 0;

    // Prefill edit fields (just in case they open edit tab)
    document.getElementById('edit-nome').value = details.nome || '';
    document.getElementById('edit-email').value = details.email || '';
    document.getElementById('edit-phone').value = details.phone || '';
    document.getElementById('edit-bio').value = details.bio || '';
    
    if (details.datanasc) {
      // Format to YYYY-MM-DD
      const date = new Date(details.datanasc);
      if (!isNaN(date.getTime())) {
        document.getElementById('edit-datanasc').value = date.toISOString().split('T')[0];
      }
    }

    // Render this user's tweets
    // The controller returns the user's tweets inside details.tweets
    const tweetsContainer = document.getElementById('user-tweets-container');
    tweetsContainer.innerHTML = '';
    
    // Make sure we formatting their tweets properly
    const userTweets = details.tweets || [];
    if (userTweets.length === 0) {
      tweetsContainer.innerHTML = '<div style="text-align: center; color: var(--text-secondary); padding: 1rem;">Ainda não publicou nenhum tweet.</div>';
    } else {
      // Map to set correct author info since included array might not contain the full object structure
      const mappedTweets = userTweets.map(tw => ({
        ...tw,
        autor: {
          nome: details.nome,
          arroba: details.arroba
        }
      }));
      renderTweetsList(mappedTweets, tweetsContainer);
    }

  } catch (err) {
    showToast('Erro ao obter perfil.', 'error');
  }
}

function toggleEditProfileForm(show) {
  const box = document.getElementById('profile-edit-box');
  if (show === undefined) {
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
  } else {
    box.style.display = show ? 'block' : 'none';
  }
}

async function handleEditProfile(event) {
  event.preventDefault();
  const nome = document.getElementById('edit-nome').value;
  const email = document.getElementById('edit-email').value;
  const phone = document.getElementById('edit-phone').value;
  const datanasc = document.getElementById('edit-datanasc').value;
  const bio = document.getElementById('edit-bio').value;

  const payload = {
    nome,
    email,
    phone: Number(phone),
    datanasc,
    bio
  };

  try {
    const res = await apiCall(`/users/${currentUser.utilizador_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    // Update global user state
    currentUser = res.user;
    localStorage.setItem('user', JSON.stringify(currentUser));

    // Refresh UI headers
    document.getElementById('sidebar-user-name').textContent = currentUser.nome;
    document.getElementById('sidebar-user-avatar').textContent = getInitials(currentUser.nome);

    showToast('Perfil atualizado com sucesso!', 'success');
    toggleEditProfileForm(false);
    fetchUserProfile(currentUser.utilizador_id);
  } catch (err) {
    // Handled inside apiCall
  }
}

// ----------------------------------------------------
// Admin dashboard view
// ----------------------------------------------------
async function fetchAdminDashboard() {
  if (currentUser.is_admin !== true) return;

  const usersTbody = document.getElementById('admin-users-tbody');
  const tweetsTbody = document.getElementById('admin-tweets-tbody');

  usersTbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Carregando...</td></tr>';
  tweetsTbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Carregando...</td></tr>';

  try {
    // 1. Load Admin Users
    const users = await apiCall('/admin/users');
    usersTbody.innerHTML = '';
    users.forEach(user => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${user.utilizador_id}</td>
        <td><strong>${user.nome}</strong></td>
        <td>${user.arroba}</td>
        <td>${user.email}</td>
        <td><span class="badge ${user.is_admin ? 'badge-admin' : 'badge-user'}">${user.is_admin ? 'Admin' : 'Membro'}</span></td>
        <td>
          <button class="action-btn delete-btn" onclick="adminDeleteUser(${user.utilizador_id})" title="Apagar Conta">
            <svg style="width:16px; height:16px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>
        </td>
      `;
      usersTbody.appendChild(tr);
    });

    // 2. Load Admin Tweets
    const tweets = await apiCall('/admin/tweets');
    tweetsTbody.innerHTML = '';
    tweets.forEach(tweet => {
      const tr = document.createElement('tr');
      const author = tweet.autor ? tweet.autor.arroba : `ID ${tweet.utilizador_id}`;
      const date = new Date(tweet.created_at).toLocaleDateString();
      
      tr.innerHTML = `
        <td>${tweet.tweet_id}</td>
        <td>${author}</td>
        <td><div style="max-width:300px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${tweet.conteudo}</div></td>
        <td>${date}</td>
        <td>
          <button class="action-btn delete-btn" onclick="adminDeleteTweet(${tweet.tweet_id})" title="Apagar Tweet">
            <svg style="width:16px; height:16px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>
        </td>
      `;
      tweetsTbody.appendChild(tr);
    });

  } catch (err) {
    usersTbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--error-color);">Erro ao carregar dados</td></tr>';
    tweetsTbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--error-color);">Erro ao carregar dados</td></tr>';
  }
}

async function adminDeleteUser(userId) {
  if (userId === currentUser.utilizador_id) {
    showToast('Não pode eliminar a sua própria conta de administrador!', 'error');
    return;
  }
  if (!confirm(`Deseja apagar permanentemente o utilizador ID ${userId}? Todos os seus tweets e comentários associados serão removidos.`)) return;

  try {
    await apiCall(`/admin/users/${userId}`, { method: 'DELETE' });
    showToast('Utilizador apagado com sucesso.', 'success');
    fetchAdminDashboard();
  } catch (err) {
    // Handled inside apiCall
  }
}

async function adminDeleteTweet(tweetId) {
  if (!confirm(`Deseja apagar permanentemente o Tweet ID ${tweetId}?`)) return;

  try {
    await apiCall(`/admin/tweets/${tweetId}`, { method: 'DELETE' });
    showToast('Tweet moderado e apagado.', 'success');
    fetchAdminDashboard();
  } catch (err) {
    // Handled inside apiCall
  }
}

// ----------------------------------------------------
// Utility Functions
// ----------------------------------------------------
function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Algum tempo atrás';

  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = Math.floor(seconds / 31536000);

  if (interval >= 1) return `há ${interval} ano` + (interval > 1 ? 's' : '');
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return `há ${interval} mê` + (interval > 1 ? 'ses' : 's');
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return `há ${interval} dia` + (interval > 1 ? 's' : '');
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return `há ${interval}h`;
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return `há ${interval}m`;
  return 'agora mesmo';
}

// ----------------------------------------------------
// Start App
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  initializeClientUI();
});
