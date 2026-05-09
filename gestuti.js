const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = 3004;

app.use(express.json());
app.use(express.static(__dirname));

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recycletire' // À adapter selon ta BD
};

// ==========================================
// API 1 : RÉCUPÉRER UTILISATEURS & KPI
// ==========================================
app.get('/api/admin/utilisateurs', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT id, nom_complet as nom, email, role, statut, date_inscription as date FROM utilisateurs ORDER BY date_inscription DESC');
        await connection.end();

        // Calcul dynamique des KPI
        const kpis = {
            total: rows.length,
            pro: rows.filter(u => u.role === 'pro').length,
            admin: rows.filter(u => u.role === 'admin').length
        };

        res.json({ success: true, utilisateurs: rows, kpis: kpis });
    } catch (error) {
        console.error("Erreur MySQL :", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// API 2 : MODIFIER LE STATUT (Bannir / Activer)
// ==========================================
app.put('/api/admin/utilisateurs/:id/statut', async (req, res) => {
    const userId = req.params.id;
    const { nouveauStatut } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('UPDATE utilisateurs SET statut = ? WHERE id = ?', [nouveauStatut, userId]);
        await connection.end();
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// API 3 : SUPPRIMER UN UTILISATEUR
// ==========================================
app.delete('/api/admin/utilisateurs/:id', async (req, res) => {
    const userId = req.params.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM utilisateurs WHERE id = ?', [userId]);
        await connection.end();
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Route d'affichage de la page
app.get('/gestuti', (req, res) => {
    res.sendFile(path.join(__dirname, 'gestuti.html'));
});

app.listen(PORT, () => {
    console.log(`👥 Gestion des utilisateurs démarrée sur http://localhost:${PORT}/gestuti`);
});