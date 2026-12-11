 // Slow, sparse hearts — quiet backdrop, not a cartoon shower
function createHearts() {
    const hearts = document.querySelector('.hearts');
    const heart = document.createElement('div');
    heart.classList.add('heart');
    heart.textContent = '♡';
    heart.style.left = Math.random() * 100 + 'vw';
    heart.style.animationDuration = (Math.random() * 10 + 14) + 's';
    heart.style.opacity = (Math.random() * 0.12 + 0.04).toString();
    heart.style.fontSize = (Math.random() * 10 + 10) + 'px';
    hearts.appendChild(heart);
    setTimeout(() => heart.remove(), 24000);
}

setInterval(createHearts, 1600);

// Fullscreen TikTok intro → Valentine step when video ends
(function initTikTokIntro() {
    const TIKTOK_ORIGIN = 'https://www.tiktok.com';
    const intro = document.getElementById('video-intro');
    const player = document.getElementById('tiktok-player');
    const soundOverlay = document.getElementById('tiktok-sound-overlay');
    const stepLetter = document.getElementById('step-letter');
    if (!intro || !player || !stepLetter) return;

    const INTRO_STOP_AT = 55.5;
    let finished = false;
    let introSoundRequested = false;

    function messagePlayer(type, value) {
        if (!player.contentWindow) return;
        const message = { type, 'x-tiktok-player': true };
        if (value !== undefined) message.value = value;
        player.contentWindow.postMessage(message, TIKTOK_ORIGIN);
    }

    function applyIntroSound() {
        if (!introSoundRequested) return;
        messagePlayer('unMute');
        messagePlayer('play');
    }

    function enableSound() {
        if (introSoundRequested) {
            applyIntroSound();
            return;
        }
        introSoundRequested = true;
        intro.classList.add('sound-enabled');
        applyIntroSound();
        primeThemeAudioFromGesture();
        [200, 500, 1000].forEach((ms) => setTimeout(applyIntroSound, ms));
    }

    if (soundOverlay) {
        soundOverlay.addEventListener('pointerup', (e) => {
            e.preventDefault();
            enableSound();
        });
        soundOverlay.addEventListener('click', (e) => {
            e.preventDefault();
            enableSound();
        });
    }

    function finishIntro() {
        if (finished) return;
        finished = true;
        intro.classList.remove('active');
        document.body.classList.remove('intro-active');
        document.body.classList.add('letter-active');
        stepLetter.classList.add('active');
        startLetterSequence();
        startTheme();
    }

    window.addEventListener('message', (event) => {
        if (event.origin !== 'https://www.tiktok.com') return;
        if (event.source !== player.contentWindow) return;

        const data = event.data;
        if (!data || !data['x-tiktok-player']) return;

        if (data.type === 'onPlayerReady' && introSoundRequested) {
            applyIntroSound();
        }

        if (data.type === 'onStateChange' && introSoundRequested && data.value === 1) {
            applyIntroSound();
        }

        if (data.type === 'onStateChange' && data.value === 0) {
            finishIntro();
            return;
        }

        if (data.type === 'onCurrentTime' && data.value) {
            const { currentTime, duration } = data.value;
            const reachedMark = currentTime >= INTRO_STOP_AT;
            const reachedEnd = duration > 0 && currentTime >= duration - 0.3;
            if (reachedMark || reachedEnd) {
                messagePlayer('pause');
                finishIntro();
            }
        }
    });
})();

function startLetterSequence() {
    const lines = document.querySelectorAll('#step-letter .letter-line:not(.letter-line--break)');
    const btn = document.getElementById('letter-continue');
    const delayBetween = 1400;
    const startDelay = 600;

    lines.forEach((line, index) => {
        setTimeout(() => {
            line.classList.add('show');
        }, startDelay + index * delayBetween);
    });

    const btnDelay = startDelay + lines.length * delayBetween + 400;
    setTimeout(() => {
        if (!btn) return;
        btn.hidden = false;
        requestAnimationFrame(() => btn.classList.add('show'));
    }, btnDelay);
}

const THEME_SRC = 'https://www.tiktok.com/player/v1/7337660822396636417?embed_from=webapp_share&music_info=0&description=0&rel=0&loop=1&autoplay=1&muted=1&controls=0';
const FINALE_SRC = 'https://www.tiktok.com/player/v1/7700675012528704788?embed_from=webapp_share&music_info=0&description=0&rel=0&loop=1&autoplay=1&muted=1&controls=0';
const TIKTOK_ORIGIN = 'https://www.tiktok.com';
let themeAudible = false;
let activeMusic = 'theme';
let themeAutoPlayTimer = null;
let themeUserPrimed = false;
let themeHoldUntilLetter = false;

function musicPlayer() {
    return document.getElementById(activeMusic === 'finale' ? 'finale-player' : 'theme-player');
}

