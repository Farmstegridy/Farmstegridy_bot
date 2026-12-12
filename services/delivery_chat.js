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

const QUICK_DELIVERY_MESSAGES = Object.freeze({
    code: 'Bonjour, quel est le code d’entrée, s’il vous plaît ?',
    meeting: 'Bonjour, où puis-je vous retrouver ?'
});

const DELIVERY_ETA_MESSAGES = Object.freeze({
    '1h': 'J’arrive dans moins d’une heure.',
    '30m': 'J’arrive dans 30 min.',
    '10m': 'J’arrive dans 10 min.',
    '5m': 'J’arrive dans 5 min.',
    here: 'Je suis arrivé au point de livraison.'
});

async function sendDeliveryChatText(bot, order, role, text) {
    if ((Number(order.chat_count) || 0) >= DELIVERY_CHAT_LIMIT) {
        return { status: 400, error: `Limite d’échanges atteinte (${DELIVERY_CHAT_LIMIT}/${DELIVERY_CHAT_LIMIT}).` };
    }

    const { incrementChatCount, appendChatHistory, _userCache } = require('./database');
    const { sendTelegramMessage, notifyAdmins } = require('./notifications');
    const { esc } = require('./utils');
    const { Markup } = require('telegraf');
    const count = await incrementChatCount(order);
    if (count === null) return { status: 409, error: 'La conversation a changé. Actualisez avant de réessayer.' };

    const message = anonymousChatText(text.trim());
    const shortId = esc(String(order.id).slice(-5));
    const fromDriver = role === 'livreur';
    const target = fromDriver ? order.user_id : order.livreur_id;
    const buttons = count < DELIVERY_CHAT_LIMIT
        ? [[Markup.button.callback('💬 Répondre', `chat_livreur_${order.id}`)]]
        : [];
    const sent = await sendTelegramMessage(target,
        `💬 <b>Message du ${role} · Commande #${shortId}</b>\n\n${esc(message)}`,
        Markup.inlineKeyboard(buttons)
    );

    const saved = await appendChatHistory(order.user_id, {
        role, target: fromDriver ? 'client' : 'livreur', text: message, orderId: order.id
    });
    if (saved) _userCache?.delete(`telegram_${String(order.user_id).replace(/^telegram_/, '')}`);
    if (bot) notifyAdmins(bot, `💬 <b>Chat de livraison #${shortId}</b>\n${role} : ${esc(message)}`).catch(() => {});
    if (!sent) {
        return { status: 502, error: saved
            ? 'Message enregistré. La notification Telegram n’a pas été remise.'
            : 'La notification Telegram n’a pas été remise.' };
    }
    return { status: 200, chatHistory: { lastMessage: message, senderRole: role, count } };
}

async function sendDeliveryEta(bot, order, message) {
    const { sendTelegramMessage, notifyAdmins } = require('./notifications');
    const { esc } = require('./utils');
    const { Markup } = require('telegraf');
    const shortId = esc(String(order.id).slice(-5));
    const buttons = [];
    if ((Number(order.chat_count) || 0) < DELIVERY_CHAT_LIMIT) {
        buttons.push([Markup.button.callback('💬 Répondre au livreur', `chat_livreur_${order.id}`)]);
    }
    buttons.push([Markup.button.callback('◀️ Menu principal', 'main_menu')]);
    const sent = await sendTelegramMessage(order.user_id,
        `🔔 <b>Votre livreur · Commande #${shortId}</b>\n\n${esc(message)}`,
        Markup.inlineKeyboard(buttons)
    );
    if (sent && bot) notifyAdmins(bot, `🔔 <b>Livraison #${shortId}</b>\n${esc(message)}`).catch(() => {});
    return Boolean(sent);
}

module.exports = {
    DELIVERY_CHAT_LIMIT, deliveryChatRole, anonymousChatText,
    QUICK_DELIVERY_MESSAGES, DELIVERY_ETA_MESSAGES, sendDeliveryChatText, sendDeliveryEta
};
