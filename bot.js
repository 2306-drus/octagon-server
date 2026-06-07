const TelegramBot = require('node-telegram-bot-api');
const mysql = require('mysql2');

const token = '8331607258:AAGr2bKNMVRFg4Dy7nJK1DtMaS6ERiRJw9I';

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'ChatBotTests'
});

db.connect((err) => {
    if (err) {
        console.error('❌ Ошибка подключения к БД:', err);
    } else {
        console.log('✅ Подключение к базе данных ChatBotTests установлено!');
    }
});

const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '🤖 Привет, октагон!\n\nДоступные команды:\n/help - помощь\n/site - сайт\n/creator - создатель\n/randomItem - случайный предмет\n/getItemByID?id=число - найти предмет\n/deleteItem?id=число - удалить предмет');
});

bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const helpText = `
📋 *СПИСОК КОМАНД БОТА*

/start - Приветствие
/help - Показать этот список
/site - Ссылка на сайт Октагона
/creator - Информация о создателе

🛢️ *КОМАНДЫ ДЛЯ РАБОТЫ С БАЗОЙ ДАННЫХ:*

/randomItem - Показать случайный предмет из базы
/getItemByID?id=число - Найти предмет по ID (пример: /getItemByID?id=1)
/deleteItem?id=число - Удалить предмет по ID (пример: /deleteItem?id=1)
    `;
    bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
});

bot.onText(/\/site/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '🌐 Официальный сайт Октагона: https://octagon.ru/');
});

bot.onText(/\/creator/, (msg) => {
    const chatId = msg.chat.id;

    bot.sendMessage(chatId, 'Иншаков Андрей Романович');
});

bot.onText(/\/randomItem/, (msg) => {
    const chatId = msg.chat.id;
    
    const sql = 'SELECT * FROM Items ORDER BY RAND() LIMIT 1';
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Ошибка запроса:', err);
            bot.sendMessage(chatId, '❌ Ошибка при получении случайного предмета');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, '📭 В базе данных пока нет предметов. Добавь их через веб-интерфейс: /addItem?name=X&desc=Y');
            return;
        }
        
        const item = results[0];
        
        const message = `${item.id} - ${item.name}: ${item.desc}`;
        
        bot.sendMessage(chatId, `🎲 *Случайный предмет:*\n${message}`, { parse_mode: 'Markdown' });
    });
});

bot.onText(/\/getItemByID\?id=(\d+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const id = match[1]; 
    
    const sql = 'SELECT * FROM Items WHERE id = ?';
    
    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Ошибка запроса:', err);
            bot.sendMessage(chatId, '❌ Ошибка при поиске предмета');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, `❌ Предмет с ID ${id} не найден.`);
            return;
        }
        
        const item = results[0];
        const message = `${item.id} - ${item.name}: ${item.desc}`;
        
        bot.sendMessage(chatId, `🔍 *Найден предмет:*\n${message}`, { parse_mode: 'Markdown' });
    });
});

bot.onText(/\/deleteItem\?id=(\d+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const id = match[1];
    
    const checkSql = 'SELECT * FROM Items WHERE id = ?';
    
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            console.error('Ошибка проверки:', err);
            bot.sendMessage(chatId, '❌ Ошибка при проверке предмета');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, `❌ Ошибка: Предмет с ID ${id} не существует.`);
            return;
        }
        
        const itemName = results[0].name;
        
        const deleteSql = 'DELETE FROM Items WHERE id = ?';
        
        db.query(deleteSql, [id], (err) => {
            if (err) {
                console.error('Ошибка удаления:', err);
                bot.sendMessage(chatId, '❌ Ошибка при удалении предмета');
                return;
            }
            
            bot.sendMessage(chatId, `✅ Удачно! Предмет "${itemName}" (ID: ${id}) удалён из базы данных.`);
        });
    });
});

console.log('🤖 Telegram бот запущен!');
console.log('Доступные команды:');
console.log('  /start, /help, /site, /creator');
console.log('  /randomItem');
console.log('  /getItemByID?id=число');
console.log('  /deleteItem?id=число');