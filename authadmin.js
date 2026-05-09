const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3005;

// Clé secrète pour signer les tokens (Dans la vraie vie, on met ça dans un fichier .env caché)
const JWT_SECRET = "TireRecycle_Super_Secret_Key_2026!";

app.use(express.json());
app.use(express.static(__dirname));

const dbConfig = { host: 'localhost', user: 'root', password: '', database: 'recycletire' };

// ==========================================
// ROUTE : CONNEXION SÉCURISÉE (LOGIN)
// ==========================================
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Veuillez fournir un email et un mot de passe." });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // 1. Chercher l'utilisateur par son email
        const [rows] = await connection.execute('SELECT * FROM utilisateurs WHERE email = ?', [email]);
        await connection.end();

        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: "Identifiants incorrects." });
        }

        const user = rows[0];

        // 2. Vérifier si le compte est actif
        if (user.statut !== 'actif') {
            return res.status(403).json({ success: false, message: "Ce compte a été suspendu." });
        }

        // 3. Vérifier le rôle (on ne veut que des admins ou des pros sur ce cockpit)
        if (user.role === 'client') {
            return res.status(403).json({ success: false, message: "Accès refusé. Espace réservé à l'administration." });
        }

        // 4. Comparer le mot de passe fourni avec le hash de la base de données
        const isPasswordValid = await bcrypt.compare(password, user.mot_de_passe);

        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: "Identifiants incorrects." });
        }

        // 5. Générer le JSON Web Token (JWT)
        const tokenPayload = {
            id: user.id,
            nom: user.nom_complet,
            role: user.role
        };
        
        // Le token expirera dans 8 heures
        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '8h' });

        // 6. Renvoyer le succès avec le token
        res.json({
            success: true,
            message: "Authentification réussie.",
            token: token,
            user: { nom: user.nom_complet, role: user.role }
        });

    } catch (error) {
        console.error("Erreur Auth:", error);
        res.status(500).json({ success: false, message: "Erreur interne du serveur." });
    }
});

// Route d'affichage
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'connectionadmin.html'));
});

app.listen(PORT, () => {
    console.log(`🔐 Service d'Authentification démarré sur http://localhost:${PORT}/login`);
});