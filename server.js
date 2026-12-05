const express = require('express');
const multer = require('multer');
const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme123';

const GAMES_DIR = path.join(__dirname, 'public', 'games');
const UPLOADS_TMP = path.join(__dirname, 'tmp_uploads');

fs.mkdirSync(GAMES_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_TMP, { recursive: true });

app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  dest: UPLOADS_TMP,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max per game zip
});

// Helper: Slugify game title for folder name
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'game-' + Date.now();
}

// Helper: If user zipped a single parent folder, flatten it so index.html is at root
function normalizeExtractedFolder(targetDir) {
  const entries = fs.readdirSync(targetDir).filter(f => !f.startsWith('__MACOSX') && !f.startsWith('.'));
  if (entries.length === 1) {
    const singlePath = path.join(targetDir, entries[0]);
    if (fs.statSync(singlePath).isDirectory() && fs.existsSync(path.join(singlePath, 'index.html'))) {
      for (const file of fs.readdirSync(singlePath)) {
        fs.renameSync(path.join(singlePath, file), path.join(targetDir, file));
      }
      fs.rmdirSync(singlePath);
    }
  }
}

// GET /api/games - Auto-discover all games in public/games
app.get('/api/games', (req, res) => {
  const folders = fs.readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory());

  const games = [];

  for (const folder of folders) {
    const gamePath = path.join(GAMES_DIR, folder.name);
    const indexPath = path.join(gamePath, 'index.html');
    if (!fs.existsSync(indexPath)) continue;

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

// POST /api/upload - Upload a zipped HTML/CSS/JS game
app.post('/api/upload', upload.single('gameZip'), (req, res) => {
  const { title, description, emoji, password } = req.body;

  if (password !== ADMIN_PASSWORD) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(401).json({ error: 'Invalid admin password.' });
  }

  if (!req.file || !title) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Game title and .zip file are required.' });
  }

  const slug = slugify(title);
  const targetDir = path.join(GAMES_DIR, slug);

  try {
    // Overwrite if updating an existing game with the same title
    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
    fs.mkdirSync(targetDir, { recursive: true });

    const zip = new AdmZip(req.file.path);
    zip.extractAllTo(targetDir, true);
    normalizeExtractedFolder(targetDir);

    if (!fs.existsSync(path.join(targetDir, 'index.html'))) {
      fs.rmSync(targetDir, { recursive: true, force: true });
      return res.status(400).json({ error: 'ZIP must contain an index.html file.' });
    }

    const meta = {
      title: title.trim(),
      description: (description || '').trim() || 'A browser mini-game.',
      emoji: (emoji || '🕹️').trim()
    };
    fs.writeFileSync(path.join(targetDir, 'meta.json'), JSON.stringify(meta, null, 2));

    res.json({ success: true, id: slug });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to extract ZIP file.' });
  } finally {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
  }
});

app.listen(PORT, () => {
  console.log(`Games Hub running at http://localhost:${PORT}`);
});
