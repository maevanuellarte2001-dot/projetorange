const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3006;
const JWT_SECRET = "Marketplace_Secret_Key_2026!";

app.use(express.json());
app.use(express.static(__dirname));

const dbConfig = { host: 'localhost', user: 'root', password: '', database: 'recycletire' };

// ==========================================
// ROUTE 1 : CRÉATION DE COMPTE (REGISTER)
// ==========================================
app.post('/api/auth/register', async (req, res) => {
    const { nom, email, password, role } = req.body;

    if (!nom || !email || !password || !role) {
        return res.status(400).json({ success: false, message: "Tous les champs sont obligatoires." });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // 1. Vérifier si l'email existe déjà
        const [existing] = await connection.execute('SELECT id FROM utilisateurs WHERE email = ?', [email]);
        if (existing.length > 0) {
            await connection.end();
            return res.status(409).json({ success: false, message: "Cette adresse email est déjà utilisée." });
        }

        // 2. Hachage du mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // 3. Insertion en base de données (statut 'actif' par défaut)
        await connection.execute(
            'INSERT INTO utilisateurs (nom_complet, email, mot_de_passe, role, statut) VALUES (?, ?, ?, ?, "actif")',
            [nom, email, hashedPassword, role]
        );

        await connection.end();
        res.status(201).json({ success: true, message: "Compte créé avec succès." });

    } catch (error) {
        console.error("Erreur Inscription:", error);
        res.status(500).json({ success: false, message: "Erreur serveur." });
    }
});

// ==========================================
// ROUTE 2 : CONNEXION CLIENT (LOGIN)
// ==========================================
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Veuillez fournir un email et un mot de passe." });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT * FROM utilisateurs WHERE email = ?', [email]);
        await connection.end();

        if (rows.length === 0) return res.status(401).json({ success: false, message: "Identifiants incorrects." });

        const user = rows[0];

        if (user.statut !== 'actif') return res.status(403).json({ success: false, message: "Ce compte a été suspendu par l'administration." });
        
        // On empêche les admins de se connecter côté client (séparation des espaces)
        if (user.role === 'admin') return res.status(403).json({ success: false, message: "Utilisez le portail d'administration." });

        const isPasswordValid = await bcrypt.compare(password, user.mot_de_passe);
        if (!isPasswordValid) return res.status(401).json({ success: false, message: "Identifiants incorrects." });

        const token = jwt.sign({ id: user.id, nom: user.nom_complet, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

        res.json({ success: true, token: token, user: { nom: user.nom_complet, role: user.role } });

    } catch (error) {
        res.status(500).json({ success: false, message: "Erreur serveur." });
    }
});

app.listen(PORT, () => console.log(`🛒 Auth Marketplace sur http://localhost:${PORT}`));