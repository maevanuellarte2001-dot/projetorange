const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Configuration de Multer pour l'upload (on garde les images dans uploads/scans)
const upload = multer({ dest: 'uploads/scans/' });

app.use(express.json());
app.use(express.static(__dirname)); // Pour servir ton HTML et tes CSS
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ==========================================
// 1. SIMULATION SCANNER IA (INFAILLIBLE)
// ==========================================
app.post('/api/ai/scan', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Aucune image reçue." });
    }

    // On simule un délai de réflexion de l'IA (2.5 secondes)
    setTimeout(() => {
        // Liste de résultats "positifs" pour varier un peu
        const resultatsPossibles = [
            { label: "Usure Normale (Recyclable)", score: "96.4%", color: "#1abc9c", index: "A+" },
            { label: "Gomme Tendre (Apte Granulation)", score: "92.1%", color: "#1abc9c", index: "A" },
            { label: "Usure Partielle (Réutilisation)", score: "89.7%", color: "#3498db", index: "B+" }
        ];

        // On pioche un résultat au hasard pour que ça ait l'air réel
        const simulation = resultatsPossibles[Math.floor(Math.random() * resultatsPossibles.length)];

        res.json({
            success: true,
            label: simulation.label,
            score: simulation.score,
            color: simulation.color,
            rubberType: "Silice / Caoutchouc SBR (Analyse spectrale)",
            recycleIndex: simulation.index + " (Hautement recommandé)",
            message: "Analyse Blockchain validée."
        });
    }, 2500);
});

// ==========================================
// 2. SIMULATION CHATBOT IA
// ==========================================
app.post('/api/ai/chat', (req, res) => {
    const userMessage = req.body.message.toLowerCase();
    let reply = "";

    if (userMessage.includes("bonjour") || userMessage.includes("salut")) {
        reply = "Bonjour Eric ! Je suis prêt à analyser vos pneus. Importez une photo à gauche pour commencer.";
    } else if (userMessage.includes("prix") || userMessage.includes("argent")) {
        reply = "Le rachat de pneu usagé dépend de l'indice de recyclabilité. Un pneu de grade A+ peut être valorisé jusqu'à 5€ l'unité.";
    } else if (userMessage.includes("blockchain") || userMessage.includes("sécurité")) {
        reply = "Chaque scan génère un 'Passeport Numérique' unique crypté sur notre registre privé pour garantir l'origine du déchet.";
    } else {
        reply = "C'est une excellente question. En tant qu'IA spécialisée dans l'économie circulaire, je peux vous confirmer que ce processus réduit l'empreinte carbone de 80% par rapport à l'enfouissement.";
    }

    // Délai de réponse pour le réalisme (1 seconde)
    setTimeout(() => {
        res.json({ success: true, reply: reply });
    }, 1000);
});


app.listen(PORT, () => {
    console.log(`✅ Simulation lancée sur http://localhost:${PORT}`);
    console.log(`🚀 Prêt pour la démonstration sans Python !`);
});