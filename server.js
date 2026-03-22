const express = require('express');
const path = require('path');
const yts = require('yt-search');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 4000;

// --- CONFIG MONGODB ---
const MONGO_URI = "mongodb+srv://admin:root@aerochat.aklpqjz.mongodb.net/universe?retryWrites=true&w=majority";
mongoose.connect(MONGO_URI).then(() => console.log("🍃 Universe DB Connected & Ready"));

const Favorite = mongoose.model('Favorite', {
    videoId: { type: String, unique: true },
    title: String, artist: String, thumbnail: String, duration: String
});

const History = mongoose.model('History', {
    videoId: String, title: String, artist: String, thumbnail: String,
    listenedAt: { type: Date, default: Date.now }
});

app.use(express.json());
app.use(express.static(__dirname));

// API : Recherche
app.get('/api/search/:query', async (req, res) => {
    try {
        const query = req.params.query + " official audio";
        const ytResult = await yts(query);
        const videos = ytResult.videos.filter(v => v.seconds < 540).slice(0, 15);
        res.json(videos.map(v => ({
            videoId: v.videoId,
            title: v.title.replace(/official|video|audio|clip|lyric/gi, '').trim(),
            artist: v.author.name,
            thumbnail: v.thumbnail,
            duration: v.timestamp
        })));
    } catch (err) { res.status(500).send(err); }
});

// API : Favoris
app.post('/api/library/add', async (req, res) => {
    try {
        const exists = await Favorite.findOne({ videoId: req.body.videoId });
        if (exists) return res.status(400).json({ error: "Déjà dans les favoris" });
        await new Favorite(req.body).save();
        res.json({ success: true });
    } catch (e) { res.status(500).send(e); }
});

app.delete('/api/library/remove/:videoId', async (req, res) => {
    try {
        await Favorite.deleteOne({ videoId: req.params.videoId });
        res.json({ success: true });
    } catch (e) { res.status(500).send(e); }
});

app.get('/api/library', async (req, res) => res.json(await Favorite.find()));

// API : Historique
app.post('/api/history/add', async (req, res) => {
    try {
        await new History(req.body).save();
        const count = await History.countDocuments();
        if (count > 8) {
            const oldest = await History.findOne().sort({ listenedAt: 1 });
            await History.deleteOne({ _id: oldest._id });
        }
        res.json({success:true});
    } catch (e) { res.status(500).send(e); }
});

app.get('/api/history', async (req, res) => res.json(await History.find().sort({listenedAt: -1})));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.listen(PORT, () => {
    console.log(`\n🌌 Universe Engine Live\n🔗 Lien : http://localhost:${PORT}\n🍃 Database : MongoDB Atlas Connectée\n`);
});