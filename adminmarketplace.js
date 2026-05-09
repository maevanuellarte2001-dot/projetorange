const express = require('express');
const mysql = require('mysql2/promise');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// =========================================================
// 1. CONFIGURATION DE MULTER (Upload d'image)
// =========================================================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads/';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueSuffix = 'prod_' + Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + ext);
    }
});
const upload = multer({ storage: storage });

// =========================================================
// 2. CONFIGURATION DE LA BASE DE DONNÉES MYSQL
// =========================================================
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recycletire'
};

// =========================================================
// 3. ROUTES POUR LA GESTION DES CATÉGORIES (NOUVEAU)
// =========================================================

// LIRE toutes les catégories
app.get('/api/categories', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT * FROM categorie ORDER BY nom ASC');
        await connection.end();
        res.json({ success: true, categories: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// AJOUTER une catégorie
app.post('/api/categories', async (req, res) => {
    try {
        const { nom } = req.body;
        if (!nom) return res.status(400).json({ success: false, message: "Le nom est requis." });

        const connection = await mysql.createConnection(dbConfig);
        const [result] = await connection.execute('INSERT INTO categorie (nom) VALUES (?)', [nom]);
        await connection.end();
        
        res.status(201).json({ success: true, message: "Catégorie ajoutée.", id: result.insertId });
    } catch (error) {
        if(error.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: "Cette catégorie existe déjà." });
        res.status(500).json({ success: false, message: error.message });
    }
});

// MODIFIER une catégorie
app.put('/api/categories/:id', async (req, res) => {
    try {
        const { nom } = req.body;
        const { id } = req.params;
        if (!nom) return res.status(400).json({ success: false, message: "Le nom est requis." });

        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('UPDATE categorie SET nom = ? WHERE id = ?', [nom, id]);
        await connection.end();
        
        res.json({ success: true, message: "Catégorie modifiée." });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// SUPPRIMER une catégorie
app.delete('/api/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM categorie WHERE id = ?', [id]);
        await connection.end();
        
        res.json({ success: true, message: "Catégorie supprimée." });
    } catch (error) {
        // Gérer l'erreur si la catégorie est déjà utilisée par des produits
        if(error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ success: false, message: "Impossible : des produits utilisent cette catégorie." });
        }
        res.status(500).json({ success: false, message: error.message });
    }
});

// =========================================================
// 4. ROUTES DE L'INTERFACE ET DES PRODUITS
// =========================================================

// Route GET : Affiche ton interface HTML
app.get('/adminmarketplace', (req, res) => {
    res.sendFile(path.join(__dirname, 'adminmarketplace.html'));
});

// Route POST : Traite le formulaire d'ajout de produit
app.post('/adminmarketplace', upload.single('image'), async (req, res) => {
    try {
        const nom = req.body.nom || '';
        const description = req.body.description || '';
        const prix = parseFloat(req.body.prix) || 0;
        const stock = parseInt(req.body.stock) || 0;
        const impact = parseFloat(req.body.impact) || 0;
        const categorie = req.body.categorie || '';
        const statut = (req.body.statut === 'true' || req.body.statut === '1') ? 1 : 0;

        if (!nom || prix <= 0) {
            return res.status(400).json({ success: false, message: "Données invalides." });
        }

        let cheminImage = 'default.png';
        if (req.file) cheminImage = 'uploads/' + req.file.filename;

        const connection = await mysql.createConnection(dbConfig);
        const query = `INSERT INTO produit (nompro, descriptio, prix, stock, categorie, imag, impact, statut) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        await connection.execute(query, [nom, description, prix, stock, categorie, cheminImage,impact, statut]);
        await connection.end();

        res.status(201).json({ success: true, message: "Le produit a été enregistré !" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Erreur serveur : " + error.message });
    }
});
// =========================================================
// API POUR LES PRODUITS
// =========================================================

// 1. LIRE tous les produits
app.get('/api/produits', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // On récupère les produits du plus récent au plus ancien
        const [rows] = await connection.execute('SELECT * FROM produit ORDER BY idprod DESC');
        await connection.end();
        res.json({ success: true, produits: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 2. SUPPRIMER un produit
app.delete('/api/produits/:id', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM produit WHERE idprod = ?', [req.params.id]);
        await connection.end();
        res.json({ success: true, message: "Le produit a été supprimé." });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 3. MODIFIER le stock d'un produit (Action rapide)
app.put('/api/produits/:id/stock', async (req, res) => {
    try {
        const { stock } = req.body;
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('UPDATE produit SET stock = ? WHERE idprod = ?', [stock, req.params.id]);
        await connection.end();
        res.json({ success: true, message: "Stock mis à jour avec succès." });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// =========================================================
// API POUR LES COMMANDES
// =========================================================

// LIRE toutes les commandes
app.get('/api/commandes', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // /!\ Adapte le nom de la table et des colonnes si besoin par rapport à ta base de données
        // Ici on suppose une table "commande" standard
        const query = 'SELECT * FROM commande ORDER BY id DESC LIMIT 50'; 
        const [rows] = await connection.execute(query);
        await connection.end();
        res.json({ success: true, commandes: rows });
    } catch (error) {
        // On ne plante pas si la table n'existe pas encore, on renvoie un tableau vide
        res.json({ success: true, commandes: [], warning: "Table commande introuvable ou erreur: " + error.message });
    }
});


// ... (garder le début du fichier : express, mysql, multer, etc.) ...

// =========================================================
// NOUVELLE ROUTE : STATISTIQUES (KPI)
// =========================================================
app.get('/api/stats', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // 1. Chiffre d'Affaire Mensuel (Somme des commandes du mois en cours)
        const [caRows] = await connection.execute(`
            SELECT COALESCE(SUM(montanT), 0) as total 
            FROM commande 
            WHERE MONTH(datecom) = MONTH(CURRENT_DATE()) 
            AND YEAR(datecom) = YEAR(CURRENT_DATE())
        `);

        // 2. Commandes à expédier (Statut 'En préparation')
        const [orderRows] = await connection.execute(`
            SELECT COUNT(*) as count FROM commande WHERE statut = 'En préparation'
        `);

        // 3. Alertes Stock (Produits avec stock < 5)
        const [stockRows] = await connection.execute(`
            SELECT COUNT(*) as count FROM produit WHERE stock < 5
        `);

        await connection.end();

        res.json({
            success: true,
            caMensuel: caRows[0].total,
            commandesAExpedier: orderRows[0].count,
            alertesStock: stockRows[0].count
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// =========================================================
// API COMMANDES (MISE À JOUR)
// =========================================================
app.get('/api/commandes', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // On vérifie s'il y a un paramètre 'all' pour l'historique complet
        const limit = req.query.all === 'true' ? '' : 'LIMIT 5';
        const [rows] = await connection.execute(`SELECT * FROM commande ORDER BY id DESC ${limit}`);
        await connection.end();
        res.json({ success: true, commandes: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Placeholder pour le téléchargement de la commande (Génération PDF)
app.get('/api/commandes/:id/download', (req, res) => {
    const orderId = req.params.id;
    // Ici tu pourrais générer un vrai PDF avec 'pdfkit' ou 'jspdf'
    // Pour l'instant, on simule un succès
    res.send(`Génération du PDF pour la commande #${orderId}...`);
});

// ... (garder les autres routes produits et catégories) ...
app.listen(PORT, () => {
    console.log(` Serveur démarré sur http://localhost:${PORT}/adminmarketplace`);
});