import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = 3000;
const directory = path.dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(path.join(directory, 'app.db'));

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL
    )
`);

app.use(express.json());
app.use(express.static(directory));

app.get('/memories', (req, res) => {
    const memories = db.prepare('SELECT id, name FROM users ORDER BY id DESC').all();
    res.json(memories);
});

app.post('/add', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
        return res.status(400).json({ error: 'Memory cannot be empty.' });
    }
    if (name.length > 300) {
        return res.status(400).json({ error: 'Memory cannot exceed 300 characters.' });
    }

    const result = db.prepare('INSERT INTO users (name) VALUES (?)').run(name);
    return res.status(201).json({ id: Number(result.lastInsertRowid), name });
});

app.put('/memories/:id', (req, res) => {
    const id = Number(req.params.id);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'Invalid memory id.' });
    }
    if (!name) {
        return res.status(400).json({ error: 'Memory cannot be empty.' });
    }
    if (name.length > 300) {
        return res.status(400).json({ error: 'Memory cannot exceed 300 characters.' });
    }

    const result = db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
    if (result.changes === 0) {
        return res.status(404).json({ error: 'Memory not found.' });
    }
    return res.json({ id, name });
});

app.delete('/memories/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'Invalid memory id.' });
    }

    const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    if (result.changes === 0) {
        return res.status(404).json({ error: 'Memory not found.' });
    }
    return res.status(204).send();
});

app.listen(port, () => {
    console.log(`Memory Writer is running at http://localhost:${port}`);
});
