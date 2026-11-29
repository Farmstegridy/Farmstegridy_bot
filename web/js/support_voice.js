window.SupportVoice = (() => {
    function recorder(stream) {
        const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus'];
        const mimeType = candidates.find(type => MediaRecorder.isTypeSupported?.(type));
        return mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    }

    async function upload(chunks, activeRecorder, headers) {
        const mimeType = activeRecorder.mimeType || chunks.find(chunk => chunk.type)?.type;
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size) throw new Error('Aucun son enregistré.');
        const form = new FormData();
        form.append('audio', blob, 'vocal');
        const response = await fetch('/api/admin-chat/upload-audio', { method: 'POST', body: form, headers });
        const result = await response.json();
        if (!response.ok || !result.audioUrl) throw new Error(result.error || 'Le vocal n’a pas été enregistré.');
        return result.audioUrl;
    }

    return { recorder, upload };
})();
