const userStates = new Map();

// Ключи состояний
const States = {
    MAIN_MENU: 'main_menu',
    FAQ_MENU: 'faq_menu',
    FAQ_SEARCH_KEYWORD: 'faq_search_keyword',
    FAQ_SELECT_SECTION: 'faq_select_section',
    FAQ_VIEW_QUESTIONS: 'faq_view_questions',
    FEEDBACK_WAITING: 'feedback_waiting',
    ADMIN_TICKETS_LIST: 'admin_tickets_list',
    ADMIN_REPLYING: 'admin_replying'
};

function setState(userId, state) {
    userStates.set(userId, state);
    console.log(`Пользователь ${userId} перешёл в состояние: ${state}`);
}

function getState(userId) {
    return userStates.get(userId) || States.MAIN_MENU;
}

function clearState(userId) {
    userStates.delete(userId);
}

function setTempData(userId, data) {
    const temp = userTempData.get(userId) || {};
    userTempData.set(userId, { ...temp, ...data });
}

function getTempData(userId) {
    return userTempData.get(userId) || {};
}

function clearTempData(userId) {
    userTempData.delete(userId);
}

// Временные данные
const userTempData = new Map();

module.exports = {
    States,
    setState,
    getState,
    clearState,
    setTempData,
    getTempData,
    clearTempData
};
