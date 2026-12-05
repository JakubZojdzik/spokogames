const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const GAMES_DIR = path.join(__dirname, 'public', 'games');

fs.mkdirSync(GAMES_DIR, { recursive: true });
app.use(express.static(path.join(__dirname, 'public')));

// Automatyczne wykrywanie folderów w public/games zawierających index.html
app.get('/api/games', (req, res) => {
  const folders = fs.readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory());

  const games = [];

  for (const folder of folders) {
    const gamePath = path.join(GAMES_DIR, folder.name);
    if (!fs.existsSync(path.join(gamePath, 'index.html'))) continue;

    let meta = {
      title: folder.name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      description: 'Mini-gra przeglądarkowa.',
      emoji: '🕹️'
    };

    const metaPath = path.join(gamePath, 'meta.json');
    if (fs.existsSync(metaPath)) {
      try {
        meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) };
      } catch (e) {
        console.error(`Nieprawidłowy plik meta.json w ${folder.name}`);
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
  console.log(`spokogames działa na porcie ${PORT}`);
});
