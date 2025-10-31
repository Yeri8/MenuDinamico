const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'menu_db.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve static files (your front-end)
app.use(express.static(path.join(__dirname)));

// Simple GET endpoint
app.get('/api/menu', async (req, res) => {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const json = JSON.parse(raw);
    // Return only array (compatibility with client)
    return res.json(json.menu || json);
  } catch (err) {
    console.error('GET /api/menu error', err);
    return res.status(500).json({ error: 'No data available' });
  }
});

// Simple POST endpoint to save menu
app.post('/api/menu', async (req, res) => {
  try {
    const body = req.body;
    const arr = body.menu || body;
    if(!Array.isArray(arr)){
      return res.status(400).json({ error: 'Invalid format: expected array' });
    }
    // Basic validation: ensure every item has id and name
    for(const it of arr){
      if(!it.id || !it.name) return res.status(400).json({ error: 'Each item needs id and name' });
      if(typeof it.id !== 'string') return res.status(400).json({ error: 'id must be string' });
    }

    // Write to file
    const payload = { menu: arr };
    await fs.writeFile(DATA_FILE, JSON.stringify(payload, null, 2), 'utf8');

    return res.json({ ok: true, saved: arr.length });
  } catch (err) {
    console.error('POST /api/menu error', err);
    return res.status(500).json({ error: 'Failed to save' });
  }
});

// All other routes -> serve index.html (SPA friendly)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
