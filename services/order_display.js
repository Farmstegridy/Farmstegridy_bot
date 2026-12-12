const quantityFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const priceFormat = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

function numberOrNull(value) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function readItems(value) {
    if (typeof value === 'string') {
        try { value = JSON.parse(value); } catch (_) { return []; }
    }
    return Array.isArray(value) && value.every(item => typeof (item?.name || item?.productName) === 'string')
        ? value : [];
}

function formatOrderItems(order) {
    const products = typeof order.product_name === 'string' ? order.product_name.trim() : '';
    const cart = readItems(order.cart);
    const items = cart.length ? cart : readItems(order.notes);
    if (products.startsWith('• ') && !cart.length) return products;
    if (items.length) {
        return items.map(item => {
            const count = numberOrNull(item.orderCount);
            const quantity = numberOrNull(item.qty);
            const format = typeof item.orderFormat === 'string' ? item.orderFormat.trim() : '';
            const unit = typeof item.productUnit === 'string' ? item.productUnit.trim() : '';
            const price = numberOrNull(item.totalPrice);
            let detail = '';
            if (Number.isSafeInteger(count) && count > 0) {
                detail = format ? `${count} × ${format}` : `${count} article${count > 1 ? 's' : ''}`;
                if (!format && quantity !== null && quantity !== count) detail += ' · format non renseigné';
            } else if (quantity !== null) {
                const amount = quantityFormat.format(quantity);
                detail = unit ? `${amount} ${unit}` : `Quantité enregistrée : ${amount} (unité inconnue)`;
                if (typeof item.chosen_unit_amount === 'string' && item.chosen_unit_amount) {
                    detail += ` · Format : ${item.chosen_unit_amount}`;
                }
            }
            return '• ' + [item.name || item.productName, detail, price === null ? 'Prix de la ligne non enregistré' : priceFormat.format(price)]
                .filter(Boolean).join(' · ');
        }).join('\n');
    }

    if (!products) return 'Articles non renseignés';

    // Seuls les séparateurs suivant une quantité marquent la fin d’un article.
    const lines = products.replace(/(\(x(?:-?\d+(?:[.,]\d+)?|null|NaN)\)(?: \[[^\]\r\n]+\])?),[ \t]+/g, '$1\n')
        .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const itemQuantity = / \(x(-?\d+(?:[.,]\d+)?|null|NaN)\)( \[[^\]\r\n]+\])?$/;
    const hasItemQuantities = lines.some(line => itemQuantity.test(line));
    const formatted = lines.map(line => '• ' + line.replace(itemQuantity, (_, quantity, option = '') => {
        const amount = numberOrNull(quantity.replace(',', '.'));
        const detail = amount === null ? 'Quantité non renseignée' : `Quantité enregistrée : ${quantityFormat.format(amount)} (unité inconnue)`;
        return `${option} · ${detail} · Prix de la ligne non enregistré`;
    }));
    if (hasItemQuantities || order.quantity == null) return formatted.join('\n');
    return [...formatted, `Quantité enregistrée : ${order.quantity} (unité inconnue)`].join('\n');
}

function formatDeliveryPayment(order) {
    const amount = numberOrNull(order.total_price);
    if (amount === null) return 'Montant non renseigné';
    const total = priceFormat.format(amount);
    if (order.payment_method?.toLowerCase() === 'cash' && amount > 0) {
        return `À encaisser : ${total} en espèces`;
    }
    return `Total de la commande : ${total}`;
}

function deliveryWazeUrl(address) {
    if (typeof address !== 'string') return null;
    const destination = address.split(/\s+\(Note:/i, 1)[0].trim();
    if (!destination) return null;

    const url = new URL('https://waze.com/ul');
    url.searchParams.set('q', destination);
    url.searchParams.set('navigate', 'yes');
    return url.href;
}

module.exports = { formatOrderItems, formatDeliveryPayment, deliveryWazeUrl };
