
const TelegramBot = require('node-telegram-bot-api');


const token = '8331607258:AAGr2bKNMVRFg4Dy7nJK1DtMaS6ERiRJw9I';


const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, 'Привет, октагон!');
});

bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const helpText = `
 *Список команд бота:*

/start - Приветствие
/help - Показать список команд
/site - Ссылка на сайт Октагона
/creator - Информация о создателе

Выбери команду и я отвечу!
    `;
    bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
});

bot.onText(/\/site/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, 'Сайт Октагона: https://octagon.ru/');
});

bot.onText(/\/creator/, (msg) => {
    const chatId = msg.chat.id;

    bot.sendMessage(chatId, 'Создатель бота: Иншаков Андрей Романович');
});

console.log('Telegram бот запущен! Доступные команды: /start, /help, /site, /creator');