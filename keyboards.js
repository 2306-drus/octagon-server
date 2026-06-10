const mainMenuKeyboard = {
    reply_markup: {
        keyboard: [
            [{ text: '📚 FAQ' }],
            [{ text: '💬 Обратная связь' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: false
    }
};

// Меню FAQ
const faqMenuKeyboard = {
    reply_markup: {
        keyboard: [
            [{ text: '🔍 Поиск по ключевому слову' }],
            [{ text: '📂 Поиск по разделам' }],
            [{ text: '🔙 Назад в главное меню' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: false
    }
};

// Кнопка "Назад"
const backButtonKeyboard = {
    reply_markup: {
        keyboard: [
            [{ text: '🔙 Назад' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: false
    }
};

// Кнопка "Отмена"
const cancelButtonKeyboard = {
    reply_markup: {
        keyboard: [
            [{ text: '❌ Отмена' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
    }
};

// Меню для администратора
const adminMenuKeyboard = {
    reply_markup: {
        keyboard: [
            [{ text: '📚 FAQ' }],
            [{ text: '💬 Обратная связь' }],
            [{ text: '📋 Просмотреть заявки' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: false
    }
};

// Инлайн-кнопки для разделов
const sectionsKeyboard = (sections) => {
    const buttons = sections.map(section => [{ text: section, callback_data: `section_${section}` }]);
    buttons.push([{ text: '🔙 Назад', callback_data: 'back_to_faq_menu' }]);
    return {
        reply_markup: {
            inline_keyboard: buttons
        }
    };
};

// Инлайн-кнопки для вопросов
const questionsKeyboard = (questions) => {
    const buttons = questions.map(q => [{ text: q.question.substring(0, 40), callback_data: `question_${q.id}` }]);
    buttons.push([{ text: '🔙 Назад к разделам', callback_data: 'back_to_sections' }]);
    return {
        reply_markup: {
            inline_keyboard: buttons
        }
    };
};

// Инлайн-кнопки для списка заявок (админ-панель)
const ticketsListKeyboard = (tickets) => {
    const buttons = tickets.map(ticket => [
        { text: `Заявка #${ticket.id} - ${ticket.preview}`, callback_data: `ticket_${ticket.id}` }
    ]);
    buttons.push([{ text: '🔙 Назад в главное меню', callback_data: 'back_to_admin_menu' }]);
    return {
        reply_markup: {
            inline_keyboard: buttons
        }
    };
};

// Кнопки для управления заявкой
const ticketActionKeyboard = (ticketId) => ({
    reply_markup: {
        inline_keyboard: [
            [{ text: '✏️ Ответить на заявку', callback_data: `reply_ticket_${ticketId}` }],
            [{ text: '✅ Закрыть заявку', callback_data: `close_ticket_${ticketId}` }],
            [{ text: '🔙 Назад к списку', callback_data: 'back_to_tickets_list' }]
        ]
    }
});

module.exports = {
    mainMenuKeyboard,
    faqMenuKeyboard,
    backButtonKeyboard,
    cancelButtonKeyboard,
    adminMenuKeyboard,
    sectionsKeyboard,
    questionsKeyboard,
    ticketsListKeyboard,
    ticketActionKeyboard
};