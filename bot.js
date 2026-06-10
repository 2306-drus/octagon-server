require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const db = require('./db');
const Fuse = require('fuse.js');
const {
    mainMenuKeyboard,
    faqMenuKeyboard,
    backButtonKeyboard,
    cancelButtonKeyboard,
    adminMenuKeyboard,
    sectionsKeyboard,
    questionsKeyboard,
    ticketsListKeyboard,
    ticketActionKeyboard
} = require('./keyboards');
const { States, setState, getState, clearState, setTempData, getTempData, clearTempData } = require('./states');

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });

// Получение роли пользователя
async function getUserRole(userId) {
    try {
        const [rows] = await db.query('SELECT role FROM bot_users WHERE user_id = ?', [userId]);
        if (rows.length === 0) {
            await db.query('INSERT INTO bot_users (user_id, role) VALUES (?, 0)', [userId]);
            return 0;
        }
        return rows[0].role;
    } catch (err) {
        console.error('Ошибка получения роли:', err);
        return 0;
    }
}

// Получение меню по роли
async function getMenuByRole(userId) {
    const role = await getUserRole(userId);
    return role === 1 ? adminMenuKeyboard : mainMenuKeyboard;
}

// Команда /start
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const username = msg.from.username || '';
    const firstName = msg.from.first_name || '';
    const lastName = msg.from.last_name || '';

    try {
        await db.query(
            `INSERT INTO bot_users (user_id, username, first_name, last_name, role)
             VALUES (?, ?, ?, ?, 0)
             ON DUPLICATE KEY UPDATE username = ?, first_name = ?, last_name = ?`,
            [userId, username, firstName, lastName, username, firstName, lastName]
        );
    } catch (err) {
        console.error('Ошибка регистрации:', err);
    }

    clearState(userId);
    const menu = await getMenuByRole(userId);
    await bot.sendMessage(chatId, '🤖 *Добро пожаловать в бот поддержки Октагона!*\n\nВыберите нужный раздел:', {
        parse_mode: 'Markdown',
        ...menu
    });
});

// Обработка текстовых сообщений
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;

    if (!text) return;

    const currentState = getState(userId);
    const role = await getUserRole(userId);

    // Кнопка "Назад"
    if (text === '🔙 Назад' || text === '🔙 Назад в главное меню') {
        clearState(userId);
        clearTempData(userId);
        const menu = await getMenuByRole(userId);
        await bot.sendMessage(chatId, 'Возврат в главное меню.', menu);
        return;
    }

    // Кнопка "Отмена"
    if (text === '❌ Отмена') {
        clearState(userId);
        clearTempData(userId);
        const menu = await getMenuByRole(userId);
        await bot.sendMessage(chatId, '❌ Действие отменено.', menu);
        return;
    }

    // Главное меню
    if (currentState === States.MAIN_MENU || !currentState) {
        if (text === '📚 FAQ') {
            setState(userId, States.FAQ_MENU);
            await bot.sendMessage(chatId, '📚 *Раздел FAQ*\n\nКак вы хотите найти ответ?', {
                parse_mode: 'Markdown',
                ...faqMenuKeyboard
            });
        } else if (text === '💬 Обратная связь') {
            setState(userId, States.FEEDBACK_WAITING);
            await bot.sendMessage(chatId, '💬 *Обратная связь*\n\nНапишите ваше сообщение. Мы ответим вам в ближайшее время.', {
                parse_mode: 'Markdown',
                ...cancelButtonKeyboard
            });
        } else if (role === 1 && text === '📋 Просмотреть заявки') {
            await showTicketsList(chatId, userId);
        } else {
            const menu = await getMenuByRole(userId);
            await bot.sendMessage(chatId, 'Пожалуйста, выберите действие, нажав на кнопку:', menu);
        }
        return;
    }

    // Меню FAQ
    if (currentState === States.FAQ_MENU) {
        if (text === '🔍 Поиск по ключевому слову') {
            setState(userId, States.FAQ_SEARCH_KEYWORD);
            await bot.sendMessage(chatId, '🔍 *Поиск по ключевому слову*\n\nВведите слово или фразу для поиска:', {
                parse_mode: 'Markdown',
                ...cancelButtonKeyboard
            });
        } else if (text === '📂 Поиск по разделам') {
            await showSections(chatId, userId);
        } else {
            await bot.sendMessage(chatId, 'Пожалуйста, выберите действие:', faqMenuKeyboard);
        }
        return;
    }

    // Поиск по ключевому слову
    if (currentState === States.FAQ_SEARCH_KEYWORD) {
        await searchByKeyword(chatId, userId, text);
        return;
    }

    // Обратная связь
    if (currentState === States.FEEDBACK_WAITING) {
        await saveFeedback(chatId, userId, text, msg);
        clearState(userId);
        const menu = await getMenuByRole(userId);
        await bot.sendMessage(chatId, '✅ Ваше сообщение отправлено! Мы ответим вам в ближайшее время.', menu);
        return;
    }

    // Админ отвечает на заявку
    if (currentState === States.ADMIN_REPLYING) {
        const tempData = getTempData(userId);
        const ticketId = tempData.currentTicketId;
        if (ticketId) {
            await sendReplyToUser(chatId, userId, ticketId, text);
            clearState(userId);
            clearTempData(userId);
            await showTicketsList(chatId, userId);
        }
        return;
    }

    // Если состояние не определено
    setState(userId, States.MAIN_MENU);
    const menu = await getMenuByRole(userId);
    await bot.sendMessage(chatId, 'Пожалуйста, выберите действие:', menu);
});

