function voiceFormat(header) {
    if (header.length < 12) return null;
    if (header.toString('ascii', 4, 8) === 'ftyp') return { ext: 'm4a', mime: 'audio/mp4' };
    if (header.readUInt32BE(0) === 0x1a45dfa3) return { ext: 'webm', mime: 'audio/webm' };
    if (header.toString('ascii', 0, 4) === 'OggS') return { ext: 'ogg', mime: 'audio/ogg' };
    return null;
}

module.exports = { voiceFormat };