function postTo(player, type) {
    if (!player || !player.contentWindow) return;
    player.contentWindow.postMessage({ type, 'x-tiktok-player': true }, TIKTOK_ORIGIN);
}

function themeMessage(type) {
    postTo(musicPlayer(), type);
}

function setThemeToggle(playing) {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    toggle.hidden = false;
    toggle.classList.toggle('is-on', playing);
    toggle.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
    toggle.textContent = playing ? '♪' : 'Play music';
}

function syncPlayerSound(player) {
    if (!player || player.dataset.wantsSound !== '1') return;
    if (player.dataset.playerReady !== '1' || !player.contentWindow) return;
    if (player.id === 'theme-player' && themeHoldUntilLetter) {
        postTo(player, 'mute');
        postTo(player, 'pause');
        return;
    }
    postTo(player, 'play');
    postTo(player, 'unMute');
    if (player.id === 'theme-player' && activeMusic === 'theme') {
        themeAudible = true;
        setThemeToggle(true);
    }
    if (player.id === 'finale-player' && activeMusic === 'finale') {
        themeAudible = true;
        setThemeToggle(true);
    }
}

function loadPlayer(id, src) {
    const player = document.getElementById(id);
    if (!player || player.dataset.ready) return player;
    player.dataset.ready = '1';
    player.src = src;
    window.addEventListener('message', (event) => {
        if (event.origin !== TIKTOK_ORIGIN) return;
        if (event.source !== player.contentWindow) return;
        const data = event.data;
        if (!data || !data['x-tiktok-player']) return;
        if (data.type === 'onPlayerReady') {
            player.dataset.playerReady = '1';
            syncPlayerSound(player);
        }
    });
    return player;
}

function cancelThemeAutoPlay() {
    if (themeAutoPlayTimer) {
        clearTimeout(themeAutoPlayTimer);
        themeAutoPlayTimer = null;
    }
}

function playThemeAudible() {
    if (activeMusic !== 'theme' || themeAudible) return;
    const player = document.getElementById('theme-player');
    if (!player || player.dataset.stopped === '1') return;
    cancelThemeAutoPlay();
    player.dataset.wantsSound = '1';
    syncPlayerSound(player);
}

function scheduleThemeAutoPlay() {
    cancelThemeAutoPlay();
    themeAutoPlayTimer = setTimeout(() => {
        themeAutoPlayTimer = null;
        playThemeAudible();
    }, 1000);
}

/** Unlock theme TikTok during a real click (intro sound). Stays muted until letter step. */
function primeThemeAudioFromGesture() {
    themeUserPrimed = true;
    themeHoldUntilLetter = true;
    activeMusic = 'theme';
    const player = loadPlayer('theme-player', THEME_SRC);
    if (!player) return;
    player.dataset.wantsSound = '1';
    syncPlayerSound(player);
    themeAudible = false;
}

function tryStartThemeWithRetries() {
    cancelThemeAutoPlay();
    [0, 400, 1000, 1800].forEach((ms) => {
        setTimeout(() => {
            if (themeAudible || activeMusic !== 'theme') return;
            playThemeAudible();
        }, ms);
    });
}

function armLetterThemeOnFirstTap() {
    const once = () => {
        document.removeEventListener('pointerdown', once, true);
        if (!themeAudible && activeMusic === 'theme') playThemeAudible();
    };
    document.addEventListener('pointerdown', once, true);
}

function startTheme() {
    activeMusic = 'theme';
    themeAudible = false;
    themeHoldUntilLetter = false;
    const player = loadPlayer('theme-player', THEME_SRC);
    setThemeToggle(false);
    armLetterThemeOnFirstTap();
    if (themeUserPrimed && player) {
        player.dataset.wantsSound = '1';
        tryStartThemeWithRetries();
        return;
    }
    if (player) delete player.dataset.wantsSound;
    scheduleThemeAutoPlay();
}

function pauseTheme() {
    cancelThemeAutoPlay();
    themeMessage('mute');
    themeMessage('pause');
    themeAudible = false;
    const toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.hidden = true;
}

function stopTheme() {
    const player = document.getElementById('theme-player');
    if (player) player.dataset.stopped = '1';
    pauseTheme();
}

function startFinaleSong() {
    cancelThemeAutoPlay();
    activeMusic = 'finale';
    const player = loadPlayer('finale-player', FINALE_SRC);
    if (!player) return;
    player.dataset.wantsSound = '1';
    syncPlayerSound(player);
    [150, 400].forEach((ms) => {
        setTimeout(() => syncPlayerSound(player), ms);
    });
}

loadPlayer('theme-player', THEME_SRC);
loadPlayer('finale-player', FINALE_SRC);

