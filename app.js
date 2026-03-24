document.addEventListener('DOMContentLoaded', () => {

    // === Elements ===
    const navCreate = document.getElementById('nav-create');
    const navSettings = document.getElementById('nav-settings');
    const viewCreate = document.getElementById('view-create');
    const viewSettings = document.getElementById('view-settings');

    const promptInput = document.getElementById('promptInput');
    const ratioSelect = document.getElementById('ratioSelect');
    const styleSelect = document.getElementById('styleSelect');
    const generateBtn = document.getElementById('generateBtn');
    const btnText = document.querySelector('.btn-text');
    const genSpinner = document.getElementById('genSpinner');
    const errorMessage = document.getElementById('errorMessage');

    const previewArea = document.getElementById('previewArea');
    const previewPlaceholder = document.getElementById('previewPlaceholder');
    const resultImage = document.getElementById('resultImage');
    const imageActions = document.getElementById('imageActions');
    const downloadBtn = document.getElementById('downloadBtn');

    const apiKeyInput = document.getElementById('apiKeyInput');
    const endpointInput = document.getElementById('endpointInput');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const settingsMessage = document.getElementById('settingsMessage');

    let currentImageDataUrl = '';

    // === Navigation Logic ===
    function switchView(viewName) {
        if (viewName === 'create') {
            viewCreate.classList.add('active');
            viewSettings.classList.remove('active');
            navCreate.classList.add('active');
            navSettings.classList.remove('active');
        } else {
            viewCreate.classList.remove('active');
            viewSettings.classList.add('active');
            navCreate.classList.remove('active');
            navSettings.classList.add('active');
        }
    }

    navCreate.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('create');
    });

    navSettings.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('settings');
    });

    // === Settings Logic ===
    function loadSettings() {
        const savedApiKey = localStorage.getItem('nanobanana_apiKey') || '';
        const savedEndpoint = localStorage.getItem('nanobanana_endpoint') || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash:predict';

        apiKeyInput.value = savedApiKey;
        endpointInput.value = savedEndpoint;
    }

    saveSettingsBtn.addEventListener('click', () => {
        localStorage.setItem('nanobanana_apiKey', apiKeyInput.value.trim());
        localStorage.setItem('nanobanana_endpoint', endpointInput.value.trim());

        settingsMessage.classList.remove('hidden');
        setTimeout(() => {
            settingsMessage.classList.add('hidden');
        }, 2000);
    });

    // === Initialization ===
    loadSettings();

    // === Generation Logic ===
    generateBtn.addEventListener('click', async () => {
        const prompt = promptInput.value.trim();
        if (!prompt) {
            showError('プロンプトを入力してください！');
            return;
        }

        const apiKey = localStorage.getItem('nanobanana_apiKey');
        const endpoint = localStorage.getItem('nanobanana_endpoint');

        if (!apiKey) {
            showError('設定画面からAPIキーを設定してください。');
            setTimeout(() => switchView('settings'), 1500);
            return;
        }

        // Combine prompt with style if selected
        const styleVal = styleSelect.value;
        let finalPrompt = prompt;
        if (styleVal === 'anime') finalPrompt += ", anime style, high quality illustration";
        if (styleVal === 'photorealistic') finalPrompt += ", photorealistic, high resolution photograph, 8k, highly detailed";
        if (styleVal === '3d-render') finalPrompt += ", unreal engine 5 render, octane render, 3d, highly detailed";
        if (styleVal === 'watercolor') finalPrompt += ", watercolor painting, artistic, expressive strokes";

        const aspectRatio = ratioSelect.value;

        setLoading(true);
        hideError();
        resetPreview();

        try {
            const url = new URL(endpoint);
            url.searchParams.append('key', apiKey);

            const payload = {
                instances: [{ prompt: finalPrompt }],
                parameters: {
                    sampleCount: 1,
                    aspectRatio: aspectRatio
                }
            };

            const response = await fetch(url.toString(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                let errStr = `エラーが発生しました (${response.status})`;
                try {
                    const errData = await response.json();
                    errStr = errData.error?.message || errStr;
                } catch (e) { }
                throw new Error(errStr);
            }

            const data = await response.json();

            let imageBase64;
            if (data.predictions && data.predictions.length > 0) {
                imageBase64 = data.predictions[0].bytesBase64Encoded || data.predictions[0].image?.imageBytes;
            }

            if (!imageBase64) {
                throw new Error("画像データがレスポンスに含まれていません");
            }

            currentImageDataUrl = `data:image/png;base64,${imageBase64}`;
            showImage(currentImageDataUrl, aspectRatio);

        } catch (err) {
            console.error(err);
            showError(err.message || "画像生成中に予期せぬエラーが発生しました");
        } finally {
            setLoading(false);
        }
    });

    // === UI Helpers ===
    function setLoading(isLoading) {
        generateBtn.disabled = isLoading;
        if (isLoading) {
            btnText.textContent = '生成中...';
            genSpinner.style.display = 'inline-block';
        } else {
            btnText.textContent = '生成を開始する';
            genSpinner.style.display = 'none';
        }
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.add('show');
    }

    function hideError() {
        errorMessage.textContent = '';
        errorMessage.classList.remove('show');
    }

    function resetPreview() {
        previewPlaceholder.classList.remove('hidden');
        resultImage.classList.add('hidden');
        imageActions.classList.add('hidden');
        previewArea.style.borderStyle = 'dashed';
    }

    function showImage(src, ratio) {
        previewPlaceholder.classList.add('hidden');
        resultImage.src = src;
        resultImage.classList.remove('hidden');
        imageActions.classList.remove('hidden');
        previewArea.style.borderStyle = 'solid';

        // アスペクト比に合わせてプレビュー枠を調整
        const [w, h] = ratio.split(':').map(Number);
        previewArea.style.aspectRatio = `${w}/${h}`;

        // ダウンロードボタン表示エリア等
    }

    // === Download Logic ===
    downloadBtn.addEventListener('click', () => {
        if (!currentImageDataUrl) return;

        fetch(currentImageDataUrl)
            .then(res => res.blob())
            .then(blob => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                const timestamp = new Date().getTime();
                a.download = `NanoBanana2_${timestamp}.png`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            });
    });

});
