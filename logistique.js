const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = 3003; // Port dédié à la logistique

app.use(express.json());
app.use(express.static(__dirname)); // Sert tes fichiers statiques (CSS, HTML)

// Configuration de la base de données
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recycletire'
};

// =========================================================
// API 1 : RÉCUPÉRER TOUTES LES COLLECTES
// =========================================================
app.get('/api/admin/collectes', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // On récupère les collectes de la plus récente à la plus ancienne
        const [rows] = await connection.execute('SELECT * FROM collecte ORDER BY date_demande DESC');
        await connection.end();

        // Calcul des KPI côté serveur pour soulager le client
        const pendingCount = rows.filter(r => r.statut === 'En attente').length;
        const totalVolumeEstime = rows
            .filter(r => r.statut !== 'Terminée')
            .reduce((sum, r) => sum + (parseInt(r.vol_total) || 0), 0);

        res.json({ 
            success: true, 
            collectes: rows,
            kpis: {
                enAttente: pendingCount,
                volumeEstime: totalVolumeEstime
            }
        });
    } catch (error) {
        console.error("Erreur lecture MySQL :", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// =========================================================
// API 2 : MODIFIER LE STATUT D'UNE COLLECTE (Assigner / Terminer)
// =========================================================
app.put('/api/admin/collectes/:id/statut', async (req, res) => {
    const collecteId = req.params.id;
    const { nouveauStatut } = req.body;

    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('UPDATE collecte SET statut = ? WHERE id = ?', [nouveauStatut, collecteId]);
        await connection.end();
        
        res.json({ success: true, message: `Statut mis à jour vers : ${nouveauStatut}` });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Route par défaut
app.get('/logistique', (req, res) => {
    res.sendFile(path.join(__dirname, 'logistique.html'));
});

app.listen(PORT, () => {
    console.log(`🗺️ Centre Logistique démarré sur http://localhost:${PORT}/logistique`);
});