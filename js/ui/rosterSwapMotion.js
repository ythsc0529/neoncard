/* Two illustrated storyboards. Presentation only: no card mutation or gameplay rolls. */
(function (root) {
    const motion = root.SignatureMotion;
    if (!motion) return;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const card = (data, side) => data[side + 'Card'] || { name: data[side] || (side === 'outgoing' ? '前鋒' : '替補') };
    const image = actor => root.CharacterArt?.markup(actor, 'roster-swap-art') || '<div class="rs-unlisted">角色未收錄</div>';
    const portrait = (actor, label) => `<small>${label}</small>${image(actor)}<strong>${escape(actor.name)}</strong>`;
    const result = (d, death) => `<div class="rs-result"><small>${d.opponent ? '對手' : '我方'}・${death ? '死亡替補' : '戰術換人'}</small><strong>${escape(card(d,'incoming').name)} 上場</strong><span>${escape(card(d,'outgoing').name)}${death ? ' 已陣亡' : ' 返回備戰區'}</span></div>`;
    motion.scenes.retreat = {
        duration: 4300, cues: [[260,1],[1050,2],[2100,3]],
        markup: d => `<div class="rs-stage rs-retreat"><div class="rs-heading"><small>${d.opponent ? 'RIVAL' : 'PLAYER'} / TACTICAL SWITCH</small><b>交棒，換你！</b></div><div class="rs-lanes"><i></i><i></i><i></i></div><div class="rs-bench">備戰區</div><div class="rs-frontline">戰鬥區</div><div class="rs-retreat-out">${portrait(card(d,'outgoing'),'OUT / 撤退')}</div><div class="rs-retreat-in">${portrait(card(d,'incoming'),'IN / 接手')}</div><div class="rs-switch-mark">交接！</div>${result(d,false)}</div>`
    };
    motion.scenes.replacement = {
        duration: 4700, cues: [[360,1],[1220,2],[2450,3]],
        markup: d => {
            const fallen = card(d,'outgoing');
            return `<div class="rs-stage rs-death"><div class="rs-heading"><small>${d.opponent ? 'RIVAL' : 'PLAYER'} / NEXT FIGHTER</small><b>戰線，由我接下！</b></div><div class="rs-memorial">${escape(fallen.name)}<span>陣亡</span></div><div class="rs-fallen">${[0,1,2].map(i=>`<div class="rs-shard rs-shard-${i}">${image(fallen)}</div>`).join('')}<svg class="rs-crack" viewBox="0 0 360 320" aria-hidden="true"><path d="M140 0l42 86-45 39 68 62-39 37 55 96M182 86l74 9 28-43M137 125l-62 29-35-12M205 187l70 48 56-4"/></svg></div><div class="rs-ashes">${Array.from({length:9},(_,i)=>`<i style="--n:${i}"></i>`).join('')}</div><div class="rs-rift"></div><div class="rs-successor">${portrait(card(d,'incoming'),'NEXT / 新的前鋒')}</div><div class="rs-impact">接戰！</div>${result(d,true)}</div>`;
        }
    };
    motion.retreat = ({outgoing,incoming,opponent=false}) => motion.preview('retreat', {outgoingCard:outgoing,incomingCard:incoming,opponent});
})(window);
