const hubView = document.getElementById('hub-view');
const playerView = document.getElementById('player-view');
const gamesGrid = document.getElementById('games-grid');
const emptyState = document.getElementById('empty-state');
const gameFrame = document.getElementById('game-frame');
const activeGameTitle = document.getElementById('active-game-title');

const uploadModal = document.getElementById('upload-modal');
const uploadForm = document.getElementById('upload-form');
const uploadError = document.getElementById('upload-error');

async function loadGames() {
  const res = await fetch('/api/games');
  const games = await res.json();

  gamesGrid.innerHTML = '';
  if (games.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  games.forEach(game => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-emoji">${game.emoji}</div>
      <div class="card-title">${game.title}</div>
      <div class="card-desc">${game.description}</div>
      <div class="card-play">Play Now →</div>
    `;
    card.onclick = () => launchGame(game);
    gamesGrid.appendChild(card);
  });
}

function launchGame(game) {
  activeGameTitle.textContent = `${game.emoji} ${game.title}`;
  gameFrame.src = game.url;
  hubView.classList.add('hidden');
  playerView.classList.remove('hidden');
}

document.getElementById('back-btn').onclick = () => {
  gameFrame.src = ''; // Unloads game & stops audio/loops
  playerView.classList.add('hidden');
  hubView.classList.remove('hidden');
};

document.getElementById('reload-btn').onclick = () => {
  gameFrame.src = gameFrame.src;
};

document.getElementById('fullscreen-btn').onclick = () => {
  if (gameFrame.requestFullscreen) gameFrame.requestFullscreen();
};

// Upload Modal Controls
document.getElementById('open-upload-btn').onclick = () => {
  uploadError.classList.add('hidden');
  uploadModal.classList.remove('hidden');
};

document.getElementById('close-upload-btn').onclick = () => {
  uploadModal.classList.add('hidden');
};

uploadForm.onsubmit = async (e) => {
  e.preventDefault();
  uploadError.classList.add('hidden');

  const formData = new FormData(uploadForm);
  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });

  const data = await res.json();
  if (!res.ok) {
    uploadError.textContent = data.error || 'Upload failed.';
    uploadError.classList.remove('hidden');
    return;
  }

  uploadForm.reset();
  uploadModal.classList.add('hidden');
  loadGames();
};

loadGames();
