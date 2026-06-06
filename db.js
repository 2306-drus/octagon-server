const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: 'localhost',      
    user: 'root',          
    password: '',          
    database: 'ChatBotTests' 
});

connection.connect((err) => {
    if (err) {
        console.error('Ошибка подключения к базе данных:', err);
        return;
    }
    console.log('Подключение к базе данных ChatBotTests установлено!');
});

module.exports = connection;
