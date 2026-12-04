/* Visual-only motion. Never consumes the seeded gameplay RNG. */
(function (global) {
    class ComicTimeline {
        constructor() { this.timers = new Set(); this.cancelled = false; }
        after(delay, callback) {
            if (this.cancelled) return;
            const timer = setTimeout(() => {
                this.timers.delete(timer);
                if (!this.cancelled) callback();
            }, delay);
            this.timers.add(timer);
            return timer;
        }
        cancel() {
            this.cancelled = true;
            this.timers.forEach(clearTimeout);
            this.timers.clear();
        }
    }

    const text = (tag, className, value) => {
        const el = document.createElement(tag);
        el.className = className;
        el.textContent = value;
        return el;
    };
    const classifySkill = (skill) => {
        const types = (skill?.effects || (skill?.effect ? [skill.effect] : [])).map(e => e.type || '').join(' ');
        if (/^(buff|debuff)/.test(types)) return 'power';
        if (/silence|stun|poison|burn|freeze|sleep/.test(types)) return 'control';
        if (/damage|attack|kill|drain|lifesteal/.test(types)) return 'strike';
        if (/heal|revive/.test(types)) return 'heal';
        if (/shield|immune|immunity|defense|reduction/.test(types)) return 'guard';
        if (/summon|draw|clone/.test(types)) return 'summon';
        return 'power';
    };
    let queue = Promise.resolve();
    async function performCombat({ attacker, defender, skill, kind = 'attack', source, target }) {
        if (kind === 'skill' && global.SignatureMotion) {
            const signature = global.SignatureMotion.combat({ attacker, defender, skill });
            if (signature) return await signature;
        }
        const style = kind === 'attack' ? 'strike' : classifySkill(skill);
        const layer = document.createElement('div');
        layer.className = `ink-combat ink-combat--${style}${kind === 'skill' ? ' is-skill' : ''}`;
        layer.setAttribute('aria-hidden', 'true');
        const banner = document.createElement('div');
        banner.className = 'ink-combat-banner';
        banner.append(text('small', '', kind === 'attack' ? 'ACTION / 普通攻擊' : 'SPECIAL / 技能發動'));
        banner.append(text('strong', '', skill?.name || '正面突破'));
        banner.append(text('span', '', `${attacker?.name || '角色'} ${kind === 'attack' ? '出擊！' : '發動技能！'}`));
        layer.append(banner);
        const focal = style === 'strike' ? target : source;
        const rect = focal?.getBoundingClientRect();
        if (rect && rect.width && rect.height) {
            layer.style.setProperty('--impact-x', `${Math.min(innerWidth - 50, Math.max(50, rect.left + rect.width / 2))}px`);
            layer.style.setProperty('--impact-y', `${Math.min(innerHeight - 80, Math.max(80, rect.top + rect.height / 2))}px`);
        }
        const impact = document.createElement('div');
        impact.className = 'ink-combat-impact';
        const words = { strike: 'ズバッ!', heal: '恢復!', guard: '守護!', summon: '登場!', power: '覺醒!', control: '封鎖!' };
        impact.append(text('b', 'ink-combat-word', words[style]));
        for (let i = 0; i < 3; i++) {
            const slash = document.createElement('i');
            slash.style.setProperty('--i', i);
            impact.append(slash);
        }
        layer.append(impact);
        const animations = [];
        const duration = kind === 'attack' ? 1050 : 1550;
        try {
            document.body.append(layer);
            if (source?.animate) {
                const from = source.getBoundingClientRect();
                const to = target?.getBoundingClientRect();
                const dx = style === 'strike' && to ? Math.sign(to.left - from.left) * 24 : 0;
                animations.push(source.animate([
                    { transform: 'translate(0,0)' },
                    { transform: `translate(${-dx / 3}px,5px) rotate(-2deg)`, offset: .25 },
                    { transform: `translate(${dx}px,-8px) rotate(2deg)`, offset: .58 },
                    { transform: 'translate(0,0)' }
                ], { duration: 650, delay: kind === 'attack' ? 130 : 520, easing: 'cubic-bezier(.2,.8,.2,1)' }));
            }
            // This is the wind-up. Damage/heal feedback remains tied to the resolved effect.
            await new Promise(resolve => setTimeout(resolve, duration));
        } finally {
            animations.forEach(animation => animation.cancel());
            layer.remove();
        }
    }
    async function performSwap({ outgoing, incoming, opponent = false }) {
        if (!incoming) return;
        const isDeathReplacement = !outgoing || outgoing.hp <= 0;
        if (isDeathReplacement && global.SignatureMotion) {
            return await global.SignatureMotion.replacement({ outgoing, incoming, opponent });
        }
        if (!isDeathReplacement && global.SignatureMotion?.retreat) {
            return await global.SignatureMotion.retreat({ outgoing, incoming, opponent });
        }
        const layer = document.createElement('div');
        layer.className = isDeathReplacement ? 'ink-swap ink-swap--last-stand' : 'ink-swap';
        layer.setAttribute('aria-hidden', 'true');
        const caption = document.createElement('div');
        caption.className = 'ink-swap-caption';
        caption.append(text('small', '', opponent ? 'RIVAL / CHANGE' : 'PLAYER / CHANGE'));
        caption.append(text('strong', '', isDeathReplacement ? '繼承戰線！' : (opponent ? '對手撤退！' : '角色換手！')));
        layer.append(caption);
        const outgoingPanel = document.createElement('div');
        outgoingPanel.className = 'ink-swap-panel ink-swap-panel--out';
        outgoingPanel.append(text('small', '', '撤退 / EXIT'));
        const addArt = (panel, card) => {
            const markup = global.CharacterArt?.markup(card, 'battle-swap-art');
            if (!markup) return;
            const art = document.createElement('div');
            art.innerHTML = markup;
            panel.append(art);
        };
        addArt(outgoingPanel, outgoing);
        outgoingPanel.append(text('b', '', outgoing?.name || '前鋒陣亡'));
        layer.append(outgoingPanel);
        const incomingPanel = document.createElement('div');
        incomingPanel.className = 'ink-swap-panel ink-swap-panel--in';
        incomingPanel.append(text('small', '', '登場 / ENTRY'));
        addArt(incomingPanel, incoming);
        incomingPanel.append(text('b', '', incoming.name));
        layer.append(incomingPanel);
        layer.append(text('div', 'ink-swap-sfx', '換!'));
        document.body.append(layer);
        try { await new Promise(resolve => setTimeout(resolve, 1250)); }
        finally { layer.remove(); }
    }
    async function performEvolution({ from, to }) {
        if (global.SignatureMotion) return await global.SignatureMotion.evolution({ from, to });
        const layer = document.createElement('div');
        layer.className = 'ink-evolution';
        layer.setAttribute('aria-hidden', 'true');
        const symbol = /賈伯斯/.test(to) ? '◈' : /Peter/.test(to) ? '★' : /拳王/.test(to) ? '拳' : /戰機/.test(to) ? '➤' : Array.from(to || '✦')[0];
        const hue = Array.from(to || '').reduce((value, char) => value + char.codePointAt(0), 0) % 360;
        layer.style.setProperty('--evo-accent', `hsl(${hue} 78% 54%)`);
        const panel = document.createElement('div');
        panel.className = 'ink-evolution-panel';
        panel.append(text('small', '', 'LIMIT BREAK / 進化解放'));
        panel.append(text('div', 'ink-evolution-symbol', symbol));
        panel.append(text('span', '', from));
        panel.append(text('b', '', '➜'));
        panel.append(text('strong', '', to));
        layer.append(panel);
        document.body.append(layer);
        try { await new Promise(resolve => setTimeout(resolve, 1650)); }
        finally { layer.remove(); }
    }
    global.ComicMotion = {
        Timeline: ComicTimeline, classifySkill,
        combat(options) {
            const run = () => performCombat(options).catch(error => console.warn('[Comic motion]', error));
            queue = queue.then(run, run);
            return queue;
        },
        swap(options) {
            const run = () => performSwap(options).catch(error => console.warn('[Comic swap]', error));
            queue = queue.then(run, run);
            return queue;
        },
        evolution(options) {
            const run = () => performEvolution(options).catch(error => console.warn('[Comic evolution]', error));
            queue = queue.then(run, run);
            return queue;
        }
    };
})(window);
