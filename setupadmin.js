const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function createAdmin() {
    const dbConfig = { host: 'localhost', user: 'root', password: '', database: 'recycletire' };
    const connection = await mysql.createConnection(dbConfig);

    const email = 'admin@tirerecycle.com';
    const plainPassword = 'masterSLED2026';
    
    // Le '10' est le "saltRounds" (le niveau de complexité du hachage)
    const hashedPassword = await bcrypt.hash(plainPassword, 10); 

    try {
        await connection.execute(
            `INSERT INTO utilisateurs (nom_complet, email, mot_de_passe, role, statut) 
             VALUES (?, ?, ?, 'admin', 'actif')`,
            ['Eric Lorryl SOBZE', email, hashedPassword]
        );
        console.log(`✅ Compte admin créé avec succès !`);
        console.log(`Mot de passe haché en base : ${hashedPassword}`);
    } catch (err) {
        console.log(`Erreur (peut-être que l'email existe déjà) : ${err.message}`);
    }
    await connection.end();
}

createAdmin();