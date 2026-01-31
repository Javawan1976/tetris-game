// 音效管理器
class SoundManager {
    constructor() {
        this.soundEnabled = true;
        this.audioContext = null;
        this.masterGain = null;
        this.initAudioContext();
        this.loadSettings();
    }

    initAudioContext() {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioContext = new AudioContext();
        this.masterGain = this.audioContext.createGain();
        this.masterGain.connect(this.audioContext.destination);
        this.masterGain.gain.value = 0.3; // 30% 音量
    }

    loadSettings() {
        const saved = localStorage.getItem('soundEnabled');
        if (saved !== null) {
            this.soundEnabled = JSON.parse(saved);
        }
    }

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        localStorage.setItem('soundEnabled', JSON.stringify(this.soundEnabled));
        return this.soundEnabled;
    }

    // 播放方块旋转音效
    playRotateSound() {
        if (!this.soundEnabled) return;
        this.playBeep(400, 0.05, 0.1);
    }

    // 播放方块下落音效
    playDropSound() {
        if (!this.soundEnabled) return;
        this.playBeep(300, 0.08, 0.05);
    }

    // 播放行消除音效
    playClearSound() {
        if (!this.soundEnabled) return;
        this.playTone([523.25, 659.25, 783.99], 0.1, 0.2); // C5, E5, G5
    }

    // 播放游戏结束音效
    playGameOverSound() {
        if (!this.soundEnabled) return;
        this.playTone([261.63, 220, 196], 0.2, 0.3); // C4, A3, G3
    }

    // 播放得分音效
    playScoreSound() {
        if (!this.soundEnabled) return;
        this.playBeep(500, 0.06, 0.08);
    }

    // 播放碰撞音效
    playCollisionSound() {
        if (!this.soundEnabled) return;
        this.playBeep(200, 0.05, 0.06);
    }

    // 播放按钮音效
    playButtonSound() {
        if (!this.soundEnabled) return;
        this.playBeep(600, 0.05, 0.08);
    }

    // 基础蜂鸣音效
    playBeep(frequency = 1000, duration = 0.1, attackTime = 0.01) {
        try {
            const now = this.audioContext.currentTime;
            const oscillator = this.audioContext.createOscillator();
            const envelope = this.audioContext.createGain();

            oscillator.connect(envelope);
            envelope.connect(this.masterGain);

            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';

            // ADSR 包络
            envelope.gain.setValueAtTime(0, now);
            envelope.gain.linearRampToValueAtTime(1, now + attackTime);
            envelope.gain.exponentialRampToValueAtTime(0.01, now + duration);

            oscillator.start(now);
            oscillator.stop(now + duration);
        } catch (e) {
            console.log('音效播放失败:', e);
        }
    }

    // 播放音调组合
    playTone(frequencies, duration = 0.1, delay = 0) {
        try {
            frequencies.forEach((freq, index) => {
                setTimeout(() => {
                    this.playBeep(freq, duration, duration * 0.1);
                }, delay * 1000 * index);
            });
        } catch (e) {
            console.log('音调播放失败:', e);
        }
    }

    // 播放升级音效
    playLevelUpSound() {
        if (!this.soundEnabled) return;
        this.playTone([523.25, 659.25, 783.99, 1046.5], 0.15, 0.15);
    }
}

// 全局音效管理器实例
const soundManager = new SoundManager();