// Показать разделы
async function showSections(chatId, userId) {
    try {
        const [sections] = await db.query('SELECT DISTINCT section FROM faq_items ORDER BY section');
        if (sections.length === 0) {
            await bot.sendMessage(chatId, 'В базе данных пока нет разделов.');
            return;
        }
        const sectionNames = sections.map(s => s.section);
        setState(userId, States.FAQ_SELECT_SECTION);
        setTempData(userId, { sections: sectionNames });
        await bot.sendMessage(chatId, '📂 *Выберите раздел:*', {
            parse_mode: 'Markdown',
            ...sectionsKeyboard(sectionNames)
        });
    } catch (err) {
        console.error('Ошибка:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при загрузке разделов.');
    }
}

// Поиск по ключевому слову
async function searchByKeyword(chatId, userId, keyword) {
    if (keyword.length < 2) {
        await bot.sendMessage(chatId, '🔍 Введите слово длиной не менее 2 символов.', cancelButtonKeyboard);
        return;
    }

    try {
        const [items] = await db.query('SELECT id, question, answer, section FROM faq_items');
        if (items.length === 0) {
            await bot.sendMessage(chatId, '📭 В базе данных пока нет вопросов.');
            return;
        }

        const options = {
            keys: ['question', 'answer'],
            threshold: 0.4,
            ignoreLocation: true
        };
        const fuse = new Fuse(items, options);
        const results = fuse.search(keyword);

        if (results.length === 0) {
            const notFoundKeyboard = {
                reply_markup: {
                    keyboard: [['🔙 Назад'], ['🏠 Главное меню']],
                    resize_keyboard: true
                }
            };
            await bot.sendMessage(chatId, '❌ *Вопрос не найден!*\n\nПопробуйте другой запрос.', {
                parse_mode: 'Markdown',
                ...notFoundKeyboard
            });
            return;
        }

        let response = `🔍 *Результаты поиска по запросу:* "${keyword}"\n\n`;
        for (let i = 0; i < Math.min(5, results.length); i++) {
            const item = results[i].item;
            response += `*${i + 1}. ${item.question}*\n📖 ${item.answer.substring(0, 150)}${item.answer.length > 150 ? '...' : ''}\n\n`;
        }

        await bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
        setState(userId, States.FAQ_MENU);
        await bot.sendMessage(chatId, 'Выберите действие:', faqMenuKeyboard);
    } catch (err) {
        console.error('Ошибка поиска:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при поиске.');
    }
}

// Сохранение обратной связи
async function saveFeedback(chatId, userId, message, msg) {
    try {
        let [tickets] = await db.query(
            'SELECT id FROM tickets WHERE user_id = ? AND status = "open" ORDER BY created_at DESC LIMIT 1',
            [userId]
        );

        let ticketId;
        if (tickets.length === 0) {
            const [result] = await db.query('INSERT INTO tickets (user_id, status) VALUES (?, "open")', [userId]);
            ticketId = result.insertId;
            console.log(`📋 Новая заявка #${ticketId} от пользователя ${userId}`);
            
            // Уведомляем администраторов
            await notifyAdmins(`📋 Новая заявка #${ticketId} от пользователя!`);
        } else {
            ticketId = tickets[0].id;
        }

        await db.query(
            'INSERT INTO ticket_messages (ticket_id, sender_id, message_text) VALUES (?, ?, ?)',
            [ticketId, userId, message]
        );

    } catch (err) {
        console.error('Ошибка сохранения заявки:', err);
    }
}

