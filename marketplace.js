// Fichier : marketplace.js
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = 3001;

// Permet de servir les fichiers statiques (comme les images du dossier uploads)
app.use(express.static(__dirname)); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// =========================================================
// CONFIGURATION DE LA BASE DE DONNÉES
// =========================================================
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recycletire'
};

// =========================================================
// API PUBLIQUES (VITRINE)
// =========================================================

// 1. Récupérer les catégories
app.get('/api/public/categories', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT * FROM categorie ORDER BY nom ASC');
        await connection.end();
        res.json({ success: true, categories: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 2. Récupérer les produits EN LIGNE (statut = 1) et EN STOCK (stock > 0)
app.get('/api/public/produits', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // On ne sélectionne que les produits publiés
        const [rows] = await connection.execute('SELECT * FROM produit WHERE statut = 1 ORDER BY idprod DESC');
        await connection.end();
        res.json({ success: true, produits: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Route principale pour afficher la page
app.get('/marketplace', (req, res) => {
    res.sendFile(path.join(__dirname, 'marketplace.html'));
});

// Démarrage
app.listen(PORT, () => {
    console.log(`🛒 Vitrine Marketplace démarrée sur http://localhost:${PORT}/marketplace`);
});