document.getElementById('theme-toggle').addEventListener('click', () => {
    const player = musicPlayer();
    if (!player || player.dataset.stopped === '1') return;
    if (themeAudible) {
        cancelThemeAutoPlay();
        if (player.id === 'theme-player') delete player.dataset.wantsSound;
        themeMessage('mute');
        themeAudible = false;
        setThemeToggle(false);
        return;
    }
    if (activeMusic === 'theme') {
        playThemeAudible();
        return;
    }
    player.dataset.wantsSound = '1';
    themeMessage('play');
    themeMessage('unMute');
    themeAudible = true;
    setThemeToggle(true);
});

function goToStep1FromLetter() {
    const stepLetter = document.getElementById('step-letter');
    const step1 = document.getElementById('step1');
    document.body.classList.remove('letter-active');
    stepLetter.classList.remove('active');
    step1.classList.add('active');
}

const NO_ESCAPES = 3;
let noEscapes = 0;
let noLocked = false;

function moveButton(button, event) {
    if (noEscapes >= NO_ESCAPES) {
        if (event && event.type === 'click') declineConfession();
        return;
    }
    if (noLocked) return;

    noLocked = true;
    noEscapes += 1;
    button.style.position = 'fixed';
    button.style.zIndex = '5';

    if (noEscapes >= NO_ESCAPES) {
        button.style.left = '';
        button.style.top = '';
        button.style.position = '';
        button.style.zIndex = '';
        button.classList.add('btn-no--still');
    } else {
        const pad = 16;
        const maxX = Math.max(pad, window.innerWidth - button.offsetWidth - pad);
        const maxY = Math.max(pad, window.innerHeight - button.offsetHeight - pad);
        button.style.left = `${pad + Math.random() * (maxX - pad)}px`;
        button.style.top = `${pad + Math.random() * (maxY - pad)}px`;
    }

    setTimeout(() => {
        noLocked = false;
    }, 450);
}

function acceptConfession() {
    document.getElementById('step1').classList.remove('active');
    document.getElementById('step-promise').classList.add('active');
    document.body.classList.add('promise-warm');
    triggerConfetti();
    preloadCatVideo();
}

const CAT_PLAYER_SRC = 'https://www.tiktok.com/player/v1/7716050594024377618?embed_from=webapp_share&music_info=0&description=0&rel=0&loop=0&autoplay=1&muted=1';

function initCatPlayerListener() {
    const player = document.getElementById('cat-player');
    if (!player || player.dataset.listenerReady) return player;
    player.dataset.listenerReady = '1';

    window.addEventListener('message', (event) => {
        if (event.origin !== 'https://www.tiktok.com') return;
        if (event.source !== player.contentWindow) return;
        const data = event.data;
        if (!data || !data['x-tiktok-player']) return;

        if (data.type === 'onPlayerReady') {
            player.dataset.playerReady = '1';
            if (document.body.classList.contains('cat-video-active')) {
                playCatMuted(player);
                setTimeout(() => playCatMuted(player), 400);
            }
        }

        if (data.type === 'onStateChange' && data.value === 0) {
            showFinale();
            return;
        }

        if (data.type === 'onCurrentTime' && data.value) {
            const { currentTime, duration } = data.value;
            if (duration > 0 && currentTime >= duration - 0.3) showFinale();
        }
    });
    return player;
}

function preloadCatVideo() {
    const player = initCatPlayerListener();
    if (!player || player.dataset.ready) return;
    player.dataset.ready = '1';
    player.src = CAT_PLAYER_SRC;
}

function completePromise() {
    pauseTheme();
    document.getElementById('step-promise').classList.remove('active');
    document.body.classList.add('cat-video-active');
    document.getElementById('step-cat').classList.add('active');
    startFinaleSong();
    startCatVideo();
}

function playCatMuted(player) {
    postTo(player, 'mute');
    postTo(player, 'play');
}

function startCatVideo() {
    const player = initCatPlayerListener();
    if (!player) return;
    if (!player.dataset.ready) {
        preloadCatVideo();
    }
    playCatMuted(player);
    if (player.dataset.playerReady === '1') {
        setTimeout(() => playCatMuted(player), 400);
    }
}

let finaleShown = false;

function showFinale() {
    if (finaleShown) return;
    finaleShown = true;
    document.getElementById('step-cat').classList.remove('active');
    document.body.classList.remove('cat-video-active');
    document.body.classList.add('finale-active');
    document.getElementById('yes-message').style.display = 'block';
    document.querySelector('.whatsapp-btn').style.display = 'inline-block';
    triggerConfetti();
}

function declineConfession() {
    stopTheme();
    document.getElementById('step1').classList.remove('active');
    document.getElementById('decline-message').style.display = 'block';
}

function triggerConfetti() {
    confetti({
        particleCount: 36,
        spread: 55,
        origin: { y: 0.72 },
        colors: ['#e8c4b8', '#c4a484', '#f6ebe8', '#8f3d4e'],
        ticks: 220,
        gravity: 0.45,
        scalar: 0.75,
        drift: 0.2
    });
}