// Уведомление администраторов
async function notifyAdmins(message) {
    try {
        const [admins] = await db.query('SELECT user_id FROM bot_users WHERE role = 1');
        for (const admin of admins) {
            try {
                await bot.sendMessage(admin.user_id, `🔔 ${message}`);
            } catch (err) {
                console.error(`Не удалось отправить уведомление админу ${admin.user_id}:`, err);
            }
        }
    } catch (err) {
        console.error('Ошибка уведомления админов:', err);
    }
}

// Показать список заявок (админ-панель)
async function showTicketsList(chatId, userId) {
    try {
        const [tickets] = await db.query(`
            SELECT DISTINCT t.id, t.status, t.created_at,
                (SELECT message_text FROM ticket_messages WHERE ticket_id = t.id ORDER BY created_at ASC LIMIT 1) as first_message
            FROM tickets t
            ORDER BY t.created_at DESC
        `);

        if (tickets.length === 0) {
            await bot.sendMessage(chatId, '📋 Нет ни одной заявки.');
            return;
        }

        const ticketsWithPreview = tickets.map(ticket => {
            let preview = ticket.first_message || 'Нет сообщений';
            preview = preview.substring(0, 32);
            return {
                id: ticket.id,
                status: ticket.status,
                preview: preview
            };
        });

        setState(userId, States.ADMIN_TICKETS_LIST);
        await bot.sendMessage(chatId, '📋 *Список заявок*\n\nВыберите заявку для просмотра:', {
            parse_mode: 'Markdown',
            ...ticketsListKeyboard(ticketsWithPreview)
        });
    } catch (err) {
        console.error('Ошибка получения заявок:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при загрузке заявок.');
    }
}

// Показать детали заявки
async function showTicketDetails(chatId, userId, ticketId) {
    try {
        const [tickets] = await db.query(`
            SELECT t.id, t.status, t.created_at, u.user_id, u.username, u.first_name
            FROM tickets t
            JOIN bot_users u ON t.user_id = u.user_id
            WHERE t.id = ?
        `, [ticketId]);

        if (tickets.length === 0) {
            await bot.sendMessage(chatId, '❌ Заявка не найдена.');
            return;
        }

        const ticket = tickets[0];
        const userName = ticket.username || `${ticket.first_name}` || ticket.user_id;
        
        // Получаем сообщения заявки
        const [messages] = await db.query(`
            SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC
        `, [ticketId]);

        let messagesText = `📋 *Заявка #${ticket.id}*\n👤 Пользователь: ${userName}\n📅 Создана: ${ticket.created_at}\n📊 Статус: ${ticket.status === 'open' ? '🟢 Открыта' : '🔴 Закрыта'}\n\n`;
        messagesText += `*История сообщений:*\n`;
        
        for (const msg of messages) {
            const sender = msg.sender_id === ticket.user_id ? 'Пользователь' : 'Админ';
            messagesText += `\n📝 *${sender}:* ${msg.message_text}\n`;
        }

        setTempData(userId, { currentTicketId: ticketId });
        await bot.sendMessage(chatId, messagesText, { parse_mode: 'Markdown' });
        await bot.sendMessage(chatId, 'Выберите действие:', ticketActionKeyboard(ticketId));
        
    } catch (err) {
        console.error('Ошибка получения деталей заявки:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при загрузке деталей заявки.');
    }
}

// Отправить ответ пользователю
async function sendReplyToUser(adminChatId, adminId, ticketId, replyText) {
    try {
        const [tickets] = await db.query(`
            SELECT user_id FROM tickets WHERE id = ?
        `, [ticketId]);

        if (tickets.length === 0) {
            await bot.sendMessage(adminChatId, '❌ Заявка не найдена.');
            return;
        }

        const userId = tickets[0].user_id;
        
        // Сохраняем сообщение админа в БД
        await db.query(
            'INSERT INTO ticket_messages (ticket_id, sender_id, message_text) VALUES (?, ?, ?)',
            [ticketId, adminId, replyText]
        );

        // Отправляем сообщение пользователю
        await bot.sendMessage(userId, `📩 *Ответ на вашу заявку #${ticketId}:*\n\n${replyText}`, {
            parse_mode: 'Markdown'
        });

        await bot.sendMessage(adminChatId, '✅ Ответ отправлен пользователю!');
        
    } catch (err) {
        console.error('Ошибка отправки ответа:', err);
        await bot.sendMessage(adminChatId, '❌ Ошибка при отправке ответа.');
    }
}

