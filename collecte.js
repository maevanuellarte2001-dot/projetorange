const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = 3002; // Port dédié à la collecte

app.use(express.json());
// Sert les fichiers statiques (CSS, images, et ton fichier collecte.html)
app.use(express.static(__dirname));

// Configuration de ta base de données MySQL
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recycletire' // Assure-toi que c'est le bon nom de base de données
};

// =========================================================
// ROUTE : ENREGISTRER UNE COLLECTE DANS MYSQL
// =========================================================
app.post('/api/collectes', async (req, res) => {
    try {
        const { 
            adresse, volTourisme, volCamion, volAgricole, 
            totalTires, totalCo2, datePassage, creneau, instructions 
        } = req.body;

        // 1. Vérification des champs obligatoires
        if (!adresse || !datePassage || totalTires <= 0) {
            return res.status(400).json({ success: false, message: "Veuillez remplir les champs obligatoires." });
        }

        // 2. Connexion à MySQL
        const connection = await mysql.createConnection(dbConfig);
        
        // 3. Préparation de la requête SQL
        const query = `
            INSERT INTO collecte 
            (adresse, vol_tourisme, vol_camion, vol_agricole, vol_total, impact_co2, date_passage, creneau, instructions) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        // 4. Exécution
        await connection.execute(query, [
            adresse, 
            volTourisme, 
            volCamion, 
            volAgricole, 
            totalTires, 
            totalCo2, 
            datePassage, 
            creneau || '', 
            instructions || ''
        ]);
        
        await connection.end();

        res.status(201).json({ success: true, message: "Collecte enregistrée avec succès dans MySQL." });
    } catch (error) {
        console.error("Erreur MySQL :", error);
        res.status(500).json({ success: false, message: "Erreur de base de données : " + error.message });
    }
});

// Route par défaut pour ouvrir la page
app.get('/collecte', (req, res) => {
    res.sendFile(path.join(__dirname, 'collecte.html'));
});

app.listen(PORT, () => {
    console.log(`Service de collecte démarré sur http://localhost:${PORT}/collecte`);
});