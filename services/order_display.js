const quantityFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const priceFormat = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

function numberOrNull(value) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function formatOrderItems(order) {
    const cart = Array.isArray(order.cart) ? order.cart : [];
    if (cart.length && cart.every(item => typeof (item?.name || item?.productName) === 'string')) {
        return cart.map(item => {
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
            return '• ' + [item.name || item.productName, detail, price === null ? '' : priceFormat.format(price)]
                .filter(Boolean).join(' · ');
        }).join('\n');
    }

    const products = typeof order.product_name === 'string' ? order.product_name.trim() : '';
    if (!products) return 'Articles non renseignés';

    // Seuls les séparateurs suivant une quantité marquent la fin d’un article.
    const lines = products.replace(/(\(x(?:-?\d+(?:[.,]\d+)?|null|NaN)\)(?: \[[^\]\r\n]+\])?),[ \t]+/g, '$1\n')
        .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const itemQuantity = / \(x(-?\d+(?:[.,]\d+)?|null|NaN)\)( \[[^\]\r\n]+\])?$/;
    const hasItemQuantities = lines.some(line => itemQuantity.test(line));
    const formatted = lines.map(line => '• ' + line.replace(itemQuantity, (_, quantity, option = '') => {
        const amount = numberOrNull(quantity.replace(',', '.'));
        const detail = amount === null ? 'Quantité non renseignée' : `Quantité enregistrée : ${quantityFormat.format(amount)} (unité inconnue)`;
        return `${option} · ${detail}`;
    }));
    if (hasItemQuantities || order.quantity == null) return formatted.join('\n');
    return [...formatted, `Quantité enregistrée : ${order.quantity} (unité inconnue)`].join('\n');
}

module.exports = { formatOrderItems };
