const mysql = require('mysql2/promise');  // ← ДОБАВЬ /promise

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'ChatBotTests',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Проверка подключения
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ База данных ChatBotTests подключена');
        connection.release();
    } catch (err) {
        console.error('❌ Ошибка подключения к БД:', err);
    }
}

testConnection();

module.exports = pool;