// Закрыть заявку
async function closeTicket(chatId, ticketId) {
    try {
        await db.query('UPDATE tickets SET status = "closed" WHERE id = ?', [ticketId]);
        await bot.sendMessage(chatId, '✅ Заявка закрыта!');
        await showTicketsList(chatId, chatId); // Обновляем список
    } catch (err) {
        console.error('Ошибка закрытия заявки:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при закрытии заявки.');
    }
}

// Обработка inline-кнопок
bot.on('callback_query', async (callbackQuery) => {
    const chatId = callbackQuery.message.chat.id;
    const userId = callbackQuery.from.id;
    const data = callbackQuery.data;

    await bot.answerCallbackQuery(callbackQuery.id);

    // Разделы FAQ
    if (data.startsWith('section_')) {
        const section = data.replace('section_', '');
        await showQuestions(chatId, userId, section);
    }
    // Вопросы FAQ
    else if (data.startsWith('question_')) {
        const questionId = parseInt(data.replace('question_', ''));
        await showAnswer(chatId, userId, questionId);
    }
    else if (data === 'back_to_sections') {
        await showSections(chatId, userId);
    }
    else if (data === 'back_to_faq_menu') {
        setState(userId, States.FAQ_MENU);
        await bot.sendMessage(chatId, 'Возврат в меню FAQ.', faqMenuKeyboard);
    }
    else if (data === 'back_to_admin_menu') {
        clearState(userId);
        clearTempData(userId);
        const menu = await getMenuByRole(userId);
        await bot.sendMessage(chatId, 'Возврат в главное меню.', menu);
    }
    else if (data === 'back_to_tickets_list') {
        await showTicketsList(chatId, userId);
    }
    // Выбор заявки админом
    else if (data.startsWith('ticket_')) {
        const ticketId = parseInt(data.replace('ticket_', ''));
        await showTicketDetails(chatId, userId, ticketId);
    }
    // Ответ на заявку
    else if (data.startsWith('reply_ticket_')) {
        const ticketId = parseInt(data.replace('reply_ticket_', ''));
        setState(userId, States.ADMIN_REPLYING);
        setTempData(userId, { currentTicketId: ticketId });
        await bot.sendMessage(chatId, '✏️ *Введите ваш ответ для пользователя:*', {
            parse_mode: 'Markdown',
            ...cancelButtonKeyboard
        });
    }
    // Закрыть заявку
    else if (data.startsWith('close_ticket_')) {
        const ticketId = parseInt(data.replace('close_ticket_', ''));
        await closeTicket(chatId, ticketId);
    }
});

// Показать вопросы раздела
async function showQuestions(chatId, userId, section) {
    try {
        const [questions] = await db.query('SELECT id, question FROM faq_items WHERE section = ?', [section]);
        if (questions.length === 0) {
            await bot.sendMessage(chatId, 'В этом разделе нет вопросов.');
            return;
        }
        await bot.sendMessage(chatId, `📚 *Раздел: ${section}*\n\nВыберите вопрос:`, {
            parse_mode: 'Markdown',
            ...questionsKeyboard(questions)
        });
    } catch (err) {
        console.error('Ошибка:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при загрузке вопросов.');
    }
}

// Показать ответ на вопрос
async function showAnswer(chatId, userId, questionId) {
    try {
        const [rows] = await db.query('SELECT question, answer, section FROM faq_items WHERE id = ?', [questionId]);
        if (rows.length === 0) {
            await bot.sendMessage(chatId, 'Вопрос не найден.');
            return;
        }
        const item = rows[0];
        const response = `❓ *Вопрос:* ${item.question}\n\n📖 *Ответ:* ${item.answer}`;
        await bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
        
        const backKeyboard = {
            reply_markup: {
                inline_keyboard: [[{ text: '🔙 Назад к разделам', callback_data: 'back_to_sections' }]]
            }
        };
        await bot.sendMessage(chatId, 'Выберите дальнейшее действие:', backKeyboard);
    } catch (err) {
        console.error('Ошибка:', err);
        await bot.sendMessage(chatId, '❌ Ошибка при загрузке ответа.');
    }
}

console.log('🤖 Бот поддержки Октагона запущен!');
