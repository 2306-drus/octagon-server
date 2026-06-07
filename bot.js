const TelegramBot = require('node-telegram-bot-api');


const token = '8331607258:AAHQnXllq8iYTnfKdng36RS4PaMry2S5_wY';

const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id; 
    
    
    bot.sendMessage(chatId, 'Привет, октагон!');
});

console.log('Telegram бот запущен! Напиши ему /start');