const express = require('express');
const path = require('path');
const yts = require('yt-search');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 4000;

const MONGO_URI = process.env.MONGO_URI || "ton_lien_ici";
mongoose.connect(MONGO_URI).then(() => console.log("🍃 Universe DB Connected"));

// --- MODÈLES (On ajoute 'owner') ---
const Favorite = mongoose.model('Favorite', {
    videoId: String, title: String, artist: String, thumbnail: String, duration: String,
    owner: String // Nouveau : pour séparer les comptes
});

const History = mongoose.model('History', {
    videoId: String, title: String, artist: String, thumbnail: String,
    owner: String, listenedAt: { type: Date, default: Date.now }
});

app.use(express.json());
app.use(express.static(__dirname));

// --- ROUTES ---

// Recherche
app.get('/api/search/:query', async (req, res) => {
    const ytResult = await yts(req.params.query + " official audio");
    const videos = ytResult.videos.filter(v => v.seconds < 540).slice(0, 15);
    res.json(videos.map(v => ({
        videoId: v.videoId, title: v.title.replace(/official|video|audio|clip|lyric/gi, '').trim(),
        artist: v.author.name, thumbnail: v.thumbnail, duration: v.timestamp
    })));
});

// Favoris (Filtrés par owner)
app.get('/api/library/:owner', async (req, res) => {
    res.json(await Favorite.find({ owner: req.params.owner }));
});

app.post('/api/library/add', async (req, res) => {
    const exists = await Favorite.findOne({ videoId: req.body.videoId, owner: req.body.owner });
    if (exists) return res.status(400).send();
    await new Favorite(req.body).save();
    res.json({ success: true });
});

app.delete('/api/library/remove/:videoId/:owner', async (req, res) => {
    await Favorite.deleteOne({ videoId: req.params.videoId, owner: req.params.owner });
    res.json({ success: true });
});

// Historique (Filtré par owner)
app.get('/api/history/:owner', async (req, res) => {
    res.json(await History.find({ owner: req.params.owner }).sort({ listenedAt: -1 }));
});

app.post('/api/history/add', async (req, res) => {
    await new History(req.body).save();
    const count = await History.countDocuments({ owner: req.body.owner });
    if (count > 8) {
        const oldest = await History.findOne({ owner: req.body.owner }).sort({ listenedAt: 1 });
        await History.deleteOne({ _id: oldest._id });
    }
    res.json({ success: true });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, () => console.log(`🌌 Universe Live on ${PORT}`));
