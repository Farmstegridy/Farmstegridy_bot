const DELIVERY_CHAT_LIMIT = 15;
const ACTIVE_STATUSES = new Set(['taken', 'accepted', 'delivering', 'near', 'arrived']);

function deliveryChatRole(order, userId) {
    if (!order || !ACTIVE_STATUSES.has(order.status) || !order.user_id || !order.livreur_id || !userId) return null;
    const id = String(userId).replace(/^telegram_/, '');
    if (id === String(order.user_id).replace(/^telegram_/, '')) return 'client';
    if (id === String(order.livreur_id).replace(/^telegram_/, '')) return 'livreur';
    return null;
}

function anonymousChatText(text) {
    return typeof text === 'string'
        ? text.replace(/(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\/[^\s<>]+|tg:\/\/[^\s<>]+|@[a-z0-9_]+/gi, '[contact masqué]')
        : '';
}

module.exports = { DELIVERY_CHAT_LIMIT, deliveryChatRole, anonymousChatText };
