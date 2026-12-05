const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const GAMES_DIR = path.join(__dirname, 'public', 'games');

fs.mkdirSync(GAMES_DIR, { recursive: true });
app.use(express.static(path.join(__dirname, 'public')));

// Auto-discover any folder in public/games containing an index.html
app.get('/api/games', (req, res) => {
  const folders = fs.readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory());

  const games = [];

  for (const folder of folders) {
    const gamePath = path.join(GAMES_DIR, folder.name);
    if (!fs.existsSync(path.join(gamePath, 'index.html'))) continue;

    let meta = {
      title: folder.name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      description: 'A browser mini-game.',
      emoji: '🕹️'
    };

    const metaPath = path.join(gamePath, 'meta.json');
    if (fs.existsSync(metaPath)) {
      try {
        meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) };
      } catch (e) {
        console.error(`Invalid meta.json in ${folder.name}`);
      }
    }

    games.push({
      id: folder.name,
      url: `/games/${folder.name}/index.html`,
      ...meta
    });
  }

  res.json(games);
});

app.listen(PORT, () => {
  console.log(`Games Hub running at http://localhost:${PORT}`);
});
