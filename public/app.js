const hubView = document.getElementById('hub-view');
const playerView = document.getElementById('player-view');
const gamesGrid = document.getElementById('games-grid');
const emptyState = document.getElementById('empty-state');
const gameFrame = document.getElementById('game-frame');
const activeGameTitle = document.getElementById('active-game-title');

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
      <div class="card-play">Zagraj teraz →</div>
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
  gameFrame.src = '';
  playerView.classList.add('hidden');
  hubView.classList.remove('hidden');
};

document.getElementById('reload-btn').onclick = () => {
  gameFrame.src = gameFrame.src;
};

document.getElementById('fullscreen-btn').onclick = () => {
  if (gameFrame.requestFullscreen) gameFrame.requestFullscreen();
};

loadGames();
