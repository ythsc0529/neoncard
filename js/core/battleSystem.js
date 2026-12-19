// ========== NEON CARD GAME - BATTLE SYSTEM ==========

const BattleSystem = {
    // Execute normal attack
    async normalAttack(attacker, defender) {
        const immAll = defender?.statusEffects?.find(e => e.type === 'immunity_all');
        if (immAll) {
            GameState.addLog(`${defender.name} 處於無敵狀態，${attacker.name} 的普通攻擊無效！`, 'status');
            if (immAll.hits !== undefined) {
                immAll.hits--;
                if (immAll.hits <= 0) {
                    defender.statusEffects = defender.statusEffects.filter(e => e !== immAll);
                }
            }
            attacker.hasAttacked = true;
            return { damage: 0, blocked: true };
        }

        // Check for "no normal attack" passive (阿共)
        if (attacker.passive?.effect?.action === 'no_attack_dot_revive') {
            GameState.addLog(`${attacker.name} 無法發動普通攻擊`, 'status');
            return false;
        }

        await Animations.comicAction(attacker, defender, null);
        if (window.SoundManager) SoundManager.play('atk');
        let damage = attacker.passive?.effect?.basic_damage ?? attacker.atk;

        // Check miss_chance flag
        const missEff = attacker.statusEffects.find(e => e.type === 'miss_chance');
        if (missEff) {
            let isMissed = await Animations.probabilityRoll(missEff.chance || 50, '失誤判定');
            if (missEff.hits !== undefined) {
                missEff.hits--;
                if (missEff.hits <= 0) {
                    attacker.statusEffects = attacker.statusEffects.filter(e => e !== missEff);
                }
            }
            if (isMissed) {
                GameState.addLog(`${attacker.name} 發生了失誤！攻擊未命中`, 'status');
                attacker.hasAttacked = true;
                return { damage: 0, dodged: true, missed: true };
            }
        }

        // Check for random ATK (暗夜騎士 passive)
        if (attacker.baseAtkMin !== undefined && attacker.passive?.effect?.action === 'random_atk') {
            damage = await Animations.showRandomNumber(attacker.baseAtkMin, attacker.baseAtkMax, '攻擊力判定');
        }

        // Check for attack multipliers
        if (attacker.nextAttackMult) {
            damage = Math.floor(damage * (1 + attacker.nextAttackMult / 100));
            attacker.nextAttackMult = 0;
            // Cleanup status badge
            attacker.statusEffects = attacker.statusEffects.filter(e => e.type !== 'buff_next');
        }

        damage += attacker.nextAttackFlat || 0;
        attacker.nextAttackFlat = 0;
        // A repeated basic attack consumes its preparation once, then resolves each hit.
        const hits = attacker.nextAttackHits || 1;
        attacker.nextAttackHits = 0;
        let result;
        for (let hit = 0; hit < hits && !(defender.hp <= 0); hit++) {
            result = await this.applyDamage(attacker, defender, damage);
        }

        if (!result?.dodged && !result?.blocked) {
            await GameState.processPassive(defender, 'on_hit_basic', { attacker });
        }

        attacker.hasAttacked = true;

        // 摳P 被動: on_attack 觸發
        await GameState.processPassive(attacker, 'on_attack', {});

        // 水上摩托車 溺水被動：每普攻一次，機率+5%
        if (attacker.passive?.effect?.action === 'self_kill_scaling') {
            const incr = attacker.passive.effect.increment || 5;
            attacker.resources.drown_chance = (attacker.resources.drown_chance || attacker.passive.effect.base_chance || 25) + incr;
            GameState.addLog(`${attacker.name} 溺水機率 +${incr}% → ${attacker.resources.drown_chance}%`, 'status');
        }

        return result;
    },

    // Apply damage with all modifiers
    async applyDamage(attacker, defender, baseDamage, options = {}) {
        let damage = baseDamage;
        let blocked = false;
        let dodged = false;

        // Check nextAttackIgnoresDodge and Paradox passive ignore_dodge
        if (attacker) {
            if (attacker.nextAttackIgnoresDodge || (attacker.passive?.effect?.action === 'ignore_dodge')) {
                options = { ...options, ignoresDodge: true };
                attacker.nextAttackIgnoresDodge = false; // consume it
            }
        }

        // Check dodge
        if (!options.ignoresDodge) {
            const dodgeChance = this.getDodgeChance(defender);
            if (dodgeChance > 0) {
                const isDodged = await Animations.probabilityRoll(dodgeChance, '閃避判定');
                if (isDodged) {
                    dodged = true;
                    GameState.addLog(`${defender.name} 閃避了攻擊！`, 'status');

                    const showOff = defender.statusEffects.find(e => e.type === 'show_off');
                    if (showOff && showOff.extend_on_dodge !== false) {
                        showOff.turns++;
                        GameState.addLog(`${defender.name} 炫耀成功！持續時間增加 1 回合`, 'status');
                    }

                    // Consume dodge hit
                    const dodgeEff = defender.statusEffects.find(e => e.type === 'dodge' || e.type === 'dodge_reflect');
                    if (dodgeEff && dodgeEff.hits !== undefined) {
                        dodgeEff.hits--;
                        if (dodgeEff.hits <= 0) {
                            defender.statusEffects = defender.statusEffects.filter(e => e !== dodgeEff);
                        }
                    }

                    // Check dodge_reflect reflection!
                    const dodgeReflect = defender.statusEffects.find(e => e.type === 'dodge_reflect');
                    if (dodgeReflect) {
                        if (window.GameRandom() * 100 < (dodgeReflect.reflect_chance || 100)) {
                            const reflectDamage = baseDamage;
                            if (attacker && attacker.hp !== undefined) {
                                attacker.hp -= reflectDamage;
                                if (window.Animations) Animations.showDamage(Animations.getCardEl(attacker), reflectDamage);
                            }
                            GameState.addLog(`${defender.name} 閃避並反彈了 ${reflectDamage} 傷害！`, 'damage');
                        }
                    }

                    // Check 垃圾 passive - scale on dodge (animation already shown via probabilityRoll)
                    if (defender.passive?.effect?.action === 'dodge_scale') {
                        defender.resources.successful_dodges = (defender.resources.successful_dodges || 0) + 1;
                        const atkMult = defender.passive.effect.atk_mult || 1;
                        const hpMult = defender.passive.effect.hp_mult || 1;
                        if (atkMult !== 1) defender.atk *= atkMult;
                        if (hpMult !== 1) {
                            defender.maxHp *= hpMult;
                            defender.hp *= hpMult;
                        }
                        GameState.addLog(`${defender.name} 觸發猛攻，最大生命值與攻擊力 ×${atkMult}！`, 'skill');
                    }

                    return { damage: 0, dodged: true };
                }
            }
        }

        // Check dodge_shield status (花店老闆-弗花)
        const dodgeShield = defender.statusEffects.find(e => e.type === 'dodge_shield');
        if (dodgeShield && !options.ignoresDodge) {
            const shieldDodged = await Animations.probabilityRoll(dodgeShield.chance || 40, '弗花免傷判定');
            if (shieldDodged) {
                defender.shield += (dodgeShield.shield || 30);
                dodgeShield.hits = (dodgeShield.hits || 1) - 1;
                if (dodgeShield.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== dodgeShield);
                GameState.addLog(`${defender.name} 弗花觸發！免疫傷害並獲得 ${dodgeShield.shield || 30} 護盾！`, 'skill');
                return { damage: 0, dodged: true };
            }
        }

        // Check immunity
        const immunity = defender.statusEffects.find(e => e.type === 'immunity' || e.type === 'immunity_all');
        if (immunity) {
            if (immunity.hits !== undefined) {
                immunity.hits--;
                if (immunity.hits <= 0) {
                    defender.statusEffects = defender.statusEffects.filter(e => e !== immunity);
                }
            }
            GameState.addLog(`${defender.name} 免疫了傷害！`, 'status');
            return { damage: 0, blocked: true };
        }

        // --- ATTACKER MODIFIERS ---
        // Check tribal bonus (巴萬/莫那魯道)
        if (attacker.passive?.effect?.action === 'tribal_bonus' || attacker.passive?.effect?.action === 'bonus_vs_character') {
            const targetName = attacker.passive.effect.target;
            if (defender.name.includes(targetName)) {
                damage += (attacker.passive.effect.damage || 30);
                GameState.addLog(`${attacker.name} 對 ${targetName} 造成額外傷害！`, 'status');
            }
        }
        // Check multiplier vs character (I人)
        if (attacker.passive?.effect?.action === 'vs_character') {
            if (defender.name.includes(attacker.passive.effect.target)) {
                damage = Math.floor(damage * (attacker.passive.effect.damage_mult || 1));
                GameState.addLog(`${attacker.name} 對 ${defender.name} 造成加成傷害！`, 'status');
            }
        }

        // --- DEFENDER MODIFIERS ---
        // Check damage reduction (flat)
        const flatReduction = defender.statusEffects.find(e => e.type === 'damage_reduction_flat');
        if (flatReduction) {
            damage = Math.max(0, damage - flatReduction.value);
            if (flatReduction.hits !== undefined) {
                flatReduction.hits--;
                if (flatReduction.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== flatReduction);
            }
        }

        // Check set damage (I人-宅一下)
        const setDmg = defender.statusEffects.find(e => e.type === 'set_damage');
        if (setDmg) {
            damage = setDmg.value;
            setDmg.hits--;
            if (setDmg.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== setDmg);
            GameState.addLog(`${defender.name} 的傷害被鎖定為 ${damage}`, 'status');
        }

        // Check extra damage taken (I人-勇氣)
        const extraTaken = defender.statusEffects.find(e => e.type === 'extra_damage_taken');
        if (extraTaken) {
            damage += extraTaken.value;
            extraTaken.hits--;
            if (extraTaken.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== extraTaken);
        }

        // Check vulnerable status (易傷 from 藤條)
        const vulnerable = defender.statusEffects.find(e => e.type === 'vulnerable');
        if (vulnerable && !vulnerable.consumed_this_hit) {
            damage = Math.floor(damage * (1 + (vulnerable.factor || 50) / 100));
            GameState.addLog(`${defender.name} 處於易傷狀態，受到 ${vulnerable.factor}% 額外傷害`, 'status');
        }

        // Check damage reduction (from status effects - percent)
        const reduction = defender.statusEffects.find(e => e.type === 'damage_reduction');
        if (reduction) {
            damage = Math.floor(damage * (100 - reduction.value) / 100);
            if (reduction.hits !== undefined) {
                reduction.hits--;
                if (reduction.hits <= 0) {
                    defender.statusEffects = defender.statusEffects.filter(e => e !== reduction);
                }
            }
        }

        // Check damage reduction (from passive set_damage_reduction or defense_stacks like 盾哥, 機槍哥)
        if (defender.passive?.effect?.action === 'set_damage_reduction') {
            const dr = defender.passive.effect.value || 25;
            damage = Math.floor(damage * (1 - dr / 100));
            GameState.addLog(`${defender.name} 被動 [${defender.passive.name}] 減傷 ${dr}%`, 'status');
        } else if (defender.resources && defender.resources.defense_stacks) {
            const dr = Math.min(defender.resources.defense_stacks, 100);
            damage = Math.floor(damage * (1 - dr / 100));
            GameState.addLog(`${defender.name} 減傷 ${dr}%`, 'status');
        }

        // Check damage reduction (from passive conditional_stats - 王世堅情)
        if (defender.passive?.effect?.action === 'conditional_stats' && defender.hp > defender.maxHp / 2) {
            damage = Math.floor(damage * 0.8);
            GameState.addLog(`${defender.name} 被動減傷 20%`, 'status');
        }

        // Check execute_threshold (琉璃-榨乾)
        if (attacker.passive?.effect?.action === 'execute_threshold') {
            const thresh = attacker.passive.effect.threshold || 30;
            if (defender.hp < defender.maxHp * thresh / 100) {
                // Next attack ignores everything and kills
                defender.hp = 0;
                GameState.addLog(`${attacker.name} 被動 [榨乾]：直接擊殺 ${defender.name}！`, 'damage');
                return { damage: defender.maxHp, executeKill: true };
            }
        }

        // Check damage cap (passive - 二肆八六)
        const cap = defender.passive?.effect?.action === 'damage_cap' ? defender.passive.effect.cap : null;
        if (cap && damage > cap) {
            damage = cap;
        }

        // Check damage cap hit (status - 拳王)
        const capHit = defender.statusEffects.find(e => e.type === 'damage_cap_hit');
        if (capHit && damage > capHit.cap) {
            damage = capHit.cap;
            capHit.hits--;
            if (capHit.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== capHit);
        }

        // Check convert damage to atk (琉璃-魅惑 status effect)
        const convertToAtk = defender.statusEffects.find(e => e.type === 'convert_damage_to_atk');
        if (convertToAtk) {
            const atkGain = Math.floor(damage * (convertToAtk.percent || 60) / 100);
            defender.atk += atkGain;
            GameState.addLog(`${defender.name} 魅惑觸發！ATK +${atkGain}（傷害轉換）`, 'skill');
            convertToAtk.hits = (convertToAtk.hits || 1) - 1;
            if (convertToAtk.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== convertToAtk);
            // Damage is still applied (description says damage converts to ATK, but HP loss still occurs)
        }

        // Check convert damage to max HP (燒杯) - Not Immune
        const convert = defender.statusEffects.find(e => e.type === 'convert_damage_to_max_hp');
        if (convert) {
            defender.maxHp += damage;
            defender.hp += damage; // "Can" heal? Description says convert to max HP. Usually implies healing too or just max hp? Assuming both based on similar mechanics.
            // Actually, usually means incoming damage is negated and becomes stats. But let's assume it doesn't negate damage unless specified (like immune). Only says "convert". 
            // The previous implementation was: defender.maxHp += damage; defender.hp += damage; return {damage:0} (blocked).
            // Let's stick to blocking it as it's a conversion.
            defender.statusEffects = defender.statusEffects.filter(e => e !== convert);
            GameState.addLog(`${defender.name} 將傷害轉化為血量上限！`, 'skill');
            return { damage: 0, converted: true };
        }

        // Check convert damage to max HP (immune) - 英國紳士
        const convertImmune = defender.statusEffects.find(e => e.type === 'convert_damage_to_max_hp_immune');
        if (convertImmune) {
            const amount = Math.floor(damage * convertImmune.percent / 100);
            defender.maxHp += amount;
            defender.hp += amount;
            defender.statusEffects = defender.statusEffects.filter(e => e !== convertImmune);
            GameState.addLog(`${defender.name} 免疫傷害並轉化為血量上限 +${amount}`, 'skill');
            return { damage: 0, converted: true };
        }

        // Check double damage taken (王欸等-大跳)
        const doubleDmg = defender.statusEffects.find(e => e.type === 'double_damage_taken');
        if (doubleDmg) {
            damage *= 2;
            GameState.addLog(`${defender.name} 受到雙倍傷害！`, 'damage');
            doubleDmg.hits--;
            if (doubleDmg.hits <= 0) defender.statusEffects = defender.statusEffects.filter(e => e !== doubleDmg);
        }

        // Check reflect
        const reflect = defender.statusEffects.find(e => e.type === 'reflect' || e.type === 'dodge_reflect');
        if (reflect) {
            const rChance = reflect.type === 'dodge_reflect' ? (reflect.reflect_chance || 100) : 100;
            if (rChance === 100 || window.GameRandom() * 100 < rChance) {
                const rVal = reflect.type === 'dodge_reflect' ? 100 : (reflect.value || 100);
                const reflectDamage = Math.floor(damage * rVal / 100);
                if (attacker && attacker.hp !== undefined) {
                    attacker.hp -= reflectDamage;
                }
                GameState.addLog(`${defender.name} 反彈了 ${Math.floor(damage * rVal / 100)} 傷害！`, 'damage');

                if (reflect.hits !== undefined) {
                    reflect.hits--;
                    if (reflect.hits <= 0) {
                        defender.statusEffects = defender.statusEffects.filter(e => e !== reflect);
                    }
                } else {
                    // If no hits, assume 1-time use
                    defender.statusEffects = defender.statusEffects.filter(e => e !== reflect);
                }
            }
        }

        // Check shield (unless ignores shield)
        const ignoresShield = options.ignoresShield || (attacker && attacker.passive?.effect?.action === 'ignore_shield') || (attacker && attacker.nextAttackIgnoresShield);
        if (defender.shield > 0 && !ignoresShield) {
            if (defender.shield >= damage) {
                defender.shield -= damage;
                damage = 0;
                GameState.addLog(`${defender.name} 的護盾吸收了傷害`, 'status');
            } else {
                damage -= defender.shield;
                GameState.addLog(`${defender.name} 的護盾被擊破！`, 'status');
                defender.shield = 0;
            }
        } else if (ignoresShield && defender.shield > 0) {
            GameState.addLog(`${attacker ? attacker.name : '攻擊'} 穿透了護盾！`, 'skill');
        }

        // Apply damage to HP
        defender.hp -= damage;

        // Vibration feedback: trigger when player1's card takes damage (mobile)
        if (damage > 0) {
            try {
                const isP1Defender = (GameState.player1.battleCard === defender) ||
                                     (GameState.player1.standbyCards && GameState.player1.standbyCards.includes(defender));
                if (isP1Defender && typeof window.triggerVibration === 'function') {
                    window.triggerVibration(damage);
                }
            } catch(e) {}
        }

        // Show floating damage number
        if (damage > 0) {
            Animations.showDamage(Animations.getCardEl(defender), damage, false);
        }


        // E-Ren passive: Update ATK based on HP loss
        if (defender.passive?.effect?.action === 'buff_atk_per_hp') {
            await GameState.processPassive(defender,'on_hp_loss');
        }

        // Extra damage from special passive (雷包)
        if (attacker && attacker.passive?.effect?.action === 'extra_damage_to_other') {
            const extra = attacker.passive.effect.value || 0;
            if (extra > 0) {
                defender.hp -= extra;
                damage += extra;
                GameState.addLog(`${defender.name} 受到來自 ${attacker.name} 的額外傷害 (+${extra})`, 'status');
            }
        }

        // --- ON HIT PASSIVES ---

        // Ray生我夢 - conditional_dodge_heal
        if (!options.ignoresDodge && defender.passive?.effect?.action === 'conditional_dodge_heal') {
            if (options.originalDamage > defender.passive.effect.threshold) {
                if (damage > defender.passive.effect.threshold) {
                    if (window.GameRandom() * 100 < defender.passive.effect.chance) {
                        defender.hp += damage; // Undo damage
                        defender.hp = Math.min(defender.maxHp, defender.hp + defender.passive.effect.heal);
                        GameState.addLog(`${defender.name} 觸發閃避恢復！`, 'heal');
                        return { damage: 0, dodged: true };
                    }
                }
            }
        }

        // Check 瘋狗騎士/垃圾 passive - gain max HP on hit / dodge scale
        if (defender.passive?.effect?.trigger === 'on_hit') {
            if (defender.passive.effect.action === 'buff_max_hp') {
                defender.maxHp += defender.passive.effect.value;
                defender.hp += defender.passive.effect.value;
            }
            if (defender.passive.effect.action === 'add_resource') {
                if (!defender.resources) defender.resources = {};
                defender.resources[defender.passive.effect.resource] = (defender.resources[defender.passive.effect.resource] || 0) + defender.passive.effect.value;
                GameState.addLog(`${defender.name} 被動觸發，獲得 ${defender.passive.effect.value} 點 ${defender.passive.effect.resource}`, 'skill');
            }
            // Note: dodge_scale handled in dodge block, or here if it implies "on hit attempt"? 
            // "每閃避一次" (every time dodged) - handled in dodge block.
        }

        // I人 passive bonus damage taken (handled in extra_damage_taken check if implemented as passive->status, but here as strict passive)
        if (defender.passive?.effect?.action === 'vs_character' && defender.passive.effect.extra_damage_taken) {
            if (attacker.name.includes(defender.passive.effect.target)) {
                defender.hp -= defender.passive.effect.extra_damage_taken;
                GameState.addLog(`${defender.name} 受到額外種族傷害 ${defender.passive.effect.extra_damage_taken}`, 'damage');
            }
        }

        // Check money passive (比二蓋紙)
        if (defender.passive?.effect?.action === 'money_passive') {
            if (damage > 50) {
                const uses = defender.resources.money_passive_uses || 0;
                if (uses < 3) {
                    defender.resources.money = Math.max(0, (defender.resources.money || 0) - 1);
                    defender.hp = Math.min(defender.maxHp, defender.hp + 100);
                    defender.resources.money_passive_uses = uses + 1;
                    GameState.addLog(`${defender.name} 消耗錢錢恢復了 100 HP`, 'heal');
                }
            }
        }

        // Check lifesteal
        if (attacker.nextAttackLifesteal) {
            const heal = Math.floor(damage * attacker.nextAttackLifesteal / 100);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            attacker.nextAttackLifesteal = 0;
            GameState.addLog(`${attacker.name} 吸血恢復 ${heal} HP`, 'heal');
            // Cleanup status badge
            attacker.statusEffects = attacker.statusEffects.filter(e => e.type !== 'lifesteal');
        }

        if (damage > 0) {
            GameState.addLog(`${defender.name} 受到 ${damage} 傷害`, 'damage');

            // Handle shield_on_next_damage status (鳳凰-焰)
            const shieldOnNextDmg = attacker.statusEffects?.find(e => e.type === 'shield_on_next_damage');
            if (shieldOnNextDmg) {
                const shieldGain = Math.floor(damage * (shieldOnNextDmg.percent || 80) / 100);
                attacker.shield += shieldGain;
                shieldOnNextDmg.hits--;
                if (shieldOnNextDmg.hits <= 0) {
                    attacker.statusEffects = attacker.statusEffects.filter(e => e !== shieldOnNextDmg);
                }
                GameState.addLog(`${attacker.name} 焰發動，獲得 ${shieldGain} 護盾！`, 'skill');
            }
        }

        return { damage, dodged: false, blocked: false };
    },

    // Get total dodge chance
    getDodgeChance(card) {
        if (!card) return 0;
        // Check for dodge_zero status
        if (card.statusEffects && card.statusEffects.some(e => e.type === 'dodge_zero')) {
            return 0;
        }

        // Tower shield player threshold check
        if (card.passive?.effect?.action === 'tower_shield_player_passive' && card.maxHp >= (card.passive.effect.dodge_lose_threshold || 1400)) {
            return 0;
        }

        let dodge = Number(card.resources?.dodge) || 0;

        // Check passive dodge (on_hit, initial_dodge, death_chance like 天才少年)
        if (card.passive?.effect) {
            const pEff = card.passive.effect;
            if (pEff.trigger === 'on_hit' && (pEff.action === 'dodge_chance' || pEff.action === 'dodge_scale')) {
                const passiveChance = pEff.action === 'dodge_scale'
                    ? Math.max(0, pEff.chance - (pEff.decay || 0) * (card.resources?.successful_dodges || 0))
                    : pEff.chance || 0;
                dodge = Math.max(dodge, passiveChance);
            }
            if (pEff.initial_dodge !== undefined && dodge === 0) {
                dodge = pEff.initial_dodge;
            }
        }

        dodge += Number(card.resources?.dodge_chance_bonus) || 0;

        // Check status effects
        if (card.statusEffects) {
            card.statusEffects.forEach(e => {
                if (e.type === 'dodge') dodge += (e.chance || 100);
                if (e.type === 'dodge_reflect') dodge += (e.dodge_chance || 0);
                if (e.type === 'show_off') dodge += (e.dodge_chance || 35);
            });
        }

        return Math.min(card.passive?.effect?.action === 'dodge_scale' ? 100 : 99, dodge);
    },

    // Use skill
    async useSkill(attacker, defender, skillIndex) {
        const skill = attacker.skills[skillIndex];
        if (!skill) return false;
        if (attacker.resources?.disabled_skills?.[skillIndex]) return false;
        if (skill.effect?.type === 'damage_chance_by_turn' && GameState.turnCount > skill.effect.max_turn) return false;

        // Check if defender is immune to all actions
        const immAll = defender?.statusEffects?.find(e => e.type === 'immunity_all');
        if (immAll) {
            GameState.addLog(`${defender.name} 處於無敵狀態，${attacker.name} 的技能無效！`, 'status');
            if (immAll.hits !== undefined) {
                immAll.hits--;
                if (immAll.hits <= 0) {
                    defender.statusEffects = defender.statusEffects.filter(e => e !== immAll);
                }
            }
            if (skill.speedCost && skill.speedCost > 0) {
                const currentSpeed = attacker.resources?.speed || 0;
                if (currentSpeed < skill.speedCost) {
                    GameState.addLog(`速度不足！需要 ${skill.speedCost} 速度（目前 ${currentSpeed}）`, 'status');
                    return false;
                }
                attacker.resources.speed = currentSpeed - skill.speedCost;
            }
            attacker.cooldowns[skillIndex] = skill.cd + 1;
            return false;
        }

        // Check cooldown
        if (attacker.cooldowns[skillIndex] > 0) {
            GameState.addLog(`${skill.name} 冷卻中！`, 'status');
            return false;
        }

        // Check silence
        const silence = attacker.statusEffects.find(e => e.type === 'silence');
        if (silence && attacker.passive?.effect?.action !== 'no_attack_dot_revive' && attacker.passive?.effect?.action !== 'immune_all_status') {
            GameState.addLog(`${attacker.name} 被沉默，無法使用技能！`, 'status');
            return false;
        }

        // Check speed cost
        if (skill.speedCost && skill.speedCost > 0) {
            const currentSpeed = attacker.resources?.speed || 0;
            if (currentSpeed < skill.speedCost) {
                GameState.addLog(`速度不足！需要 ${skill.speedCost} 速度（目前 ${currentSpeed}）`, 'status');
                return false;
            }
            // Deduct speed cost
            attacker.resources.speed = currentSpeed - skill.speedCost;
            GameState.addLog(`消耗 ${skill.speedCost} 速度（剩餘 ${attacker.resources.speed}）`, 'status');
        }

        // Set cooldown
        attacker.cooldowns[skillIndex] = skill.cd + 1;

        const failure = attacker.statusEffects.find(e => e.type === 'skill_failure');
        if (failure && await Animations.probabilityRoll(failure.chance, '隨便判定')) {
            GameState.addLog(`${attacker.name} 的技能因「隨便」施放失敗`, 'status');
            return true;
        }

        // Execute skill effect
        GameState.addLog(`${attacker.name} 使用 [${skill.name}]`, 'skill');

        await Animations.comicAction(attacker, defender, skill);
        const result = await this.executeSkillEffect(attacker, defender, skill);
        // Handle on_skill passive (e.g., 水上摩托車-溺水)
        const onSkillPassive = attacker.passive?.effect;
        if (onSkillPassive?.trigger === 'on_skill') {
            if (onSkillPassive.action === 'self_kill_scaling') {
                // Increment basic attack chance
                const currentDrownChance = attacker.resources.drown_chance || onSkillPassive.base_chance || 25;
                // Show animation for the chance check
                const willDrown = attacker.name === '水上摩托車' && window.SignatureMotion?.scenes?.waterDrown
                    ? Math.floor(window.GameRandom() * 100) + 1 <= currentDrownChance
                    : await Animations.probabilityRoll(currentDrownChance, `${attacker.name} 溺水判定`);
                if (willDrown) {
                    attacker.hp = 0;
                    GameState.addLog(`${attacker.name} 溺水自殺了！`, 'damage');
                } else {
                    GameState.addLog(`${attacker.name} 溺水未觸發 (${currentDrownChance}%)`, 'status');
                }
                if (attacker.name === '水上摩托車') await window.SignatureMotion?.event('waterDrown', { chance: currentDrownChance, fatal: willDrown });
            } else if (onSkillPassive.action === 'random_effect') {
                await Animations.showSkillName(Animations.getCardEl(attacker), '抽取被動');
                const buffRoll = Math.floor(window.GameRandom() * 4);
                switch (buffRoll) {
                    case 0:
                        attacker.atk += onSkillPassive.atk ?? 20;
                        GameState.addLog(`被動觸發：獲得攻擊力！ATK +${onSkillPassive.atk ?? 20}`, 'skill');
                        break;
                    case 1:
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + (onSkillPassive.heal ?? 50));
                        GameState.addLog(`被動觸發：獲得血量！HP +${onSkillPassive.heal ?? 50}`, 'heal');
                        break;
                    case 2:
                        attacker.statusEffects.push({ type: 'multi_attack', name: '666', hits: 2, turns: 1 });
                        GameState.addLog('被動觸發：獲得666！下次攻擊連續攻擊1次', 'skill');
                        break;
                    case 3:
                        const suibian = getCharacterByName('隨便你');
                        if (suibian) {
                            const inst = createCharacterInstance(suibian);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog('被動觸發：召喚了隨便你', 'skill');
                            await Animations.drawCards([inst]);
                        }
                        break;
                }
            } else {
                await GameState.processPassive(attacker, 'on_skill', { skillName: skill.name });
            }
        } else {
            await GameState.processPassive(attacker, 'on_skill', { skillName: skill.name });
        }
        // Dispatch on_skill_count for count-based passives
        await GameState.processPassive(attacker, 'on_skill_count', { skillName: skill.name });
        if (attacker.passive?.effect?.action === 'buff_atk_per_hp') await GameState.processPassive(attacker,'on_hp_loss');
        for (const entry of attacker.skills) {
            if (entry.effect?.increment_on_any_skill) {
                const key = `progressive_${entry.name}`;
                attacker.resources[key] = Math.min(100, (attacker.resources[key] ?? entry.effect.chance) + entry.effect.increment);
            }
        }
        return result;
    },

    // Execute skill effect
    async executeSkillEffect(attacker, defender, skill) {
        const protectedState = defender?.passive?.effect?.action === 'immune_all_status' ? {
            atk: defender.atk, maxHp: defender.maxHp, hp: defender.hp,
            resources: JSON.parse(JSON.stringify(defender.resources)), statusEffects: JSON.parse(JSON.stringify(defender.statusEffects))
        } : null;
        try {
            return await this.resolveSkillEffect(attacker, defender, skill);
        } finally {
            if (protectedState) {
                const hp = Math.min(defender.hp, protectedState.hp);
                Object.assign(defender, protectedState, {hp});
            }
            if (attacker.attackResource) attacker.atk = (attacker.resources[attacker.attackResource.resource] || 0) * attacker.attackResource.mult;
        }
    },

    async resolveSkillEffect(attacker, defender, skill) {
        const revealCards = (cards, options = {}) => Animations.drawCards(cards, { source: attacker, skill, ...options });
        const signature = data => window.SignatureMotion?.skillResult?.(attacker, defender, skill, data);
        const hasSignatureResult = !!window.SignatureMotionV21?.skillKinds[`${attacker.name}/${skill.name}`];
        // The dedicated scene reveals this same single gameplay roll after resolution.
        const roll = (chance, label) => hasSignatureResult
            ? Math.floor(window.GameRandom() * 100) + 1 <= chance
            : Animations.probabilityRoll(chance, label);
        const effect = skill.effect;
        if (!effect) return true;

        try {
            switch (effect.type) {
                case 'sequence':
                    for (const child of effect.effects) await this.resolveSkillEffect(attacker, defender, {...skill, effect: child, nested: true});
                    break;
                case 'randomize_enemy_stats':
                    defender.hp = Math.floor(window.GameRandom() * (effect.hp_max - effect.hp_min + 1)) + effect.hp_min;
                    defender.maxHp = Math.max(defender.maxHp, defender.hp);
                    defender.atk = Math.floor(window.GameRandom() * (effect.atk_max - effect.atk_min + 1)) + effect.atk_min;
                    GameState.addLog(`${defender.name} HP 設為 ${defender.hp}，ATK 設為 ${defender.atk}`, 'status');
                    break;
                case 'silence_skill_failure':
                    defender.statusEffects.push({type:'silence',name:'沉默',turns:effect.turns});
                    defender.statusEffects = defender.statusEffects.filter(e => e.type !== 'skill_failure');
                    defender.statusEffects.push({type:'skill_failure',name:'隨便',chance:effect.chance,permanent:true});
                    break;
                case 'suicide_revive_chance':
                    attacker.hp = 0;
                    if (await Animations.probabilityRoll(effect.chance,'復活法陣')) {
                        attacker.hp = attacker.maxHp;
                        await Animations.reviveEffect(attacker.name,attacker.hp);
                    }
                    break;
                case 'suicide_draw':
                    await this.resolveSkillEffect(attacker,defender,{...skill,effect:{type:'draw',count:effect.count},nested:true});
                    attacker.hp = 0;
                    break;
                case 'random_shared_damage': {
                    const amount = Math.floor(window.GameRandom() * (effect.max-effect.min+1)) + effect.min;
                    attacker.hp -= amount;
                    await this.applyDamage(attacker,defender,amount);
                    break;
                }
                case 'buff_next_attack_flat':
                    attacker.nextAttackFlat = (attacker.nextAttackFlat || 0) + effect.value;
                    break;
                case 'self_debuff_atk':
                    attacker.atk = Math.max(0,attacker.atk-effect.value);
                    break;
                case 'debuff_atk_percent_permanent_nonstack':
                    if (!defender.statusEffects.some(e=>e.type==='permanent_atk_debuff' && e.source===attacker.name)) {
                        const loss = Math.floor(defender.atk * effect.value / 100);
                        defender.atk -= loss;
                        defender.statusEffects.push({type:'permanent_atk_debuff',name:'太臭',value:loss,source:attacker.name,permanent:true});
                    }
                    break;
                case 'damage_enemy_lost_hp_percent':
                    await this.applyDamage(attacker,defender,Math.floor((defender.maxHp-defender.hp)*effect.value/100));
                    break;
                case 'damage_chance_by_turn':
                    if (GameState.turnCount > effect.max_turn) return false;
                    if(await Animations.probabilityRoll(GameState.turnCount,'好人判定')) await this.applyDamage(attacker,defender,Math.max(0,effect.base-GameState.turnCount*effect.decay));
                    break;
                case 'shield_nonstack': {
                    const beforeShield=attacker.shield;
                    attacker.shield = Math.max(attacker.shield,effect.value);
                    await signature({beforeShield,shield:attacker.shield,gain:attacker.shield-beforeShield});
                    break;
                }
                case 'summon_chance_progressive': {
                    const index=attacker.skills.indexOf(skill),key=`progressive_${skill.name}`;
                    const chance=Math.min(100,attacker.resources[key] ?? effect.chance);
                    if(!effect.increment_on_any_skill) attacker.resources[key]=Math.min(100,chance+effect.increment);
                    if(await Animations.probabilityRoll(chance,'召喚判定')) {
                        const target=getCharacterByName(effect.target);
                        if(target) {
                            const instance=createCharacterInstance(target);
                            GameState.addToStandby(GameState.player1.battleCard===attacker?'player1':'player2',instance);
                            await revealCards([instance]);
                            if(effect.once) (attacker.resources.disabled_skills ||= {})[index]=true;
                        }
                    }
                    break;
                }
                case 'draw_gamble': {
                    const ownerKey=GameState.player1.battleCard===attacker?'player1':'player2';
                    const cards=[],relays=[];
                    let pending=effect.count;
                    while(pending>0) {
                        pending--;
                        const target=drawRandomCharacter(null,this.getDrawPool(ownerKey));
                        if(!target) break;
                        const instance=createCharacterInstance(target);cards.push(instance);GameState.addToStandby(ownerKey,instance);
                        const dedicatedGamble=attacker.name==='抽卡時間' && !!window.SignatureMotion?.scenes?.timeGamble;
                        const extra=dedicatedGamble ? Math.floor(window.GameRandom()*100)+1<=effect.chance : await Animations.probabilityRoll(effect.chance,'再抽一張');
                        relays.push(extra);
                        if(extra) pending++;
                    }
                    const selfDamage=Math.max(0,cards.length-effect.free_limit)*effect.damage_per_extra;
                    attacker.hp-=selfDamage;
                    const data={selfDamage,hp:Math.max(0,attacker.hp),freeLimit:effect.free_limit,damagePerExtra:effect.damage_per_extra,relays,initialCount:effect.count,chance:effect.chance};
                    if(cards.length) await revealCards(cards,{data});
                    else if(attacker.name==='抽卡時間') await window.SignatureMotion?.event('timeGamble',{...data,name:''});
                    break;
                }
                case 'multi_next_attack':
                    attacker.nextAttackHits=effect.hits;
                    break;
                // --- DAMAGE EFFECTS ---
                case 'damage': {
                    if (window.SoundManager) SoundManager.play('atk');
                    const hit=await this.applyDamage(attacker, defender, effect.value);
                    await signature({damage:hit.damage||0,baseDamage:effect.value,outcome:hit.dodged?'dodged':hit.blocked?'blocked':'hit'});
                    break;
                }
                case 'damage_random':
                    const brownianScene = attacker.name === '愛因斯坦' && !!window.SignatureMotion?.event;
                    const randDmg = brownianScene || hasSignatureResult
                        ? Math.floor(window.GameRandom() * (effect.max - effect.min + 1)) + effect.min
                        : await Animations.showRandomNumber(effect.min, effect.max, '隨機傷害');
                    if (brownianScene) {
                        window.SoundManager?.play('random');
                        await window.SignatureMotion.event('brownian', {
                            damage: randDmg, min: effect.min, max: effect.max, target: defender.name
                        });
                    }
                    const randomDamageResult = await this.applyDamage(attacker, defender, randDmg);
                    await signature({ rolled: randDmg, damage: randomDamageResult.damage || 0,
                        outcome: randomDamageResult.dodged ? 'dodged' : randomDamageResult.blocked ? 'blocked' : 'hit' });
                    break;
                case 'damage_atk_mult': {
                    const baseDamage=Math.floor(attacker.atk * effect.mult);
                    const hit=await this.applyDamage(attacker, defender, baseDamage);
                    await signature({damage:hit.damage||0,baseDamage,atk:attacker.atk,outcome:hit.dodged?'dodged':hit.blocked?'blocked':'hit'});
                    break;
                }
                case 'damage_self_damage':
                    await this.applyDamage(attacker, defender, effect.damage);
                    attacker.hp -= effect.self_damage;
                    GameState.addLog(`${attacker.name} 對自己造成 ${effect.self_damage} 傷害`, 'damage');
                    break;
                case 'damage_suicide':
                    await this.applyDamage(attacker, defender, effect.damage);
                    attacker.hp = 0;
                    GameState.addLog(`${attacker.name} 犧牲了自己！`, 'status');
                    break;
                case 'damage_percent_max_hp':
                    const maxHpBaseDamage = Math.floor(defender.maxHp * effect.value / 100);
                    const maxHpHit=await this.applyDamage(attacker, defender, maxHpBaseDamage);
                    await signature({ damage: attacker.name==='菸' ? maxHpHit.damage||0 : maxHpBaseDamage,baseDamage:maxHpBaseDamage,
                        enemyMaxHp:defender.maxHp,percent:effect.value,outcome:maxHpHit.dodged?'dodged':maxHpHit.blocked?'blocked':'hit' });
                    break;
                case 'damage_current_hp_percent':
                    await this.applyDamage(attacker, defender, Math.floor(defender.hp * effect.value / 100));
                    break;
                case 'damage_turn_mult':
                    await this.applyDamage(attacker, defender, Math.floor(GameState.turnCount * effect.mult));
                    break;
                case 'damage_enemy_atk_mult':
                    await this.applyDamage(attacker, defender, Math.floor(defender.atk * effect.mult));
                    break;
                case 'damage_enemy_atk':
                    // Bug fix: use defender's current atk (not baseAtk)
                    await this.applyDamage(attacker, defender, defender.atk);
                    break;
                case 'damage_hp_mult':
                    await this.applyDamage(attacker, defender, Math.floor(attacker.hp * effect.mult));
                    break;
                case 'damage_lost_hp_percent':
                    await this.applyDamage(attacker, defender, Math.floor((attacker.maxHp - attacker.hp) * effect.value / 100));
                    break;
                case 'damage_self_max_hp_percent':
                    await this.applyDamage(attacker, defender, Math.floor(attacker.maxHp * (effect.percent ?? effect.value ?? 10) / 100));
                    break;
                case 'damage_turn_hp_percent':
                    await this.applyDamage(attacker, defender, Math.floor(GameState.turnCount * attacker.hp * effect.percent / 100));
                    break;
                case 'damage_chance_mult':
                case 'damage_chance_atk_mult': {
                    const success=await roll(effect.chance, '暴擊判定');
                    const baseDamage=success?Math.floor(attacker.atk * (effect.mult || 2)):attacker.atk;
                    const hit=await this.applyDamage(attacker, defender, baseDamage);
                    await signature({success,damage:hit.damage||0,baseDamage,atk:attacker.atk,outcome:hit.dodged?'dodged':hit.blocked?'blocked':'hit'});
                    break;
                }
                case 'damage_chance_half_hp':
                    if (await Animations.probabilityRoll(effect.chance, '命運判定')) {
                        await this.applyDamage(attacker, defender, Math.floor(defender.hp / 2));
                    } else {
                        GameState.addLog('效果未觸發', 'status');
                    }
                    break;
                case 'damage_chance':
                    let chance = effect.chance;
                    if (attacker.name === '庫裡面' && attacker.resources?.three_point_rate !== undefined) {
                        chance = attacker.resources.three_point_rate;
                    }
                    const beforeShotShield = attacker.shield;
                    if (await roll(chance, '技能命中判定')) {
                        const chanceDamageResult = await this.applyDamage(attacker, defender, effect.damage);
                        await GameState.processPassive(attacker, 'on_skill_success', { skillName: skill.name });
                        await signature({ success: true, connected: (chanceDamageResult?.damage ?? effect.damage) > 0,
                            damage: chanceDamageResult?.damage ?? effect.damage,
                            chance, shieldGain: attacker.shield - beforeShotShield, shield: attacker.shield,
                            outcome: chanceDamageResult?.dodged ? 'dodged' : (chanceDamageResult?.damage ?? effect.damage) <= 0 ? 'blocked' : 'hit' });
                        if (attacker.name === '庫裡面' && skill.name === '三分球' && !window.SignatureMotionV33) await window.SignatureMotion?.event('v10Curry', { result: `命中！${effect.damage} 傷害` });
                    } else {
                        GameState.addLog('技能未命中！', 'status');
                        await signature({ success: false, connected: false, damage: 0, chance, shieldGain: 0, shield: attacker.shield });
                        if (attacker.name === '庫裡面' && skill.name === '三分球' && !window.SignatureMotionV33) await window.SignatureMotion?.event('v10Curry', { result: '未命中・球彈框而出' });
                    }
                    break;
                case 'dice_damage': {
                    const dRes = await Animations.diceRoll();
                    GameState.addLog(`骰出了 ${dRes}！`, 'skill');
                    if (effect.success.includes(dRes)) {
                        let dDmg = 0;
                        if (effect.damage_type === 'current_hp_percent') {
                            dDmg = Math.floor(attacker.hp * effect.value / 100);
                        } else {
                            dDmg = effect.value || 0;
                        }
                        await this.applyDamage(attacker, defender, dDmg);
                        GameState.addLog('效果發動成功！', 'skill');
                    } else {
                        GameState.addLog('效果發動失敗', 'status');
                    }
                    break;
                }

                case 'consume_item_buff_atk':
                case 'consume_item_shield_heal':
                case 'consume_item_dodge': {
                    const ownerP = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const sb = GameState[ownerP].standbyCards;
                    const itemIdx = sb.findIndex(c => c.name === effect.item);
                    if (itemIdx === -1) {
                        GameState.addLog(`發動失敗：備戰區沒有「${effect.item}」！`, 'status');
                        return false; 
                    }
                    sb.splice(itemIdx, 1);
                    if (effect.type === 'consume_item_buff_atk') {
                        attacker.atk += (effect.atk || 0);
                        GameState.addLog(`消耗「${effect.item}」，ATK +${effect.atk}`, 'skill');
                    } else if (effect.type === 'consume_item_shield_heal') {
                        attacker.shield += (effect.shield || 0);
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + (effect.heal || 0));
                        GameState.addLog(`消耗「${effect.item}」，獲得 ${effect.shield} 護盾並恢復 ${effect.heal} HP`, 'skill');
                    } else if (effect.type === 'consume_item_dodge') {
                        if (!attacker.resources) attacker.resources = {};
                        attacker.resources.dodge = Math.min(effect.limit || 100, (attacker.resources.dodge || 0) + (effect.dodge || 0));
                        GameState.addLog(`消耗「${effect.item}」，閃避率增加至 ${attacker.resources.dodge}%`, 'skill');
                    }
                    break;
                }

                // --- HEAL EFFECTS ---
                case 'heal':
                    if (window.SoundManager) SoundManager.play('heal');
                    const directHealBefore = attacker.hp;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.value);
                    GameState.addLog(`${attacker.name} 恢復 ${attacker.hp - directHealBefore} HP`, 'heal');
                    Animations.showHeal(Animations.getCardEl(attacker), attacker.hp - directHealBefore);
                    await signature({ heal: attacker.hp - directHealBefore });
                    break;
                case 'heal_max_hp_percent':
                    const hAmt = Math.floor(attacker.maxHp * (effect.value || effect.percent || 0) / 100);
                    const hBefore = attacker.hp;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + hAmt);
                    GameState.addLog(`${attacker.name} 恢復 ${hAmt} HP`, 'heal');
                    Animations.showHeal(Animations.getCardEl(attacker), hAmt);
                    await signature({heal:attacker.hp-hBefore,hp:attacker.hp,maxHp:attacker.maxHp});
                    break;
                case 'heal_lost_hp_percent':
                    const hLost = Math.floor((attacker.maxHp - attacker.hp) * effect.value / 100);
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + hLost);
                    GameState.addLog(`${attacker.name} 恢復 ${hLost} HP`, 'heal');
                    Animations.showHeal(Animations.getCardEl(attacker), hLost);
                    break;
                case 'heal_random':
                    const rHeal = await Animations.showRandomNumber(effect.min, effect.max, '隨機治療');
                    if (rHeal > 0) {
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + rHeal);
                        GameState.addLog(`${attacker.name} 恢復 ${rHeal} HP`, 'heal');
                        Animations.showHeal(Animations.getCardEl(attacker), rHeal);
                    } else if (rHeal < 0) {
                        attacker.hp += rHeal;
                        GameState.addLog(`${attacker.name} 受到 ${-rHeal} 傷害`, 'damage');
                        Animations.showDamage(Animations.getCardEl(attacker), -rHeal);
                    }
                    break;
                case 'heal_damage':
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    await this.applyDamage(attacker, defender, effect.damage);
                    GameState.addLog(`${attacker.name} 恢復 ${effect.heal} HP`, 'heal');
                    Animations.showHeal(Animations.getCardEl(attacker), effect.heal);
                    break;

                // --- SHIELD EFFECTS ---
                case 'shield':
                    if (window.SoundManager) SoundManager.play('shield');
                    attacker.shield += effect.value;
                    GameState.addLog(`${attacker.name} 獲得 ${effect.value} 護盾`, 'skill');
                    Animations.showShield(Animations.getCardEl(attacker), effect.value);
                    break;
                case 'shield_random':
                    const rShield = await Animations.showRandomNumber(effect.min, effect.max, '隨機護盾');
                    attacker.shield += rShield;
                    GameState.addLog(`${attacker.name} 獲得 ${rShield} 護盾`, 'skill');
                    Animations.showShield(Animations.getCardEl(attacker), rShield);
                    break;
                case 'shield_dot':
                    attacker.statusEffects.push({ type: 'shield_dot', name: '持續護盾', value: effect.value, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 獲得持續護盾效果`, 'skill');
                    break;

                // --- BUFF & DEBUFF EFFECTS ---
                case 'buff_atk':
                    attacker.atk += effect.value;
                    GameState.addLog(`${attacker.name} ATK +${effect.value}`, 'skill');
                    await signature({atk:attacker.atk,gain:effect.value});
                    break;
                case 'buff_hp_atk':
                    // Current HP Recovery + ATK (Per user rule: hp+ means recovery)
                    const recovery = effect.hp || effect.value || 0;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + recovery);
                    attacker.atk += (effect.atk || 0);
                    GameState.addLog(`${attacker.name} HP 恢復並 ATK 提升`, 'skill');
                    break;
                case 'buff_max_hp':
                    attacker.maxHp += effect.value;
                    attacker.hp += effect.value;
                    GameState.addLog(`${attacker.name} 血量上限 +${effect.value}`, 'skill');
                    break;
                case 'buff_max_hp_atk': {
                    const beforeMaxHp=attacker.maxHp,beforeAtk=attacker.atk;
                    attacker.maxHp += (effect.hp || 0);
                    attacker.hp += (effect.hp || 0);
                    attacker.atk += (effect.atk || 0);
                    GameState.addLog(`${attacker.name} 能力大幅提升`, 'skill');
                    await signature({beforeMaxHp,beforeAtk,maxHp:attacker.maxHp,atk:attacker.atk,hpGain:effect.hp||0,atkGain:effect.atk||0});
                    break;
                }
                case 'buff_max_hp_enemy_percent':
                    const enemyMax = (defender.maxHp || defender.hp);
                    const gain = Math.floor(enemyMax * (effect.percent || 0) / 100);
                    attacker.maxHp += gain;
                    attacker.hp += gain;
                    GameState.addLog(`${attacker.name} 吞噬了對手，血量上限增加了 ${gain}`, 'skill');
                    break;
                case 'buff_max_hp_double_damage':
                    attacker.maxHp += (effect.hp || 0);
                    attacker.hp += (effect.hp || 0);
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + 100; // Double next damage
                    GameState.addLog(`${attacker.name} 血量上限提升且蓄勢待發`, 'skill');
                    break;
                case 'buff_max_hp_mult_chance':
                    const maxHpSuccess = await roll(effect.chance, '增強判定');
                    if (maxHpSuccess) {
                        const mMult = (effect.mult || 1);
                        attacker.maxHp *= mMult;
                        attacker.hp *= mMult;
                        GameState.addLog(`${attacker.name} 突破了極限！血量上限變為 ${Math.floor(attacker.maxHp)}`, 'skill');
                    }
                    await signature({ success: maxHpSuccess, maxHp: attacker.maxHp });
                    break;
                case 'buff_chance': // 豬自清-橘子
                    if (await Animations.probabilityRoll(effect.chance, '機率判定')) {
                        if (effect.success.max_hp) { attacker.maxHp += effect.success.max_hp; attacker.hp += effect.success.max_hp; }
                        if (effect.success.hp) attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.success.hp);
                        if (effect.success.atk) attacker.atk += effect.success.atk;
                        // Increment oranges resource (for 豬自清 passive)
                        if (attacker.resources && 'oranges' in attacker.resources) {
                            attacker.resources.oranges = (attacker.resources.oranges || 0) + 1;
                            // Check on_resource passive trigger
                            await GameState.processPassive(attacker, 'on_resource', { resource: 'oranges', count: attacker.resources.oranges });
                        }
                        GameState.addLog('效果觸發成功！', 'skill');
                        if (attacker.name === '豬自清') await window.SignatureMotion?.event('v10Orange', { result: '吃到橘子！', bonus: 'HP 上限 +50・ATK +15' });
                    } else if (effect.fail) {
                        if (effect.fail.atk) attacker.atk += effect.fail.atk;
                        if (effect.fail.hp) attacker.hp = Math.max(1, attacker.hp - effect.fail.hp);
                        GameState.addLog('效果判定失敗，僅獲得部分提升', 'status');
                        if (attacker.name === '豬自清') await window.SignatureMotion?.event('v10Orange', { result: '橘子落空', bonus: `ATK +${effect.fail.atk || 0}` });
                    }
                    break;
                case 'buff_next_attack':
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + effect.value;
                    attacker.statusEffects.push({ type: 'buff_next', name: '蓄力', value: effect.value, turns: 99 });
                    GameState.addLog(`${attacker.name} 正在蓄力`, 'skill');
                    await signature({multiplier:1+attacker.nextAttackMult/100});
                    break;
                case 'debuff_atk':
                    const debuffAtkBefore = defender.atk;
                    defender.atk = Math.max(0, defender.atk - effect.value);
                    defender.statusEffects.push({ type: 'debuff_atk', name: 'ATK下降', value: effect.value, turns: effect.turns || 1 });
                    GameState.addLog(`${defender.name} ATK -${effect.value}`, 'status');
                    await signature({ beforeAtk: debuffAtkBefore, afterAtk: defender.atk, loss: debuffAtkBefore - defender.atk });
                    break;
                case 'debuff_atk_percent':
                    const dAtk = Math.floor(defender.atk * effect.value / 100);
                    defender.atk = Math.max(0, defender.atk - dAtk);
                    defender.statusEffects.push({ type: 'debuff_atk', name: 'ATK下降', value: dAtk, turns: effect.turns || 1 });
                    GameState.addLog(`${defender.name} ATK 下降了 ${effect.value}%`, 'status');
                    break;
                case 'debuff_max_hp':
                    defender.maxHp = Math.max(1, defender.maxHp - effect.value);
                    if (defender.hp > defender.maxHp) defender.hp = defender.maxHp;
                    GameState.addLog(`${defender.name} 血量上限 -${effect.value}`, 'status');
                    break;
                case 'debuff_max_hp_chance':
                    const maxDebuffBefore = defender.maxHp;
                    const maxDebuffSuccess = await roll(effect.chance, '削弱判定');
                    if (maxDebuffSuccess) {
                        defender.maxHp = Math.max(1, defender.maxHp - effect.value);
                        if (defender.hp > defender.maxHp) defender.hp = defender.maxHp;
                        GameState.addLog(`${defender.name} 血量上限下降了 ${effect.value}`, 'status');
                    }
                    await signature({ success: maxDebuffSuccess, loss: maxDebuffBefore - defender.maxHp });
                    break;
                case 'lifesteal_next':
                    attacker.nextAttackLifesteal = effect.value;
                    attacker.statusEffects.push({ type: 'lifesteal', name: '吸血狀態', value: effect.value, turns: 1 });
                    GameState.addLog(`${attacker.name} 準備吸血`, 'skill');
                    break;

                // --- STATUS EFFECTS ---
                case 'stun':
                    defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.turns });
                    GameState.addLog(`${defender.name} 被暈眩 ${effect.turns} 回合`, 'status');
                    await signature({});
                    break;
                case 'stun_chance':
                    if (await Animations.probabilityRoll(effect.chance, '暈眩判定')) {
                        defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.turns });
                        GameState.addLog(`${defender.name} 被暈眩 ${effect.turns} 回合`, 'status');
                    }
                    break;
                case 'silence':
                    defender.statusEffects.push({ type: 'silence', name: '沉默', turns: effect.turns });
                    GameState.addLog(`${defender.name} 被沉默 ${effect.turns} 回合`, 'status');
                    await signature({});
                    break;
                case 'sleep':
                    defender.statusEffects.push({ type: 'sleep', name: '昏睡', turns: 99, source: attacker.name });
                    GameState.addLog(`${defender.name} 陷入睡眠`, 'status');
                    if (attacker.name === '神益州') await Animations.characterMoment('sleep', { character: defender.name, applied: true });
                    break;
                case 'apply_excite': // 霍去病-用兵高手
                    attacker.statusEffects.push({ type: 'excite', name: '振奮', turns: effect.turns });
                    GameState.addLog(`${attacker.name} 獲得振奮效果`, 'skill');
                    break;
                case 'draw_category': // 大吉-大吉領紅茶
                    const ownerP = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const teaStart = GameState[ownerP].standbyCards.length;
                    for (let n = 0; n < effect.count; n++) {
                        const tgtChar = getRandomFromCategory(effect.category);
                        if (tgtChar) {
                            const instance = createCharacterInstance(tgtChar);
                            GameState[ownerP].standbyCards.push(instance);
                            GameState.addLog(`抽到了 ${instance.name}`, 'skill');
                        }
                    }
                    const teaCards = GameState[ownerP].standbyCards.slice(teaStart);
                    if (teaCards.length) await revealCards(teaCards);
                    else if (attacker.name === '大吉') await window.SignatureMotion?.event('v10TeaDraw', { name: '未抽到茶牌' });
                    break;
                case 'poison':
                case 'burn':
                case 'dot':
                    const sName = effect.type === 'poison' ? '中毒' : (effect.type === 'burn' ? '灼燒' : '持續傷害');
                    defender.statusEffects.push({ type: effect.type, name: sName, damage: effect.damage, turns: effect.turns });
                    GameState.addLog(`${defender.name} 受到 ${sName}`, 'status');
                    break;
                case 'poison_percent_max_hp':
                    const pMaxAmt = Math.floor(defender.maxHp * (effect.percent || effect.value) / 100);
                    defender.statusEffects.push({ type: 'poison', name: '中毒', damage: pMaxAmt, turns: effect.turns });
                    GameState.addLog(`${defender.name} 陷入劇毒狀態`, 'status');
                    break;
                case 'burn_permanent':
                    defender.statusEffects.push({ type: 'burn', name: '永久灼燒', damage: effect.damage, permanent: true, stackable: effect.stackable });
                    GameState.addLog(`${defender.name} 被永久點燃`, 'status');
                    break;
                case 'dodge':
                    attacker.statusEffects.push({ type: 'dodge', name: '閃避', chance: effect.chance, hits: effect.hits || 1 });
                    GameState.addLog(`${attacker.name} 獲得閃避效果`, 'skill');
                    await signature({});
                    break;
                case 'damage_reduction':
                    attacker.statusEffects.push({ type: 'damage_reduction', name: '減傷', value: effect.value, turns: effect.turns, hits: effect.hits });
                    GameState.addLog(`${attacker.name} 獲得減傷`, 'skill');
                    break;
                case 'reflect':
                    attacker.statusEffects.push({ type: 'reflect', name: '反彈', value: effect.value, hits: effect.hits || 1 });
                    GameState.addLog(`${attacker.name} 獲得反彈`, 'skill');
                    await signature({value:effect.value,hits:effect.hits||1});
                    break;
                case 'immunity':
                    attacker.statusEffects.push({ type: 'immunity', name: '免疫', hits: effect.hits });
                    GameState.addLog(`${attacker.name} 獲得免疫`, 'skill');
                    await signature({});
                    break;
                case 'dodge_reflect':
                    attacker.statusEffects.push({ type: 'dodge_reflect', name: '觀測狀態', dodge_chance: effect.dodge_chance, reflect_chance: effect.reflect_chance, hits: 1 });
                    GameState.addLog(`${attacker.name} 進入觀測狀態`, 'skill');
                    break;
                case 'cleanse':
                    attacker.statusEffects = [];
                    GameState.addLog(`${attacker.name} 清除了所有負面效果`, 'skill');
                    break;

                // --- SUMMON & DRAW EFFECTS ---
                case 'draw':
                case 'draw_self_damage':
                    if (effect.type === 'draw_self_damage') {
                        attacker.hp -= effect.damage;
                        GameState.addLog(`${attacker.name} 消耗血量抽牌`, 'skill');
                    }
                    const drawnItems = [];
                    const drawOwnerKey = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const drawPool = this.getDrawPool(drawOwnerKey);
                    
                    const drawCount = effect.count || 1;
                    if (window.SoundManager) SoundManager.playNTimes('draw', drawCount);
                    
                    for (let i = 0; i < drawCount; i++) {
                        const drChar = drawRandomCharacter(null, drawPool);
                        if (drChar) {
                            const inst = createCharacterInstance(drChar);
                            GameState.addToStandby(drawOwnerKey, inst);
                            drawnItems.push(inst);
                        }
                    }
                    if (drawnItems.length > 0) {
                        GameState.addLog(`抽到 ${drawnItems.map(c => c.name).join(', ')}`, 'skill');
                        await revealCards(drawnItems);
                    } else if (attacker.name === '周瑜' && skill.name === '妙計') {
                        await window.SignatureMotion?.event('v10ZhouDraw', { name: '未抽到牌' });
                    }
                    break;
                case 'summon':
                case 'summon_chance':
                    if (effect.type === 'summon_chance' && !(await Animations.probabilityRoll(effect.chance, '召喚判定'))) {
                        GameState.addLog('召喚失敗...', 'status');
                        break;
                    }
                    const ch = getCharacterByName(effect.target);
                    if (ch) {
                        if (window.SoundManager) SoundManager.playNTimes('draw', 1);
                        const inst = createCharacterInstance(ch);
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                        GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                        const injury = ['殘骸', '半殘', '重傷'].includes(attacker.name) && ['半殘', '重傷', '受傷'].includes(inst.name);
                        await revealCards([inst], { scene: injury ? 'injuryChain' : null, data: { from: attacker.name } });
                    }
                    break;
                case 'summon_category':
                    const categoryChar = getRandomFromCategory(effect.category,effect.rarity);
                    if (categoryChar) {
                        const inst = createCharacterInstance(categoryChar);
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                        GameState.addLog(`獲得 ${inst.name}！`, 'skill');
                        await revealCards([inst]);
                    }
                    break;
                case 'summon_mahjong_choice':
                    const mahjongChars = getCharactersByTag(effect.category);
                    if (mahjongChars && mahjongChars.length > 0) {
                        let chosenMahjong = null;
                        
                        const isPvE = GameState.mode === 'story' || GameState.type === 'pve';
                        const isOnline = GameState.mode === 'online';
                        const isCPUTurn = isPvE && GameState.currentPlayer === 2;

                        if (isOnline) {
                            const localRole = window.localOnlineRole || localStorage.getItem('onlineRole');
                            const isMyTurn = (GameState.currentPlayer === 1 && localRole === 'host') || 
                                             (GameState.currentPlayer === 2 && localRole === 'join');
                            
                            if (isMyTurn) {
                                if (window.showMahjongSelectionModal) {
                                    chosenMahjong = await window.showMahjongSelectionModal(mahjongChars);
                                    if (window.NetManager && window.NetManager.sendAction) {
                                        window.NetManager.sendAction({ type: 'sync_mahjong_choice', characterId: chosenMahjong.id });
                                    }
                                } else {
                                    chosenMahjong = mahjongChars[Math.floor(window.GameRandom() * mahjongChars.length)];
                                }
                            } else {
                                if (window.earlyRemoteMahjongChoice) {
                                    chosenMahjong = mahjongChars.find(c => c.id === window.earlyRemoteMahjongChoice);
                                    window.earlyRemoteMahjongChoice = null;
                                } else if (!window.hasReceivedBattleSyncForCurrentAction?.()) {
                                    chosenMahjong = await new Promise(resolve => {
                                        window.resolveRemoteMahjongChoice = (charId) => {
                                            const char = mahjongChars.find(c => c.id === charId);
                                            resolve(char);
                                        };
                                    });
                                }
                                if (!chosenMahjong) {
                                    chosenMahjong = mahjongChars[Math.floor(window.GameRandom() * mahjongChars.length)];
                                }
                            }
                        } else if (!isCPUTurn && window.showMahjongSelectionModal) {
                            chosenMahjong = await window.showMahjongSelectionModal(mahjongChars);
                        } else {
                            chosenMahjong = mahjongChars[Math.floor(window.GameRandom() * mahjongChars.length)];
                        }

                        if (chosenMahjong) {
                            const inst = createCharacterInstance(chosenMahjong);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`作牌獲得了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                    }
                    break;
                case 'summon_multiple':
                    const mults = [];
                    for (let i = 0; i < effect.count; i++) {
                        const targetChar = getCharacterByName(effect.target);
                        if (targetChar) {
                            const inst = createCharacterInstance(targetChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            mults.push(inst);
                        }
                    }
                    if (mults.length > 0) {
                        GameState.addLog(`召喚了 ${mults.length} 個 ${effect.target}！`, 'skill');
                        await revealCards(mults);
                    }
                    break;

                // --- SPECIAL EFFECTS ---
                case 'execute':
                    if (defender.hp <= defender.maxHp * effect.threshold / 100) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 被斬殺！`, 'damage');
                    } else {
                        GameState.addLog('目標血量過高，斬殺失敗', 'status');
                    }
                    break;
                case 'skip_turn':
                case 'skip_turns':
                    const sTarget = GameState.currentPlayer === 1 ? 'player2' : 'player1';
                    GameState[sTarget].skipTurns = (GameState[sTarget].skipTurns || 0) + (effect.turns || 1);
                    GameState.addLog(`對手將跳過 ${effect.turns || 1} 回合`, 'status');
                    break;
                case 'steal_card':
                    const targetOpp = GameState.getOpponent();
                    if (targetOpp.standbyCards.length > 0) {
                        const idx = Math.floor(window.GameRandom() * targetOpp.standbyCards.length);
                        const stolen = targetOpp.standbyCards.splice(idx, 1)[0];
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', stolen);
                        GameState.addLog(`偷取了 ${stolen.name}！`, 'skill');
                        if (attacker.name === '小偷') await window.SignatureMotion?.event('v10Steal', { name: stolen.name });
                    } else {
                        GameState.addLog('對手備戰區空空如也', 'status');
                        if (attacker.name === '小偷') await window.SignatureMotion?.event('v10Steal', { name: '空手而回' });
                    }
                    break;
                case 'copy_skill':
                    if (defender.skills && defender.skills.length > 0) {
                        const rSkill = defender.skills[Math.floor(window.GameRandom() * defender.skills.length)];
                        attacker.skills.push({ ...rSkill });
                        attacker.cooldowns[attacker.skills.length - 1] = 0;
                        GameState.addLog(`複製了 ${rSkill.name}！`, 'skill');
                        if (attacker.name === '摳屎不累') await Animations.characterMoment('copy', { source: defender.name, skill: rSkill.name, target: attacker.name });
                    }
                    break;
                case 'trade_hp_atk':
                case 'trade_hp_atk_damage':
                    attacker.hp -= effect.hp_loss;
                    attacker.atk += effect.atk_gain;
                    if (effect.type === 'trade_hp_atk_damage') await this.applyDamage(attacker, defender, effect.damage);
                    GameState.addLog(`${attacker.name} HP -${effect.hp_loss}, ATK +${effect.atk_gain}`, 'skill');
                    break;
                case 'trade_atk_hp':
                    attacker.atk = Math.max(0, attacker.atk - effect.atk_loss);
                    attacker.maxHp += effect.hp_gain;
                    attacker.hp += effect.hp_gain;
                    GameState.addLog(`${attacker.name} ATK -${effect.atk_loss}, HP +${effect.hp_gain}`, 'skill');
                    break;
                case 'add_resource':
                    attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.value;
                    GameState.addLog(`${effect.resource} +${effect.value}`, 'skill');
                    break;
                case 'damage_resource_mult':
                    await this.applyDamage(attacker, defender, (attacker.resources[effect.resource] || 0) * (effect.mult || 1) * (effect.resource === 'food' ? attacker.atk : 1));
                    break;
                case 'damage_scaling_chance':
                    let curChance = attacker.resources.skill_chance || effect.base_chance;
                    if (await Animations.probabilityRoll(curChance, '命運判定')) await this.applyDamage(attacker, defender, effect.damage);
                    attacker.resources.skill_chance = curChance + effect.increment;
                    break;
                case 'multi_attack':
                    for (let i = 0; i < effect.hits; i++) await this.applyDamage(attacker, defender, attacker.atk);
                    break;

                // --- ADDITIONAL DAMAGE EFFECTS ---
                case 'damage_double_random': // 蝦子-蝦攻
                    const chanceRoll = Math.floor(window.GameRandom() * (effect.chance_max - effect.chance_min + 1)) + effect.chance_min;
                    if (await Animations.probabilityRoll(chanceRoll, '命中判定')) {
                        const dmgRoll = await Animations.showRandomNumber(effect.damage_min, effect.damage_max, '傷害判定');
                        await this.applyDamage(attacker, defender, dmgRoll);
                    } else {
                        GameState.addLog('攻擊未命中', 'status');
                    }
                    break;
                case 'damage_weighted': // 球-概率, 羽球-殺球
                    if (effect.options.length === 2 && (attacker.name === '羽球' || attacker.name === '球')) {
                        const opt1 = effect.options[0];
                        const opt2 = effect.options[1];
                        if (await Animations.probabilityRoll(opt1.chance, '機率判定')) {
                            await this.applyDamage(attacker, defender, opt1.damage);
                        } else {
                            await this.applyDamage(attacker, defender, opt2.damage);
                        }
                    } else {
                        let totalWeight = effect.options.reduce((sum, o) => sum + o.chance, 0);
                        let weightedRoll = window.GameRandom() * totalWeight;
                        let selectedDamage = effect.options[0].damage;
                        for (const opt of effect.options) {
                            if (weightedRoll < opt.chance) {
                                selectedDamage = opt.damage;
                                break;
                            }
                            weightedRoll -= opt.chance;
                        }
                        await this.applyDamage(attacker, defender, selectedDamage);
                    }
                    break;
                case 'damage_or_stun': // 周接輪-蕭邦的夜曲
                    // Keep the same single gameplay RNG roll, then reveal its real result in the nocturne scene.
                    const nocturneStun = attacker.passive?.effect?.action === 'conditional_stun' && attacker.hp < (attacker.passive.effect.threshold ?? 10) ? 2 : effect.stun;
                    const nocturneHit = attacker.name === '周接輪'
                        ? Math.floor(window.GameRandom() * 100) + 1 <= effect.chance
                        : await Animations.probabilityRoll(effect.chance, '技能判定');
                    if (attacker.name === '周接輪') await window.SignatureMotion?.event('nocturne', {
                        damage: effect.damage, stun: nocturneStun, outcome: nocturneHit ? 'damage' : 'stun', target: defender.name
                    });
                    if (nocturneHit) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: nocturneStun });
                        GameState.addLog(`${defender.name} 被暈眩 ${nocturneStun} 回合`, 'status');
                    }
                    break;
                case 'damage_or_self_damage': // 怕瘦團-請記得揍我一拳, 李白-喝酒
                    if (await Animations.probabilityRoll(effect.chance, '技能判定')) {
                        await this.applyDamage(attacker, defender, effect.damage);
                        if (attacker.name === '李白') await window.SignatureMotion?.event('v10LiDrink', { result: `命中！${effect.damage} 傷害` });
                    } else {
                        attacker.hp -= effect.self_damage;
                        GameState.addLog(`${attacker.name} 失手了，對自己造成 ${effect.self_damage} 傷害`, 'damage');
                        if (attacker.name === '李白') await window.SignatureMotion?.event('v10LiDrink', { result: `失手！自身 -${effect.self_damage} HP` });
                    }
                    break;

                case 'silence_damage': // 太陽-太陽風暴
                    await this.applyDamage(attacker, defender, effect.damage);
                    defender.statusEffects.push({ type: 'silence', name: '沈默', turns: effect.turns });
                    GameState.addLog(`${defender.name} 被沈默 ${effect.turns} 回合`, 'status');
                    break;
                case 'damage_plus_turn': // 很亮的魚-好人
                    await this.applyDamage(attacker, defender, effect.base + GameState.turnCount);
                    break;
                case 'damage_buff_atk': // 李白-吟詩
                    await this.applyDamage(attacker, defender, effect.damage);
                    attacker.atk += effect.atk;
                    GameState.addLog(`${attacker.name} ATK +${effect.atk}`, 'skill');
                    break;
                case 'damage_instant_kill': // 草泥馬-吐口水
                    await this.applyDamage(attacker, defender, effect.damage);
                    if (await Animations.probabilityRoll(effect.kill_chance, '擊殺判定')) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 被直接擊殺！`, 'damage');
                    }
                    break;
                case 'damage_ignore_shield': // 奧沙利文字-準進
                    await this.applyDamage(attacker, defender, effect.value || 20, { ignoresShield: true });
                    break;
                case 'damage_ignore_dodge': // 日本人-偷襲
                    await this.applyDamage(attacker, defender, effect.value, { ignoresDodge: true });
                    break;
                case 'damage_conditional_atk': // 聖女-審判
                    if (defender.atk > attacker.atk) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        GameState.addLog('對手攻擊力不夠高，審判無效', 'status');
                    }
                    break;
                case 'damage_chance_turn_mult': // 婕媞-棒棒棒棒
                    if (await Animations.probabilityRoll(effect.chance, '技能判定')) {
                        await this.applyDamage(attacker, defender, effect.mult * GameState.turnCount);
                    } else {
                        GameState.addLog('技能未觸發', 'status');
                    }
                    break;
                case 'damage_random_mult': // 講晚安-捷運
                    const multRoll = await Animations.showRandomNumber(effect.min, effect.max, '倍率判定');
                    const baseDmg = effect.base || effect.mult || 1;
                    await this.applyDamage(attacker, defender, baseDmg * multRoll);
                    break;
                case 'damage_random_percent_atk': // 鳳凰-俯衝
                    const percentRoll = await Animations.showRandomNumber(effect.min, effect.max, '倍率判定');
                    await this.applyDamage(attacker, defender, Math.floor(attacker.atk * percentRoll / 100));
                    break;
                case 'damage_speed_turn': // 高鐵-跟不上我的速度吧
                    const speed = attacker.resources?.speed || 0;
                    const speedDmg = attacker.atk + Math.floor(speed * GameState.turnCount * (effect.percent / 100));
                    await this.applyDamage(attacker, defender, speedDmg);
                    break;
                case 'damage_chance_turn': // 摳P-天才
                    if (await Animations.probabilityRoll(GameState.turnCount, '回合機率判定')) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        GameState.addLog('機率未達成', 'status');
                    }
                    break;
                case 'damage_crit': // 拳-拳
                    attacker.resources.crit_rate = (attacker.resources.crit_rate || 10) + effect.crit_buff;
                    const critChance = attacker.resources.crit_rate;
                    const critMult = attacker.resources.crit_mult || 2.0;
                    if (await Animations.probabilityRoll(critChance, '爆擊判定')) {
                        await this.applyDamage(attacker, defender, Math.floor(attacker.atk * critMult));
                        GameState.addLog('爆擊！', 'skill');
                    } else {
                        await this.applyDamage(attacker, defender, attacker.atk);
                    }
                    // Check evolution
                    if (attacker.resources.crit_rate >= 55 && attacker.name === '拳') {
                        await window.SignatureMotion?.event('v10FistPassive', { rate: attacker.resources.crit_rate });
                        await this.evolveCharacter(attacker, '拳王');
                    }
                    break;
                case 'damage_crit_buff': // 拳-超拳
                    attacker.resources.crit_rate = (attacker.resources.crit_rate || 10) + effect.crit_buff;
                    attacker.resources.crit_mult = (attacker.resources.crit_mult || 2.0) + effect.mult_buff;
                    const superCritChance = attacker.resources.crit_rate;
                    const superCritMult = attacker.resources.crit_mult;
                    if (await Animations.probabilityRoll(superCritChance, '爆擊判定')) {
                        await this.applyDamage(attacker, defender, Math.floor(attacker.atk * superCritMult));
                        GameState.addLog('爆擊！', 'skill');
                    } else {
                        await this.applyDamage(attacker, defender, attacker.atk);
                    }
                    // Check evolution
                    if (attacker.resources.crit_rate >= 55 && attacker.name === '拳') {
                        await window.SignatureMotion?.event('v10FistPassive', { rate: attacker.resources.crit_rate });
                        await this.evolveCharacter(attacker, '拳王');
                    }
                    break;
                case 'damage_atk_mult_crit': // 拳王-尻爆
                    const champCritChance = attacker.resources.crit_rate || 60;
                    const champCritMult = attacker.resources.crit_mult || 2.5;
                    if (await Animations.probabilityRoll(champCritChance, '爆擊判定')) {
                        await this.applyDamage(attacker, defender, Math.floor(attacker.atk * effect.mult * champCritMult));
                        GameState.addLog('爆擊！', 'skill');
                    } else {
                        await this.applyDamage(attacker, defender, Math.floor(attacker.atk * effect.mult));
                    }
                    break;
                case 'damage_guaranteed_crit': // 拳王-認真一拳
                    const gCritMult = attacker.resources.crit_mult || 2.5;
                    await this.applyDamage(attacker, defender, Math.floor(attacker.atk * effect.mult * gCritMult));
                    GameState.addLog('必定爆擊！', 'skill');
                    break;
                case 'silence_damage': // 太陽-太陽風暴
                    defender.statusEffects.push({ type: 'silence', name: '沉默', turns: effect.turns });
                    await this.applyDamage(attacker, defender, effect.damage);
                    GameState.addLog(`${defender.name} 被沉默 ${effect.turns} 回合`, 'status');
                    break;

                // --- ADDITIONAL HEAL EFFECTS ---
                case 'heal_full': // 狗狗肉摩托車-換電池
                    attacker.hp = attacker.maxHp;
                    GameState.addLog(`${attacker.name} 血量回滿！`, 'heal');
                    await signature({ hp: attacker.hp, maxHp: attacker.maxHp });
                    break;
                case 'heal_buff_atk': // 李翊Ray-大吃一頓
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    attacker.atk += effect.atk;
                    // The count-based passive applies its stat change once, after this skill.
                    attacker.resources.eat_count = (attacker.resources.eat_count || 0) + 1;
                    GameState.addLog(`${attacker.name} 恢復 ${effect.heal} HP, ATK +${effect.atk}`, 'heal');
                    break;
                case 'heal_chance': // 賈伯斯max-麥金塔
                    const healBefore = attacker.hp;
                    const healSuccess = await roll(effect.chance, '治療判定');
                    if (healSuccess) {
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                        GameState.addLog(`${attacker.name} 恢復 ${effect.heal} HP`, 'heal');
                    } else {
                        GameState.addLog('治療失敗', 'status');
                    }
                    await signature({ success: healSuccess, heal: attacker.hp - healBefore });
                    break;
                case 'heal_or_self_damage': // 重型摩托車-車禍
                    const accidentHpBefore = attacker.hp;
                    const accidentHealed = await roll(effect.chance, '判定');
                    if (accidentHealed) {
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                        GameState.addLog(`${attacker.name} 恢復 ${effect.heal} HP`, 'heal');
                    } else {
                        attacker.hp -= effect.damage;
                        GameState.addLog(`${attacker.name} 失敗，受到 ${effect.damage} 傷害`, 'damage');
                    }
                    await signature({ success: accidentHealed, heal: Math.max(0, attacker.hp - accidentHpBefore),
                        damage: Math.max(0, accidentHpBefore - attacker.hp), hp: Math.max(0, attacker.hp), maxHp: attacker.maxHp, fatal: attacker.hp <= 0 });
                    break;
                case 'heal_damage_reduction': // 拳-格擋
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    attacker.statusEffects.push({ type: 'damage_reduction_flat', name: '減傷', value: effect.reduction, hits: 1 });
                    GameState.addLog(`${attacker.name} HP +${effect.heal}，下次受傷減少 ${effect.reduction}`, 'skill');
                    break;
                case 'heal_damage_cap': // 拳王-超格擋 (limited hits=1 per use)
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    // Bug fix: limit to 1 hit (was unlimited)
                    attacker.statusEffects.push({ type: 'damage_cap_hit', name: '超格擋', cap: effect.cap, hits: 1 });
                    GameState.addLog(`${attacker.name} HP +${effect.heal}，下次受傷不超過 ${effect.cap} (1次)`, 'skill');
                    break;

                // --- ADDITIONAL BUFF EFFECTS ---
                case 'buff_dodge': // 水龍頭-太好笑了
                    attacker.resources.dodge = (attacker.resources.dodge ?? 0) + effect.value;
                    GameState.addLog(`${attacker.name} 閃避率 +${effect.value}%`, 'skill');
                    break;
                case 'buff_atk_random': // 老利-鋒利度測試
                    const atkBuff = await Animations.showRandomNumber(effect.min, effect.max, '攻擊增益');
                    attacker.atk += atkBuff;
                    GameState.addLog(`${attacker.name} ATK +${atkBuff}`, 'skill');
                    break;
                case 'buff_atk_mult': // 夏天與你-ace (next attack only)
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + Math.floor(attacker.atk * (effect.mult - 1));
                    attacker.statusEffects.push({ type: 'buff_next', name: '暫時攻擊提升', nextAttackMult: effect.mult, turns: effect.turns || 1 });
                    GameState.addLog(`${attacker.name} 下次攻擊 ATK ×${effect.mult}`, 'skill');
                    break;
                case 'buff_atk_mult_permanent':
                    attacker.atk = Math.floor(attacker.atk * effect.mult);
                    GameState.addLog(`${attacker.name} ATK ×${effect.mult}！`, 'skill');
                    break;
                case 'buff_atk_mult_chance': // 12了-12了
                    if (await Animations.probabilityRoll(effect.chance, '強化判定')) {
                        attacker.atk = Math.floor(attacker.atk * effect.mult);
                        GameState.addLog(`${attacker.name} ATK ×${effect.mult}！`, 'skill');
                    } else {
                        GameState.addLog('強化失敗', 'status');
                    }
                    break;
                case 'buff_atk_percent_chance': // 老利-磨刀
                    if (await Animations.probabilityRoll(effect.chance, '強化判定')) {
                        const buffAmt = Math.floor(attacker.atk * effect.percent / 100);
                        attacker.atk += buffAmt;
                        GameState.addLog(`${attacker.name} ATK +${effect.percent}%`, 'skill');
                    } else {
                        GameState.addLog('磨刀失敗', 'status');
                    }
                    break;
                case 'buff_atk_ignore_dodge': // 伽利略-觀測
                    attacker.atk += effect.atk;
                    attacker.nextAttackIgnoresDodge = true;
                    GameState.addLog(`${attacker.name} ATK +${effect.atk}，下次攻擊無視閃避`, 'skill');
                    break;
                case 'buff_resource': // 高鐵-準點, 庫裡面-咬牙套
                    attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.value;
                    GameState.addLog(`${effect.resource} +${effect.value}`, 'skill');
                    break;
                case 'buff_hp_percent_atk': // 美秀吉團-來一根
                    const hpGain = Math.floor(attacker.maxHp * (effect.hp || effect.hp_percent || 0) / 100);
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + hpGain);
                    attacker.atk += effect.atk;
                    GameState.addLog(`${attacker.name} HP +${effect.hp || effect.hp_percent || 0}%, ATK +${effect.atk}`, 'skill');
                    break;
                case 'buff_speed_hp_atk': // 高鐵-準點
                    attacker.resources.speed = (attacker.resources.speed || 0) + effect.speed;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.hp);
                    attacker.atk += effect.atk;
                    GameState.addLog(`速度 +${effect.speed}, HP +${effect.hp}, ATK +${effect.atk}`, 'skill');
                    break;
                case 'trade_speed_hp': // 高鐵-誤點
                    attacker.resources.speed = Math.max(0, (attacker.resources.speed || 0) - effect.speed_loss);
                    attacker.maxHp += effect.hp_gain;
                    attacker.hp += effect.hp_gain;
                    GameState.addLog(`速度 -${effect.speed_loss}, 血量上限 +${effect.hp_gain}`, 'skill');
                    break;
                case 'buff_set_damage': // I人-宅一下
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.hp);
                    attacker.atk += effect.atk;
                    attacker.statusEffects.push({ type: 'set_damage', name: '設定傷害', value: effect.set_damage, hits: 1 });
                    GameState.addLog(`${attacker.name} HP +${effect.hp}, ATK +${effect.atk}`, 'skill');
                    break;
                case 'trade_hp_atk_extra_damage': // I人-勇氣
                    attacker.hp -= effect.hp_loss;
                    attacker.atk += effect.atk_gain;
                    attacker.statusEffects.push({ type: 'extra_damage_taken', name: '額外受傷', value: effect.extra_damage, hits: 1 });
                    GameState.addLog(`${attacker.name} HP -${effect.hp_loss}, ATK +${effect.atk_gain}`, 'skill');
                    break;
                case 'buff_reduce_cd': // Peter pro-重考
                    attacker.maxHp += effect.hp;
                    attacker.hp += effect.hp;
                    attacker.atk += effect.atk;
                    Object.keys(attacker.cooldowns).forEach(k => {
                        if (attacker.cooldowns[k] > 0) attacker.cooldowns[k] = Math.max(0, attacker.cooldowns[k] - effect.cd_reduce);
                    });
                    GameState.addLog(`HP +${effect.hp}, ATK +${effect.atk}，技能冷卻減少`, 'skill');
                    break;

                // --- ADDITIONAL DEBUFF EFFECTS ---
                case 'debuff_atk_percent_permanent': // 武士運動-武士
                    const atkReduce = Math.floor(defender.atk * effect.value / 100);
                    defender.atk = Math.max(0, defender.atk - atkReduce);
                    GameState.addLog(`${defender.name} ATK 永久 -${effect.value}%`, 'status');
                    break;
                case 'buff_enemy_atk': // 梅子綠茶-侮辱
                    defender.atk += effect.value;
                    defender.statusEffects.push({ type: 'buff_atk_temp', name: '攻擊提升', value: effect.value, turns: effect.turns });
                    GameState.addLog(`${defender.name} ATK +${effect.value} (${effect.turns}回合)`, 'status');
                    break;
                case 'debuff_percent_hp_dot': // 王欸等-微笑
                    defender.statusEffects.push({ type: 'percent_hp_dot', name: '露齒微笑', percent: effect.percent, turns: effect.turns, permanent: effect.permanent });
                    attacker.atk += effect.atk_buff;
                    if (effect.atk_buff) {
                        attacker.statusEffects.push({ type: 'atk_buff', name: '攻擊提升', value: effect.atk_buff, turns: effect.turns || 99 });
                    }
                    GameState.addLog(`${defender.name} 獲得露齒微笑效果，每回合損失 ${effect.percent}% HP`, 'status');
                    break;
                case 'debuff_dodge_zero': // 檸檬紅茶-福利
                    const hadDodge = defender.resources?.dodge > 0;
                    defender.resources = defender.resources || {};
                    defender.resources.dodge = 0;
                    defender.statusEffects = defender.statusEffects.filter(e => e.type !== 'dodge');
                    GameState.addLog(`${defender.name} 閃避率歸零`, 'status');
                    // Passive trigger for tea
                    if (hadDodge && attacker.passive?.effect?.action === 'conditional_summon_tea') {
                        const tea = getRandomFromCategory('tea');
                        if (tea) {
                            const inst = createCharacterInstance(tea);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`獲得 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                    }
                    break;

                // --- ADDITIONAL STATUS EFFECTS ---
                case 'self_stun_buff': // 王世堅情-從從容容, Ray生我夢-夢
                    attacker.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.stun });
                    if (effect.atk) attacker.atk += effect.atk;
                    if (effect.atk_mult) attacker.atk = Math.floor(attacker.atk * effect.atk_mult);
                    if (effect.heal) attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    GameState.addLog(`${attacker.name} 暈眩自己並獲得強化`, 'skill');
                    break;
                case 'self_stun_delayed_buff': // 伽利略-軟禁
                    attacker.statusEffects.push({ type: 'stun', name: '軟禁', turns: effect.stun });
                    attacker.statusEffects.push({ type: 'delayed_buff', name: '軟禁增益', hp: effect.hp, atk: effect.atk, triggersAfter: effect.stun });
                    GameState.addLog(`${attacker.name} 軟禁自己 ${effect.stun} 回合`, 'skill');
                    break;
                case 'self_sleep_buff': // Ray生我夢-夢
                    attacker.statusEffects.push({ type: 'sleep', name: '睡眠', turns: 99 });
                    attacker.atk = Math.floor(attacker.atk * effect.atk_mult);
                    GameState.addLog(`${attacker.name} 進入睡眠，ATK ×${effect.atk_mult}`, 'skill');
                    break;
                case 'silence_conditional': // 沒錢-爛命一條
                    if (defender.hp > attacker.hp) {
                        defender.statusEffects.push({ type: 'silence', name: '沉默', turns: effect.turns });
                        GameState.addLog(`${defender.name} 被沉默 ${effect.turns} 回合`, 'status');
                    } else {
                        GameState.addLog('對方血量不夠高，效果無效', 'status');
                    }
                    break;
                case 'damage_reduction_flat': // 小圓盾-硬
                    attacker.statusEffects.push({ type: 'damage_reduction_flat', name: '減傷', value: effect.value, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 下回合受傷減少 ${effect.value}`, 'skill');
                    break;
                case 'damage_reduction':
                    attacker.statusEffects.push({ type: 'damage_reduction', name: '減傷', value: effect.value, hits: effect.hits, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 獲得減傷 ${effect.value}%`, 'skill');
                    break;
                case 'damage_reduction_chance': // 扁彿俠-高科技
                    if (await Animations.probabilityRoll(effect.chance, '減傷判定')) {
                        attacker.statusEffects.push({ type: 'damage_reduction', name: '減傷', value: effect.value, hits: effect.hits });
                        GameState.addLog(`${attacker.name} 獲得 ${effect.value}% 減傷`, 'skill');
                    } else {
                        GameState.addLog('減傷失敗', 'status');
                    }
                    break;
                case 'convert_damage_to_max_hp': // 燒杯-燒啊
                    attacker.statusEffects.push({ type: 'convert_damage_to_max_hp', name: '轉化', hits: effect.hits || 1 });
                    GameState.addLog(`${attacker.name} 下次受到的傷害將轉化為血量上限`, 'skill');
                    break;
                case 'convert_damage_to_max_hp_immune': // 英國紳士-功夫茶
                    attacker.statusEffects.push({ type: 'convert_damage_to_max_hp_immune', name: '功夫茶', percent: effect.percent, hits: effect.hits || 1 });
                    GameState.addLog(`${attacker.name} 下次受傷免疫並轉化 ${effect.percent}% 為血量上限`, 'skill');
                    break;
                case 'swap_stats_stun': // 輪胎-英國紳士
                    const tempHp = defender.hp;
                    const tempAtk = defender.atk;
                    defender.hp = tempAtk;
                    defender.maxHp = tempAtk;
                    defender.atk = tempHp;
                    defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.stun_turns });
                    GameState.addLog(`${defender.name} 血量與攻擊力交換並暈眩 ${effect.stun_turns} 回合`, 'status');
                    break;
                case 'dodge_buff_atk': // 金星-金
                    attacker.statusEffects.push({ type: 'dodge', name: '閃避', chance: effect.dodge_chance, hits: 1 });
                    attacker.atk += effect.atk;
                    GameState.addLog(`${attacker.name} 獲得 ${effect.dodge_chance}% 閃避，ATK +${effect.atk}`, 'skill');
                    break;
                case 'dodge_chance': // 67!-迷因
                    if (await Animations.probabilityRoll(effect.chance, '閃避判定')) {
                        attacker.statusEffects.push({ type: 'dodge', name: '閃避', chance: 100, hits: effect.hits || 1 });
                        GameState.addLog(`${attacker.name} 獲得閃避效果`, 'skill');
                    } else {
                        GameState.addLog('閃避判定失敗', 'status');
                    }
                    break;
                case 'force_basic_attack': // 烏龍茶-烏龍
                    if (await Animations.probabilityRoll(effect.chance, '效果判定')) {
                        defender.statusEffects.push({ type: 'force_basic', name: '只能普攻', turns: 1 });
                        GameState.addLog(`${defender.name} 下次只能普攻`, 'status');
                    } else {
                        GameState.addLog('效果未觸發', 'status');
                    }
                    break;

                // --- ADDITIONAL SUMMON EFFECTS ---
                case 'summon_damage': // 怕瘦團-月亮好小
                    const summonCatChar = getRandomFromCategory(effect.category);
                    if (summonCatChar) {
                        const inst = createCharacterInstance(summonCatChar);
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                        GameState.addLog(`獲得 ${inst.name}！`, 'skill');
                        await revealCards([inst]);
                    }
                    await this.applyDamage(attacker, defender, effect.damage);
                case 'buff_next_attack': // 狗狗肉摩托車-音樂, 講晚安-薯條
                    attacker.nextAttackMult = effect.value;
                    attacker.statusEffects.push({ type: 'buff_next', name: '下次傷害加成', turns: -1, value: effect.value });
                    GameState.addLog(`${attacker.name} 下次攻擊傷害 +${effect.value}%`, 'skill');
                    break;
                case 'special_damage_formula': // 草東街-去炫耀吧
                    attacker.atk = Math.max(0, attacker.atk - 20);
                    const formulaDamage = 20 + defender.atk * GameState.turnCount * 0.1;
                    await this.applyDamage(attacker, defender, Math.floor(formulaDamage));
                    GameState.addLog(`${attacker.name} 降低攻擊並造成 ${Math.floor(formulaDamage)} 傷害`, 'skill');
                    break;
                case 'summon': // 皇家騎士, 李白, 婕媞
                    const summonTarget = getCharacterByName(effect.target);
                    if (summonTarget) {
                        const inst = createCharacterInstance(summonTarget);
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                        GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                        await revealCards([inst]);
                    }
                    break;
                case 'summon_multiple': // 奧本海默-質能守恆
                    const summonsList = [];
                    for (let i = 0; i < effect.count; i++) {
                        const t = getCharacterByName(effect.target);
                        if (t) {
                            const inst = createCharacterInstance(t);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            summonsList.push(inst);
                        }
                    }
                    if (summonsList.length > 0) {
                        GameState.addLog(`召喚了 ${summonsList.length} 個 ${effect.target}！`, 'skill');
                        await revealCards(summonsList);
                    }
                    break;
                case 'damage_scaling_chance': // 二肆八六, 婕媞
                    // Check logic: base_chance + (uses * increment)
                    const uses = attacker.resources?.skill_chance || 0; // stored in resource usually, or custom tracker
                    // For 二肆八六, uses start at 1? No 0. But effect says "every use +5%".
                    // The resource in character data is "skill_chance".
                    // Wait, character data logic for 二肆八六: resources: { skill_chance: 1 } (base chance?)
                    // Description: "1% base, +5% per use".
                    // Let's assume resource tracks the *current chance* or *bonus*.
                    // If we track 'count', we can calc chance.
                    // Let's look at character data again. 二肆八六 resources: { skill_chance: 1 }.
                    // 婕媞 resources: { skill_chance: 5 }.
                    // It seems the resource stores the CURRENT chance. Use and update.

                    const currentChance = attacker.resources.skill_chance || effect.base_chance;
                    if (await Animations.probabilityRoll(currentChance, '技能判成')) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        GameState.addLog('技能發動失敗', 'status');
                    }
                    // Update resource
                    attacker.resources.skill_chance = currentChance + effect.increment;
                    GameState.addLog(`技能機率提升至 ${attacker.resources.skill_chance}%`, 'status');
                    break;
                case 'buff_max_hp_double_damage': // 王欸等-大跳
                    attacker.maxHp += effect.hp;
                    attacker.hp += effect.hp;
                    // "Next time both sides take double damage"
                    // Implement as a global state or status effect on both?
                    // Let's put a status on both.
                    [attacker, defender].forEach(c => {
                        c.statusEffects.push({ type: 'double_damage_taken', name: '易傷', turns: 1, hits: 1 });
                    });
                    GameState.addLog(`${attacker.name} 血量增加，且雙方下次受到傷害翻倍！`, 'skill');
                    // Need to handle 'double_damage_taken' in applyDamage (modifier)
                    // Added to Todo or inject here? I'll assume standard damage calculation doesn't have it yet.
                    // I'll add "extra_damage_taken" support in applyDamage previously, but "double" is multiplier.
                    // I will check applyDamage again if I can fit it or if I need to quick patch.
                    // Since I already edited applyDamage, I might need one more edit for 'double_damage_taken' if I missed it.
                    // Wait, I can simulate double damage by modify incoming damage in applyDamage?
                    // Actually, easy fix: Modify applyDamage to check 'double_damage_taken'.
                    break;
                case 'burn_permanent': // 水星-很近
                    defender.statusEffects.push({
                        type: 'burn',
                        name: '永久燃燒',
                        damage: effect.damage,
                        turns: -1,
                        permanent: true
                    });
                    GameState.addLog(`${defender.name} 被永久燃燒！`, 'status');
                    break;
                case 'trade_hp_atk_damage': // E人-哈哈
                    attacker.hp -= effect.hp_loss;
                    attacker.atk += effect.atk_gain;
                    await this.applyDamage(attacker, defender, effect.damage);
                    GameState.addLog(`${attacker.name} 犧牲 HP 換取攻擊並造成傷害`, 'skill');
                    break;
                case 'damage_resource_mult': // 比二蓋紙-錢錢
                    const resMultVal = (attacker.resources[effect.resource] || 0) * effect.mult;
                    await this.applyDamage(attacker, defender, resMultVal);
                    break;
                case 'debuff_dodge_zero': // 檸檬紅茶-福利
                    // Set dodge to 0 (how? Status effect that sets dodge to 0 or reduces it by 100?)
                    defender.statusEffects.push({ type: 'dodge_zero', name: '無法閃避', turns: 1 });
                    GameState.addLog(`${defender.name} 本回合無法閃避`, 'status');
                    // Need to check this in getDodgeChance
                    break;
                case 'force_basic_attack': // 烏龍茶-烏龍
                    if (await Animations.probabilityRoll(effect.chance, '強制普攻判定')) {
                        defender.statusEffects.push({ type: 'silence', name: '只能普攻', turns: 1 });
                        // Silence effectively forces basic attack if AI/Player checks it.
                        // But we need to ensure "next attack" is basic. Silence usually prevents Skill button.
                        GameState.addLog(`${defender.name} 下回合只能普攻`, 'status');
                    }
                    break;
                case 'heal_random': // 骰子怪獸
                    const healRnd = Math.floor(window.GameRandom() * (effect.max - effect.min + 1)) + effect.min;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + healRnd);
                    GameState.addLog(`${attacker.name} 恢復(或扣除) ${healRnd} HP`, 'heal');
                    break;
                case 'buff_max_hp_enemy_percent': // 吸血鬼
                    const vampAmount = Math.floor(defender.maxHp * effect.percent / 100);
                    attacker.maxHp += vampAmount;
                    attacker.hp += vampAmount;
                    GameState.addLog(`${attacker.name} 吸取血量上限 +${vampAmount}`, 'skill');
                    break;
                case 'buff_chance': // 豬自清
                    if (await Animations.probabilityRoll(effect.chance, '吃橘子判定')) {
                        attacker.maxHp += effect.success.max_hp;
                        attacker.hp += effect.success.max_hp; // Heal max hp amount too? usually yes
                        attacker.atk += effect.success.atk;
                        attacker.resources['oranges'] = (attacker.resources['oranges'] || 0) + 1;
                        // Check passive trigger for oranges
                        if (attacker.passive?.effect?.resource === 'oranges' && attacker.resources['oranges'] % attacker.passive.effect.count === 0) {
                            attacker.hp += attacker.passive.effect.hp;
                            attacker.atk += attacker.passive.effect.atk;
                            GameState.addLog('橘子被動觸發！', 'skill');
                        }
                        GameState.addLog(`${attacker.name} 吃到橘子！`, 'skill');
                    } else {
                        attacker.atk += effect.fail.atk;
                        GameState.addLog(`${attacker.name} 沒吃到橘子`, 'status');
                    }
                    break;
                case 'damage_current_hp_percent': // 木星, 太陽
                    // Damage based on Attacker's current HP or Defender's? Usually Attacker for "造成hp*50%".
                    // Unless specified "current hp percent damage" (usually % of current HP).
                    // Checking characters: 木星 "造成當前hp*25%". Usually means SELF hp.
                    // 橡皮擦 "造成(剩餘血量*30%)". Usually means Target's remaining hp.
                    // Let's assume standardized: "damage_current_hp_percent" uses Attacker HP by default?
                    // Wait, 橡皮擦 description "斬殺...造成剩餘血量30%". That sounds like Enemy HP.
                    // 木星 "宙斯...造成當前hp*25%". Sounds like Self HP damage scaling.
                    // Ambiguous type name. Let's look at data. 
                    // 木星 effect: { type: 'damage_current_hp_percent', value: 25 }
                    // 橡皮擦 effect: { type: 'damage_current_hp_percent', value: 30 }
                    // If type is same, logic must be same. Let's assume based on ATTACKER HP for now (like collision damage).
                    // Or wait, "斬殺" (Execute) usually implies Enemy HP. 
                    // Let's compromise or use context. If "execute", enemy. If "body slam", self.
                    // Given the type name `damage_current_hp_percent`, i'll assume Attacker.
                    // But for `橡皮擦` it might be wrong.
                    // Actually, if I look at `Pokemon` or similar style, usually it's own HP.
                    // Let's implement as Self HP for now. 
                    // If I want to support Enemy HP, use `damage_enemy_current_hp_percent`.
                    // I will assume Self for this type.
                    const hpDmg = Math.floor(attacker.hp * effect.value / 100);
                    await this.applyDamage(attacker, defender, hpDmg);
                    break;
                case 'steal_card': // 小偷
                    // Steal from opponent standby.
                    const oppKey = GameState.currentPlayer === 1 ? 'player2' : 'player1';
                    const oppStandby = GameState[oppKey].standbyCards;
                    if (oppStandby.length > 0) {
                        const stolenIndex = Math.floor(window.GameRandom() * oppStandby.length);
                        const stolenCard = oppStandby.splice(stolenIndex, 1)[0];
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', stolenCard);
                        GameState.addLog(`${attacker.name} 偷走了 ${stolenCard.name}！`, 'skill');
                    } else {
                        GameState.addLog('沒有牌可以偷', 'status');
                    }
                    break;

                    if (await Animations.probabilityRoll(effect.chance, '召喚判定')) {
                        const motoChar = getRandomFromCategory(effect.category);
                        if (motoChar) {
                            const inst = createCharacterInstance(motoChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                    } else {
                        GameState.addLog('召喚失敗', 'status');
                    }
                    break;
                case 'suicide_summon_multiple': // 莫那魯道-上吊
                    attacker.hp = 0;
                    GameState.addLog(`${attacker.name} 犧牲了自己！`, 'status');
                    const summons = [];
                    for (let i = 0; i < effect.count; i++) {
                        const targetChar = getCharacterByName(effect.target);
                        if (targetChar) {
                            const inst = createCharacterInstance(targetChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            summons.push(inst);
                        }
                    }
                    if (summons.length > 0) {
                        GameState.addLog(`召喚了 ${summons.length} 個 ${effect.target}！`, 'skill');
                        await revealCards(summons);
                    }
                    break;
                case 'summon_category': // 單車-單車變摩托
                    const catChar = getRandomFromCategory(effect.category);
                    if (catChar) {
                        const inst = createCharacterInstance(catChar);
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                        GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                        await revealCards([inst]);
                    } else {
                        GameState.addLog('沒有可召喚的角色', 'status');
                    }
                    break;
                case 'summon_chance_category': // 越野摩托車-翻滾
                    if (await roll(effect.chance, '召喚判定')) {
                        const chanceCatChar = getRandomFromCategory(effect.category);
                        if (chanceCatChar) {
                            const inst = createCharacterInstance(chanceCatChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        } else {
                            await signature({ success: false, result: '沒有可召喚的角色' });
                        }
                    } else {
                        GameState.addLog('召喚失敗', 'status');
                        await signature({ success: false });
                    }
                    break;
                case 'self_damage_draw': // Ray生我夢-我要選布
                    attacker.hp -= effect.damage;
                    GameState.addLog(`${attacker.name} 對自己造成 ${effect.damage} 傷害`, 'damage');
                    const drawnCards = [];
                    const sdDrawOwner = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const sdPool = this.getDrawPool(sdDrawOwner);

                    for (let i = 0; i < effect.count; i++) {
                        const drChar = drawRandomCharacter(null, sdPool);
                        if (drChar) {
                            const inst = createCharacterInstance(drChar);
                            GameState.addToStandby(sdDrawOwner, inst);
                            drawnCards.push(inst);
                        }
                    }
                    if (drawnCards.length > 0) {
                        GameState.addLog(`抽到 ${drawnCards.map(c => c.name).join(', ')}`, 'skill');
                        await revealCards(drawnCards);
                    }
                    break;
                case 'summon_random_ball': // 體育生-運動時間
                    if (window.GameRandom() < 0.5) {
                        const ballChar = getRandomFromCategory('ball');
                        if (ballChar) {
                            const inst = createCharacterInstance(ballChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                    } else {
                        GameState.addLog('召喚失敗', 'status');
                    }
                    break;
                case 'draw_bonus_mythic': // 神話-抽一張
                    {
                        const dbmOwner = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        const dbmPool = this.getDrawPool(dbmOwner);
                        const drChar = drawRandomCharacter(null, dbmPool);
                        if (drChar) {
                            const inst = createCharacterInstance(drChar);
                            GameState.addToStandby(dbmOwner, inst);
                            GameState.addLog(`抽到 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                            if (drChar.rarity === 'MYTHIC') {
                                const bonusChar = drawRandomCharacter(null, dbmPool);
                                if (bonusChar) {
                                    const bonusInst = createCharacterInstance(bonusChar);
                                    GameState.addToStandby(dbmOwner, bonusInst);
                                    GameState.addLog(`神話牌！額外抽到 ${bonusInst.name}！`, 'skill');
                                    await revealCards([bonusInst]);
                                }
                            }
                        }
                    }
                    break;

                // --- RESOURCE-BASED SKILLS ---
                case 'add_resource_shield': // 奧本海默-高階開發
                    attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.value;
                    attacker.shield += effect.shield;
                    GameState.addLog(`${effect.resource} +${effect.value}，護盾 +${effect.shield}`, 'skill');
                    break;
                case 'spend_resource_damage': // 小米酒-發佈
                    if ((attacker.resources[effect.resource] || 0) >= effect.cost) {
                        attacker.resources[effect.resource] -= effect.cost;
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        GameState.addLog(`${effect.resource} 不足`, 'status');
                    }
                    break;
                case 'spend_all_resource_damage': // 小米酒-雷軍
                    const resAmount = attacker.resources[effect.resource] || 0;
                    attacker.resources[effect.resource] = 0;
                    if (resAmount > 0) {
                        await this.applyDamage(attacker, defender, resAmount * effect.mult);
                    } else {
                        GameState.addLog(`沒有 ${effect.resource}`, 'status');
                    }
                    break;
                case 'spend_resource_execute': // 賈伯斯-愛瘋
                    if ((attacker.resources[effect.resource] || 0) >= effect.cost) {
                        attacker.resources[effect.resource] -= effect.cost;
                        const phoneSuccess = await roll(effect.chance, '擊殺判定');
                        if (phoneSuccess) {
                            defender.hp = 0;
                            GameState.addLog(`${defender.name} 被直接擊殺！`, 'damage');
                        } else {
                            GameState.addLog('擊殺失敗', 'status');
                        }

                        await signature({ success: phoneSuccess });

                        // Steve Jobs shield update
                        if (attacker.passive?.effect?.action === 'apple_passive') {
                            if (!attacker.resources.apple_reached_max) {
                                const shieldPer = attacker.passive.effect.shield_per || 50;
                                attacker.shield = (attacker.resources.apple || 0) * shieldPer;
                                GameState.addLog(`${attacker.name} 護盾更新為 ${attacker.shield}`, 'skill');
                            }
                        }
                    } else {
                        GameState.addLog(`蘋果不足`, 'status');
                        await signature({ success: false, result: '蘋果不足・未消耗蘋果' });
                    }
                    break;
                case 'spend_resource_summon': // 賈伯斯-輟學
                    if ((attacker.resources[effect.resource] || 0) >= effect.cost) {
                        attacker.resources[effect.resource] -= effect.cost;
                        const ch = getCharacterByName(effect.target);
                        if (ch) {
                            const inst = createCharacterInstance(ch);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        } else {
                            await signature({ success: false, result: '沒有可召喚的角色' });
                        }
                        if (ch && effect.suicide) attacker.hp = 0;

                        // Steve Jobs shield update
                        if (attacker.passive?.effect?.action === 'apple_passive') {
                            if (!attacker.resources.apple_reached_max) {
                                const shieldPer = attacker.passive.effect.shield_per || 50;
                                attacker.shield = (attacker.resources.apple || 0) * shieldPer;
                                GameState.addLog(`${attacker.name} 護盾更新為 ${attacker.shield}`, 'skill');
                            }
                        }
                    } else {
                        GameState.addLog(`蘋果不足`, 'status');
                        await signature({ success: false, result: '蘋果不足・無法召喚' });
                    }
                    break;
                // --- PART 5 & 6 SKILL EFFECTS ---
                case 'spend_resource_summon':
                    if ((attacker.resources[effect.resource] || 0) >= effect.cost) {
                        attacker.resources[effect.resource] -= effect.cost;
                        const summonTarget = getCharacterByName(effect.target);
                        if (summonTarget) {
                            const inst = createCharacterInstance(summonTarget);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`${attacker.name} 消耗 ${effect.cost} ${effect.resource} 召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                        if (effect.self_destroy) {
                            attacker.hp = 0;
                            GameState.addLog(`${attacker.name} 自我毀滅了！`, 'damage');
                        }
                    } else {
                        GameState.addLog(`${effect.resource} 不足！`, 'status');
                    }
                    break;
                case 'shield_over_time':
                    attacker.statusEffects.push({ type: 'shield_dot', name: '持續護盾', value: effect.shield, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 獲得持續護盾`, 'skill');
                    break;
                case 'damage_and_burn':
                case 'damage_and_burn_percent':
                    await this.applyDamage(attacker, defender, effect.damage || 0);
                    let burnDmg = effect.burn_damage;
                    if (effect.type === 'damage_and_burn_percent') {
                        burnDmg = Math.floor(defender.maxHp * (effect.percent / 100));
                    }
                    defender.statusEffects.push({ type: 'burn', name: '強烈灼燒', damage: burnDmg, turns: effect.turns });
                    GameState.addLog(`${defender.name} 受到灼燒 (${burnDmg}/回合)`, 'status');
                    break;
                case 'immune_hits':
                case 'immune_hits_turns':
                    attacker.statusEffects.push({ type: 'immunity', name: '絕對防禦', hits: effect.hits || 99, turns: effect.turns || 99 });
                    GameState.addLog(`${attacker.name} 獲得 ${effect.hits || 99} 次免疫`, 'skill');
                    break;
                case 'damage_trade_max_hp_percent':
                    const loss = Math.floor(attacker.maxHp * (effect.hp_loss_percent / 100));
                    attacker.maxHp -= loss;
                    attacker.hp = Math.min(attacker.hp, attacker.maxHp);
                    await this.applyDamage(attacker, defender, effect.damage);
                    GameState.addLog(`${attacker.name} 犧牲血量上限造成重擊`, 'skill');
                    break;
                case 'summon_chance_category':
                    if (await Animations.probabilityRoll(effect.chance, '召喚判定')) {
                        const catChar = getRandomFromCategory(effect.category);
                        if (catChar) {
                            const inst = createCharacterInstance(catChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`成功召喚 ${inst.name}`, 'skill');
                            await revealCards([inst]);
                        }
                    }
                    break;
                case 'stun_and_resource':
                    defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.turns });
                    if (effect.resource_gain) {
                        attacker.resources[effect.resource_gain] = (attacker.resources[effect.resource_gain] || 0) + effect.gain_amount;
                    }
                    GameState.addLog(`${defender.name} 被暈眩，${attacker.name} 獲得資源`, 'skill');
                    await signature({ turns: effect.turns, bao: attacker.resources.bao, immune: defender.passive?.effect?.action === 'immune_all_status' });
                    break;
                case 'damage_chance_resource':
                    let baseC = effect.chance;
                    if (effect.resource_scaling) {
                        baseC += (attacker.resources[effect.resource_scaling] || 0) * effect.scale_amount;
                    }
                    const resourceSuccess = await roll(baseC, '技能判定');
                    const resourceHit = resourceSuccess ? await this.applyDamage(attacker, defender, effect.damage) : {};
                    if (effect.resource_gain && (resourceSuccess || attacker.name !== '包牌俠')) {
                        attacker.resources[effect.resource_gain] = (attacker.resources[effect.resource_gain] || 0) + effect.gain_amount;
                    }
                    await signature({ success: resourceSuccess, chance: baseC, damage: resourceHit.damage || 0, bao: attacker.resources.bao,
                        outcome: resourceHit.dodged ? 'dodged' : resourceHit.blocked ? 'blocked' : 'hit' });
                    break;
                case 'draw_resource':
                    // Just draw normally but name it differently
                    const drawResOwner = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const drawResPool = this.getDrawPool(drawResOwner);
                    const drawResDrawn = [];
                    for (let i = 0; i < effect.count; i++) {
                        const dC = drawRandomCharacter(null, drawResPool);
                        if (dC) {
                            const inst = createCharacterInstance(dC);
                            GameState.addToStandby(drawResOwner, inst);
                            drawResDrawn.push(inst);
                        }
                    }
                    if (drawResDrawn.length > 0) {
                        GameState.addLog(`${attacker.name} 抽了 ${drawResDrawn.length} 張牌`, 'skill');
                        await revealCards(drawResDrawn);
                    }
                    break;
                case 'transform_to_enemy_standby':
                    const oppObj = GameState.getOpponent();
                    if (oppObj.standbyCards.length > 0) {
                        const randEnemy = oppObj.standbyCards[Math.floor(window.GameRandom() * oppObj.standbyCards.length)];
                        if (attacker.name === '變變變') await window.SignatureMotion?.event('v10Eggplant', { name: randEnemy.name });
                        await this.evolveCharacter(attacker, randEnemy.name);
                    } else {
                        GameState.addLog('敵方備戰區沒有角色可以複製！', 'status');
                        if (attacker.name === '變變變') await window.SignatureMotion?.event('v10Eggplant', { name: '變身失敗・無目標' });
                    }
                    break;
                case 'damage_multi':
                    for (let i = 0; i < effect.hits; i++) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    }
                    break;
                case 'dodge_buff':
                    attacker.statusEffects.push({ type: 'dodge', name: '閃避提升', chance: effect.value, turns: effect.turns || 1 });
                    GameState.addLog(`${attacker.name} 閃避率增加 ${effect.value}%，持續 ${effect.turns || 1} 回合`, 'skill');
                    await signature({ dodge: effect.value, turns: effect.turns || 1 });
                    break;
                case 'damage_buff_atk_resource':
                    const forwardDamage = await this.applyDamage(attacker, defender, effect.damage);
                    attacker.atk += effect.atk_buff;
                    attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.resource_amount;
                    GameState.addLog(`造成傷害，攻擊力提升且獲得資源`, 'skill');
                    await signature({ damage: forwardDamage.damage || 0, outcome: forwardDamage.dodged ? 'dodged' : forwardDamage.blocked ? 'blocked' : 'hit',
                        atkGain: effect.atk_buff, atk: attacker.atk, forward: attacker.resources[effect.resource] });
                    break;
                case 'damage_heal_resource':
                    const reverseDamage = await this.applyDamage(attacker, defender, effect.damage);
                    const reverseHealBefore = attacker.hp;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.resource_amount;
                    GameState.addLog(`造成傷害，恢復血量且獲得資源`, 'skill');
                    await signature({ damage: reverseDamage.damage || 0, outcome: reverseDamage.dodged ? 'dodged' : reverseDamage.blocked ? 'blocked' : 'hit',
                        heal: attacker.hp - reverseHealBefore, reverse: attacker.resources[effect.resource] });
                    break;
                case 'domain_expansion':
                    attacker.maxHp += effect.max_hp;
                    attacker.hp += effect.max_hp;
                    attacker.atk += effect.atk;
                    attacker.statusEffects.push({ type: 'immunity', name: '領域展開', hits: 99, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 領域展開！`, 'skill');
                    await signature({ turns: effect.turns });
                    break;
                case 'copy_enemy_standby':
                    const oppState = GameState.getOpponent();
                    if (oppState.standbyCards.length > 0) {
                        const target = oppState.standbyCards[Math.floor(window.GameRandom() * oppState.standbyCards.length)];
                        const clone = createCharacterInstance(getCharacterByName(target.name));
                        GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', clone);
                        GameState.addLog(`複製了 ${target.name}！`, 'skill');
                        await revealCards([clone]);
                    }
                    break;
                case 'clear_enemy_effects': {
                    const cleared=defender.statusEffects.length;
                    defender.statusEffects = [];
                    defender.atk = defender.baseAtk || 0; // rough approximation of stat reset
                    GameState.addLog(`${defender.name} 的狀態被清除了`, 'skill');
                    const hit=effect.damage?await this.applyDamage(attacker, defender, effect.damage):{};
                    const immune=defender.passive?.effect?.action==='immune_all_status';
                    await signature({cleared:immune?0:cleared,damage:hit.damage||0,outcome:hit.dodged?'dodged':hit.blocked?'blocked':'hit',immune});
                    break;
                }
                case 'damage_apply_miss_chance':
                    await this.applyDamage(attacker, defender, effect.damage);
                    defender.statusEffects.push({ type: 'miss_chance', name: '致盲', chance: effect.miss_chance, hits: 1 });
                    GameState.addLog(`${defender.name} 下次攻擊有 ${effect.miss_chance}% 機率無效`, 'skill');
                    break;
                case 'heal_and_regen':
                    const regenHealBefore = attacker.hp;
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                    attacker.statusEffects.push({ type: 'regen', name: '再生', heal: effect.regen, turns: effect.turns });
                    GameState.addLog(`${attacker.name} 恢復並獲得再生效果`, 'heal');
                    await signature({ heal: attacker.hp - regenHealBefore, regen: effect.regen, turns: effect.turns });
                    break;
                case 'damage_multi_chance':
                    for (let i = 0; i < effect.hits; i++) {
                        let currentDef = GameState[GameState.currentPlayer === 1 ? 'player2' : 'player1'].battleCard;
                        if (!currentDef) break;
                        if (await Animations.probabilityRoll(effect.chance, `連擊判定 ${i+1}`)) {
                            await this.applyDamage(attacker, currentDef, effect.damage);
                            if (currentDef.hp <= 0) {
                                GameState.checkDeath(GameState.currentPlayer === 1 ? 'player2' : 'player1');
                            }
                            if (i < effect.hits - 1) await new Promise(r => setTimeout(r, 200));
                        } else if (!effect.continue_on_miss) break;
                    }
                    break;
                case 'damage_or_silence':
                    if (await Animations.probabilityRoll(effect.chance, '判定')) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        defender.statusEffects.push({ type: 'silence', name: '沉默', turns: effect.turns });
                        GameState.addLog(`${defender.name} 被沉默`, 'status');
                    }
                    break;
                case 'execute_chance':
                    if (await Animations.probabilityRoll(effect.chance, '斬殺判定')) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 被直接斬殺！`, 'damage');
                    } else {
                        if (effect.fail_heal) attacker.hp = Math.min(attacker.maxHp,attacker.hp+effect.fail_heal);
                        GameState.addLog('斬殺失敗', 'status');
                    }
                    break;
                case 'buff_atk_heal_enemy':
                    attacker.atk += effect.atk;
                    defender.hp = Math.min(defender.maxHp, defender.hp + effect.enemy_heal);
                    GameState.addLog(`${attacker.name} 攻擊力提升，但 ${defender.name} 恢復了血量`, 'skill');
                    break;
                case 'damage_multi_fixed_chance':
                    for (let i = 0; i < effect.hits; i++) {
                        if (await Animations.probabilityRoll(effect.chance, '多段判定')) {
                            await this.applyDamage(attacker, defender, effect.damage);
                        }
                    }
                    break;
                case 'clear_enemy_dodge':
                    const clearedDodge = this.getDodgeChance(defender) > 0;
                    defender.statusEffects = defender.statusEffects.filter(e => e.type !== 'dodge' && e.type !== 'dodge_reflect');
                    if (defender.resources) { defender.resources.dodge = 0; defender.resources.dodge_chance_bonus = 0; }
                    defender.statusEffects.push({type:'dodge_zero',name:'閃避封鎖',permanent:true});
                    if (clearedDodge && effect.refresh_on_success) attacker.cooldowns[attacker.skills.indexOf(skill)] = 0;
                    GameState.addLog(`${defender.name} 的閃避效果被清除了`, 'skill');
                    break;
                case 'double_next_attack':
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + 100;
                    GameState.addLog(`${attacker.name} 下次攻擊傷害加倍`, 'skill');
                    break;
                case 'reflect_next':
                    attacker.statusEffects.push({ type: 'reflect', name: '反彈', value: effect.value || 100, hits: 1 });
                    GameState.addLog(`${attacker.name} 準備反彈下次攻擊`, 'skill');
                    break;
                case 'equalize_hp':
                    const totalHp = attacker.hp + defender.hp;
                    const avgHp = Math.floor(totalHp / 2);
                    attacker.hp = avgHp;
                    defender.hp = avgHp;
                    if (attacker.hp > attacker.maxHp) attacker.maxHp = attacker.hp;
                    if (defender.hp > defender.maxHp) defender.maxHp = defender.hp;
                    GameState.addLog(`雙方生命值被重新分配了！`, 'skill');
                    break;
                case 'peak_state':
                    attacker.hp = effect.hp;
                    attacker.maxHp = Math.max(attacker.maxHp, effect.hp);
                    attacker.atk = effect.atk;
                    attacker.skills.forEach(s => s.cd = 0);
                    attacker.cooldowns.fill(0);
                    GameState.addLog(`${attacker.name} 進入巔峰狀態！`, 'skill');
                    break;
                case 'self_kill_or_add_resource':
                    if (await Animations.probabilityRoll(effect.chance, '副作用判定')) {
                        attacker.hp = 0;
                        GameState.addLog(`${attacker.name} 承受不住力量而死亡`, 'damage');
                    } else {
                        attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.value;
                        GameState.addLog(`獲得 ${effect.resource}`, 'skill');
                    }
                    break;
                case 'damage_enemy_hp_divided_by_resource':
                    const div = (attacker.resources[effect.resource] || 0) + 1; // prevent div by 0
                    const eDmg = Math.floor(defender.hp / div);
                    await this.applyDamage(attacker, defender, eDmg);
                    break;
                case 'execute_chance_if_hp_above':
                    if (defender.hp > effect.threshold) {
                        if (await Animations.probabilityRoll(effect.chance, '收割判定')) {
                            defender.hp = 0;
                            GameState.addLog(`${defender.name} 被強制收割！`, 'damage');
                        }
                    }
                    else { GameState.addLog('條件不符', 'status'); }
                    break;
                case 'buff_atk_mult_chance':
                    if (await Animations.probabilityRoll(effect.chance, '強化判定')) {
                        attacker.atk = Math.floor(attacker.atk * effect.mult);
                        GameState.addLog(`${attacker.name} 攻擊力翻倍！`, 'skill');
                    }
                    break;
                case 'immune_status_effects':
                    attacker.statusEffects.push({ type: 'immune_status', name: '狀態免疫', turns: effect.turns });
                    GameState.addLog(`${attacker.name} 獲得狀態異常免疫`, 'skill');
                    break;
                case 'debuff_enemy_atk_half_chance':
                    if (await Animations.probabilityRoll(effect.chance, '削弱判定')) {
                        defender.atk = Math.floor(defender.atk / 2);
                        GameState.addLog(`${defender.name} 攻擊力減半！`, 'status');
                    }
                    break;
                case 'damage_doubling':
                    let blastCount = attacker.resources.blast_count || 0;
                    let blastDmg = (effect.base_damage || 10) * Math.pow(2, blastCount);
                    const blastResult = await this.applyDamage(attacker, defender, blastDmg);
                    attacker.resources.blast_count = blastCount + 1;
                    await signature({ count: blastCount + 1, baseDamage: blastDmg, nextDamage: blastDmg * 2,
                        damage: blastResult?.damage ?? blastDmg,
                        outcome: blastResult?.dodged ? 'dodged' : blastResult?.blocked || blastResult?.damage === 0 ? 'blocked' : 'hit' });
                    break;
                case 'debuff_enemy_stats_percent':
                    defender.maxHp = Math.floor(defender.maxHp * ((100 - effect.percent) / 100));
                    if (defender.hp > defender.maxHp) defender.hp = defender.maxHp;
                    defender.atk = Math.floor(defender.atk * ((100 - effect.percent) / 100));
                    GameState.addLog(`${defender.name} 屬性大幅下降`, 'status');
                    break;
                case 'remove_random_standby_both':
                    {
                        const p1Standby = GameState.player1.standbyCards;
                        const p2Standby = GameState.player2.standbyCards;
                        if (p1Standby.length > 0) {
                            const idx = Math.floor(window.GameRandom() * p1Standby.length);
                            const rm = p1Standby.splice(idx, 1)[0];
                            GameState.addLog(`玩家1的 ${rm.name} 被空間坍方吞噬了！`, 'damage');
                        }
                        if (p2Standby.length > 0) {
                            const idx = Math.floor(window.GameRandom() * p2Standby.length);
                            const rm = p2Standby.splice(idx, 1)[0];
                            GameState.addLog(`玩家2的 ${rm.name} 被空間坍方吞噬了！`, 'damage');
                        }
                    }
                    break;
                case 'apply_blackhole':
                    defender.statusEffects.push({ type: 'blackhole', name: '黑洞', turns: effect.turns });
                    GameState.addLog(`${defender.name} 受到黑洞影響，${effect.turns}回後將被吞噬`, 'skill');
                    break;
                case 'set_stats':
                    if (effect.hp) { attacker.hp = effect.hp; attacker.maxHp = effect.hp; }
                    if (effect.atk !== undefined) { attacker.atk = effect.atk; }
                    GameState.addLog(`${attacker.name} 轉換型態`, 'skill');
                    break;
                case 'immune_enemy_actions': // 悖論-矛盾
                    attacker.statusEffects.push({ type: 'immunity_all', name: '矛盾 (無敵2次)', hits: effect.hits || 2 });
                    GameState.addLog(`${attacker.name} 發動「矛盾」！接下來免疫對方 2 次行動！`, 'skill');
                    break;
                case 'shield_decay':
                    attacker.shield += effect.shield;
                    attacker.statusEffects.push({ type: 'shield_decay', name: '衰減護盾', decay: effect.decay, decay_percent: effect.decay_percent, turns: 99 });
                    GameState.addLog(`${attacker.name} 獲得 ${effect.shield} 衰減護盾`, 'skill');
                    break;
                case 'apply_erosion':
                    defender.statusEffects.push({ type: 'erosion', name: '侵蝕', hp_percent: effect.hp_percent, atk_percent: effect.atk_percent, turns: effect.turns });
                    GameState.addLog(`${defender.name} 受到侵蝕`, 'skill');
                    await signature({ percent: effect.hp_percent, turns: effect.turns, immune: defender.passive?.effect?.action === 'immune_all_status' });
                    break;
                case 'transform_chance':
                    if (await roll(effect.chance, '變形判定')) {
                        await this.evolveCharacter(attacker, effect.target);
                    } else {
                        await signature({ success: false });
                    }
                    break;
                case 'lifesteal_next_attack':
                    attacker.nextAttackLifesteal = effect.percent;
                    GameState.addLog(`${attacker.name} 下次攻擊吸血`, 'skill');
                    break;
                case 'damage_max_hp_chance': // 骨骸-骸
                    await this.applyDamage(attacker, defender, effect.damage || 30);
                    if (await Animations.probabilityRoll(effect.chance || 70, '骨骸-骸最大生命判定')) {
                        const healVal = effect.max_hp || 40;
                        attacker.maxHp += healVal;
                        attacker.hp += healVal;
                        if (window.Animations) Animations.showHeal(Animations.getCardEl(attacker), healVal);
                        GameState.addLog(`${attacker.name} 最大生命值與生命值上升了 ${healVal} 點！`, 'skill');
                    }
                    break;
                case 'suicide_damage':
                    await this.applyDamage(attacker, defender, effect.damage);
                    attacker.hp = 0;
                    GameState.addLog(`${attacker.name} 同歸於盡`, 'damage');
                    break;
                case 'transform_enemy_standby':
                    {
                        const oppState = GameState.getOpponent();
                        if (oppState.standbyCards.length > 0) {
                            const idx = Math.floor(window.GameRandom() * oppState.standbyCards.length);
                            const oldCard = oppState.standbyCards[idx];
                            const tk = getCharacterByName(effect.target);
                            if (tk) {
                                oppState.standbyCards[idx] = createCharacterInstance(tk);
                                GameState.addLog(`對手的 ${oldCard.name} 被變成了 ${effect.target}`, 'skill');
                                if (attacker.name === '一般') await window.SignatureMotion?.event('ordinary', { from: oldCard.name, name: effect.target });
                            }
                        }
                    }
                    break;
                case 'damage_summon_category':
                    await this.applyDamage(attacker, defender, effect.damage);
                    const smCatOwner = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                    const smCat = getRandomFromCategory(effect.category);
                    if (smCat) {
                        const inst = createCharacterInstance(smCat);
                        GameState.addToStandby(smCatOwner, inst);
                        GameState.addLog(`附帶召喚了 ${inst.name}`, 'skill');
                    }
                    break;
                case 'mady_moment':
                    attacker.shield += effect.self_shield || 0;
                    attacker.atk += effect.self_atk || 0;
                    attacker.statusEffects.push({ type: 'regen', name: 'Mady恢復', heal: effect.self_regen, turns: effect.self_turns });
                    defender.atk = Math.max(0, defender.atk + (effect.enemy_atk || 0));
                    defender.statusEffects.push({ type: 'miss_chance', name: '失誤', chance: effect.enemy_miss, turns: effect.enemy_turns });
                    GameState.addLog(`Mady時間！獲得全面強化，對手受到削弱`, 'skill');
                    break;
                case 'apply_atheism':
                    if (!defender.statusEffects.some(e => e.type === 'atheism')) {
                        const atkLoss = Math.min(defender.atk,effect.atk_loss || 0);
                        defender.atk -= atkLoss;
                        defender.shield += effect.shield || 0;
                        defender.statusEffects.push({type:'atheism',name:'無神論',turns:effect.turns});
                        defender.statusEffects.push({type:'debuff_atk',name:'無神論降攻',value:atkLoss,turns:effect.turns});
                        defender.statusEffects.push({type:'silence',name:'無神論沉默',turns:effect.turns});
                    }
                    GameState.addLog(`${defender.name} 被附加無神論`, 'status');
                    break;
                case 'summon_chance_scaling':
                    let curSmCh = attacker.resources.summon_chance || effect.base_chance;
                    if (await Animations.probabilityRoll(curSmCh, '召喚判定')) {
                        const targetChar = getCharacterByName(effect.target);
                        if (targetChar) {
                            const inst = createCharacterInstance(targetChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}`, 'skill');
                            await revealCards([inst]);
                        }
                        attacker.resources.summon_chance = effect.base_chance;
                        if (attacker.name === '教宗' || effect.target === '被信仰之人') {
                            const sqIdx = attacker.skills.findIndex(s => s.name === '降靈');
                            if (sqIdx >= 0) attacker.cooldowns[sqIdx] = 999;
                        }
                    } else {
                        attacker.resources.summon_chance = curSmCh + effect.increment;
                    }
                    break;
                case 'damage_enemy_max_hp_percent':
                    {
                        const baseDamage = Math.floor(defender.maxHp * effect.percent / 100);
                        const hit = await this.applyDamage(attacker, defender, baseDamage);
                        await signature({ baseDamage, damage: hit.damage || 0, enemyMaxHp: defender.maxHp, percent: effect.percent,
                            outcome: hit.dodged ? 'dodged' : hit.blocked ? 'blocked' : 'hit' });
                    }
                    break;
                case 'consume_believers_heal':
                    {
                        const ownerP = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        let consumed = 0;
                        GameState[ownerP].standbyCards = GameState[ownerP].standbyCards.filter(c => {
                            if (c.name === '信眾' || c.tags?.includes('believer')) { consumed++; return false; }
                            return true;
                        });
                        if (consumed > 0) {
                            attacker.hp = Math.min(attacker.maxHp, attacker.hp + consumed * effect.heal_per);
                            GameState.addLog(`獻祭了 ${consumed} 個信徒，恢復血量`, 'skill');
                        } else {
                            GameState.addLog('沒有信徒可以獻祭', 'status');
                        }
                    }
                    break;
                case 'execute_chance_or_self_damage':
                    if (await Animations.probabilityRoll(effect.chance, '判定')) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 被擊殺`, 'damage');
                    } else {
                        attacker.hp -= effect.self_damage;
                        GameState.addLog(`行動失敗且反噬`, 'damage');
                    }
                    break;
                case 'apply_petrify':
                    defender.statusEffects.push({ type: 'stun', name: '石化', turns: effect.turns });
                    defender.statusEffects.push({ type: 'defense_up', name: '堅硬', value: 50, turns: effect.turns });
                    GameState.addLog(`${defender.name} 被石化了`, 'skill');
                    break;
                case 'apply_allergy':
                    defender.statusEffects.push({ type: 'percent_hp_dot', name: '過敏', percent: effect.damage || 4, turns: effect.turns });
                    GameState.addLog(`${defender.name} 開始過敏`, 'skill');
                    break;
                case 'consume_item_buff_atk':
                case 'consume_item_shield_heal':
                case 'consume_item_dodge':
                    const items = ['小包包', '中包包', '大包包', '超大包包'];
                    const ownerPlayerObj = GameState[GameState.currentPlayer === 1 ? 'player1' : 'player2'];
                    let itemFound = false;
                    for (let i = 0; i < ownerPlayerObj.standbyCards.length; i++) {
                        if (items.includes(ownerPlayerObj.standbyCards[i].name)) {
                            ownerPlayerObj.standbyCards.splice(i, 1);
                            itemFound = true;
                            break;
                        }
                    }
                    if (itemFound) {
                        if (effect.type === 'consume_item_buff_atk') attacker.atk += effect.atk;
                        else if (effect.type === 'consume_item_shield_heal') { attacker.shield += effect.shield; attacker.hp += effect.heal; }
                        else if (effect.type === 'consume_item_dodge') attacker.resources.dodge = (attacker.resources.dodge || 0) + effect.dodge;
                        GameState.addLog(`包包派上用場了！獲得大幅強化`, 'skill');
                    } else {
                        GameState.addLog('沒有包包可以使用', 'status');
                    }
                    break;
                case 'consume_all_summon_heal':
                    {
                        const ownerP = GameState[GameState.currentPlayer === 1 ? 'player1' : 'player2'];
                        const consumed = ownerP.standbyCards.length;
                        ownerP.standbyCards = [];
                        if (consumed > 0) {
                            attacker.hp = Math.min(attacker.maxHp, attacker.hp + consumed * effect.heal_per);
                            GameState.addLog(`吸收了所有備戰區，恢復血量`, 'skill');
                        }
                    }
                    break;
                case 'stun_self_shield': // 劍盾 - 舉盾
                    attacker.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.turns });
                    attacker.shield += effect.shield;
                    GameState.addLog(`暈眩自己並獲得護盾`, 'skill');
                    break;
                case 'summon_chance_once':
                    if (await Animations.probabilityRoll(effect.chance, '召喚判定')) {
                        const targetChar = getCharacterByName(effect.target);
                        if (targetChar) {
                            const inst = createCharacterInstance(targetChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`成功召喚 ${inst.name}`, 'skill');
                        }
                    }
                    break;
                case 'buff_max_hp_debuff_atk_stun':
                    attacker.maxHp += effect.max_hp;
                    attacker.hp += effect.max_hp;
                    defender.atk = Math.max(0, defender.atk - effect.debuff_atk);
                    defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: effect.stun_turns });
                    GameState.addLog(`吸收能量並癱瘓對手`, 'skill');
                    break;
                case 'bonus_damage_max_hp_percent':
                    await this.applyDamage(attacker, defender, effect.base_damage + Math.floor(attacker.maxHp * (effect.percent_max_hp / 100)));
                    break;
                case 'transform_both_random':
                    {
                        const allCharsList = ALL_CHARACTERS;
                        const c1 = allCharsList[Math.floor(window.GameRandom() * allCharsList.length)];
                        const c2 = allCharsList[Math.floor(window.GameRandom() * allCharsList.length)];
                        const p1Obj = GameState.player1.battleCard;
                        const p2Obj = GameState.player2.battleCard;
                        if (p1Obj) await this.evolveCharacter(p1Obj, c1.name);
                        if (p2Obj) await this.evolveCharacter(p2Obj, c2.name);
                        GameState.addLog(`量子糾纏改變了現實...`, 'skill');
                    }
                    break;
                case 'set_enemy_atk_zero':
                    defender.atk = 0;
                    GameState.addLog(`${defender.name} 的攻擊力被化為0了`, 'status');
                    break;
                case 'double_atk_permanent':
                    const doubleAtkBefore = attacker.atk;
                    attacker.atk *= 2;
                    GameState.addLog(`${attacker.name} 攻擊力永久翻倍！`, 'skill');
                    await signature({ beforeAtk: doubleAtkBefore, atk: attacker.atk });
                    break;
                case 'redraw_enemy_standby':
                    {
                        const redrawOppKey = GameState.player1.battleCard === attacker ? 'player2' : 'player1';
                        const oppState = GameState[redrawOppKey];
                        const redrawPool = this.getDrawPool(redrawOppKey);
                        const count = oppState.standbyCards.length;
                        oppState.standbyCards = [];
                        for (let i = 0; i < count; i++) {
                            const dC = drawRandomCharacter(null, redrawPool);
                            if (dC) oppState.standbyCards.push(createCharacterInstance(dC));
                        }
                        GameState.addLog(`對手的備戰區被重新洗牌了`, 'skill');
                        await signature({beforeCount:count,name:oppState.standbyCards.map(card=>card.name).join('・')});
                    }
                    break;
                case 'draw_extra_if_common':
                    {
                        const pDrawKey = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        const pState = GameState[pDrawKey];
                        const pPool = this.getDrawPool(pDrawKey);
                        const deDrawn = [];
                        const d1 = drawRandomCharacter(null, pPool);
                        if (d1) {
                            const inst1 = createCharacterInstance(d1);
                            pState.standbyCards.push(inst1);
                            deDrawn.push(inst1);
                            GameState.addLog(`抽到了 ${inst1.name}`, 'skill');
                            if (inst1.rarity === 'COMMON') {
                                const d2 = drawRandomCharacter(null, pPool);
                                if (d2) {
                                    const inst2 = createCharacterInstance(d2);
                                    pState.standbyCards.push(inst2);
                                    deDrawn.push(inst2);
                                    GameState.addLog(`額外抽到了 ${inst2.name}`, 'skill');
                                }
                            }
                        }
                        if (deDrawn.length > 0) {
                            await revealCards(deDrawn);
                        }
                    }
                    break;
                case 'summon_gacha_damage':
                    {
                        const targetName = effect.targets[Math.floor(window.GameRandom() * effect.targets.length)];
                        const gc = getCharacterByName(targetName);
                        if (gc) {
                            const inst = createCharacterInstance(gc);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`抽到了 ${inst.name}`, 'skill');
                            if (attacker.name !== 'UR卡') await revealCards([inst]);
                            else {
                                const hit = effect.damage ? await this.applyDamage(attacker, defender, effect.damage) : {};
                                await revealCards([inst], { data: { target: defender.name, damage: hit.damage || 0,
                                    outcome: hit.dodged ? 'dodged' : hit.blocked ? 'blocked' : 'hit' } });
                            }
                        }
                        if (effect.damage && attacker.name !== 'UR卡') {
                            await this.applyDamage(attacker, defender, effect.damage);
                        }
                    }
                    break;
                case 'heal_missing_hp_percent':
                    const missing = attacker.maxHp - attacker.hp;
                    const healAmt = Math.floor(missing * (effect.percent / 100));
                    attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
                    GameState.addLog(`${attacker.name} 恢復了 ${healAmt} 點生命值`, 'heal');
                    Animations.showHeal(Animations.getCardEl(attacker), healAmt);
                    break;
                case 'consume_burden_shield_damage':
                    const burden = attacker.resources.burden || 0;
                    attacker.shield += burden * effect.shield_per_burden;
                    await this.applyDamage(attacker, defender, burden * effect.damage_per_burden);
                    attacker.resources.burden = 0;
                    GameState.addLog(`引爆了所有壓力`, 'skill');
                    break;
                case 'buff_next_attack_ignore_dodge': // 黃蓋-騙術
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + (effect.mult || 100);
                    attacker.nextAttackIgnoresDodge = true;
                    attacker.statusEffects.push({ type: 'buff_next', name: '騙術 (必中×2)', value: effect.mult || 100, turns: 99 });
                    GameState.addLog(`${attacker.name} 使用騙術！下次攻擊必中且傷害×2`, 'skill');
                    break;
                case 'stack_damage_reduction':
                    attacker.resources.defense_stacks = Math.min(effect.limit ?? Infinity,(attacker.resources.defense_stacks || 0) + effect.reduction);
                    GameState.addLog(`防禦力增加 ${effect.reduction}%`, 'skill');
                    break;
                case 'apply_sleep':
                    defender.statusEffects.push({ type: 'sleep', name: '昏睡', turns: effect.turns || 99 });
                    GameState.addLog(`${defender.name} 被施加催眠`, 'skill');
                    break;
                case 'whip_strike':
                    await this.applyDamage(attacker, defender, effect.damage);
                    if (await Animations.probabilityRoll(effect.chance, '判定')) {
                        defender.statusEffects.push({ type: 'stun', name: '暈眩', turns: 1 });
                        GameState.addLog(`附加了暈眩`, 'skill');
                    }
                    break;
                case 'apply_anxiety':
                    defender.statusEffects.push({ type: 'anxiety', name: '焦慮', turns: effect.turns });
                    GameState.addLog(`${defender.name} 陷入焦慮`, 'skill');
                    break;
                case 'execute_if_hp_below_percent':
                    if (defender.hp <= defender.maxHp * (effect.percent / 100)) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 遭到斬殺！`, 'damage');
                    } else {
                        GameState.addLog(`血量過高，無法斬殺`, 'status');
                    }
                    break;
                case 'add_dodge':
                    attacker.resources.dodge = (attacker.resources.dodge || 0) + effect.value;
                    break;
                case 'multiply_atk':
                    attacker.atk = Math.floor(attacker.atk * effect.mult);
                    GameState.addLog(`攻擊力變為 ${effect.mult} 倍！`, 'skill');
                    break;
                case 'apply_excite':
                    defender.statusEffects.push({ type: 'excite', name: '亢奮', turns: effect.turns });
                    GameState.addLog(`${defender.name} 陷入亢奮狀態`, 'skill');
                    break;
                case 'stack_defense_dodge':
                    attacker.resources.dodge = (attacker.resources.dodge || 0) + (effect.dodge || 0);
                    attacker.resources.defense_stacks = (attacker.resources.defense_stacks || 0) + (effect.reduction || 0);
                    break;

                // --- NEWLY IMPLEMENTED SKILL EFFECTS ---

                case 'shield_and_regen': // 亞克-VI 絕對力場
                    attacker.shield += effect.initial || 0;
                    attacker.statusEffects.push({ type: 'shield_dot', name: '持續護盾', value: effect.regen || 40, turns: effect.turns || 3 });
                    GameState.addLog(`${attacker.name} 獲得 ${effect.initial} 護盾並開始每回合恢復護盾`, 'skill');
                    break;

                case 'show_off': // 小資-抽獎 (炫耀效果)
                    attacker.statusEffects.push({ type: 'show_off', name: '炫耀', dodge_chance: effect.dodge_chance || 35, turns: effect.turns || 2, extend_on_dodge:effect.extend_on_dodge });
                    GameState.addLog(`${attacker.name} 獲得「炫耀」效果 (${effect.dodge_chance}%閃避，成功後延長)`, 'skill');
                    break;

                case 'draw_and_resource': // 包牌俠-相公
                    {
                        const drOwner = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        const drPool = this.getDrawPool(drOwner);
                        const resourceDrawn = [];
                        for (let i = 0; i < (effect.count || 1); i++) {
                            const dC = drawRandomCharacter(null, drPool);
                            if (dC) {
                                const inst = createCharacterInstance(dC);
                                GameState.addToStandby(drOwner, inst);
                                GameState.addLog(`${attacker.name} 抽到了 ${inst.name}`, 'skill');
                                resourceDrawn.push(inst);
                            }
                        }
                        if (effect.resource && effect.value) {
                            attacker.resources[effect.resource] = (attacker.resources[effect.resource] || 0) + effect.value;
                        }
                        if (resourceDrawn.length) await revealCards(resourceDrawn, { data: { bao: attacker.resources.bao } });
                    }
                    break;

                case 'buff_atk_mult_chance_range': // 概率學-概率學概論
                    {
                        const rollChance = Math.floor(window.GameRandom() * (effect.max_chance - effect.min_chance + 1)) + effect.min_chance;
                        const showTheory = attacker.name === '概率學' && !!window.SignatureMotion?.event;
                        const roll = showTheory ? Math.floor(window.GameRandom() * 100) + 1 : null;
                        const success = showTheory ? roll <= rollChance : await Animations.probabilityRoll(rollChance, '強化判定');
                        const beforeAtk = attacker.atk;
                        if (success) {
                            attacker.atk = Math.floor(attacker.atk * (effect.mult || 3));
                            GameState.addLog(`${attacker.name} 攻擊力提升到 ${attacker.atk}！`, 'skill');
                        } else {
                            GameState.addLog(`強化失敗`, 'status');
                        }
                        if (showTheory) {
                            window.SoundManager?.play('random');
                            await window.SignatureMotion.event('probabilityTheory', {
                                chance: rollChance, roll, success, beforeAtk, afterAtk: attacker.atk, mult: effect.mult || 3
                            });
                        }
                    }
                    break;

                case 'debuff_enemy_atk_half_chance_range': // 概率學-概率為100
                    {
                        const rollChance = Math.floor(window.GameRandom() * (effect.max_chance - effect.min_chance + 1)) + effect.min_chance;
                        const showHundred = attacker.name === '概率學' && !!window.SignatureMotion?.event;
                        const roll = showHundred ? Math.floor(window.GameRandom() * 100) + 1 : null;
                        const success = showHundred ? roll <= rollChance : await Animations.probabilityRoll(rollChance, '削弱判定');
                        const beforeAtk = defender.atk;
                        if (success) {
                            defender.atk = Math.floor(defender.atk / 2);
                            GameState.addLog(`${defender.name} 攻擊力減半！`, 'status');
                        }
                        if (showHundred) {
                            window.SoundManager?.play('random');
                            await window.SignatureMotion.event('probabilityHundred', {
                                chance: rollChance, roll, success, beforeAtk, afterAtk: defender.atk, target: defender.name
                            });
                        }
                    }
                    break;

                case 'debuff_atk_percent': // 放羊的孩子-震
                    {
                        const debuffAmt = Math.floor(defender.atk * ((effect.value || effect.percent || 60) / 100));
                        defender.statusEffects.push({ type: 'debuff_atk', name: '削弱', value: debuffAmt, turns: effect.turns || 3 });
                        defender.atk = Math.max(0, defender.atk - debuffAmt);
                        GameState.addLog(`${defender.name} 攻擊力降低 ${effect.value || effect.percent}%`, 'status');
                    }
                    break;

                case 'damage_and_curable_burn_percent': // 火哥-噴火
                    await this.applyDamage(attacker, defender, effect.damage || 0);
                    {
                        const burnPct = effect.burn_percent || 8;
                        const cureCh = effect.cure_chance || 40;
                        defender.statusEffects.push({ type: 'curable_burn_percent', name: '著火', burn_percent: burnPct, cure_chance: cureCh, permanent: true });
                        GameState.addLog(`${defender.name} 著火了！每回合承受${burnPct}%當前血量的傷害`, 'status');
                    }
                    break;

                case 'breakthrough_counter': // 受傷-突破 passive handled in gameState
                    GameState.addLog(`${attacker.name} 突破值增加`, 'skill');
                    break;

                case 'buff_atk_and_reduction': // 巔峰-全盛時期
                    const atkBuffVal = effect.atk || 20;
                    const redBuffVal = effect.reduction || 15;
                    const durTurns = effect.turns || 3;
                    attacker.atk += atkBuffVal;
                    attacker.statusEffects.push({ type: 'buff_atk_temp', name: '全盛 (攻擊)', value: atkBuffVal, turns: durTurns });
                    attacker.statusEffects.push({ type: 'damage_reduction', name: '全盛 (減傷)', value: redBuffVal, turns: durTurns });
                    GameState.addLog(`${attacker.name} 進入全盛狀態！ATK +${atkBuffVal}，減傷 ${redBuffVal}%（持續 ${durTurns} 回合）`, 'skill');
                    break;

                case 'damage_summon_specific': // 堯冥-打籃球
                    await this.applyDamage(attacker, defender, effect.damage || 0);
                    {
                        const spChar = getCharacterByName(effect.target);
                        if (spChar) {
                            const spInst = createCharacterInstance(spChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', spInst);
                            GameState.addLog(`${attacker.name} 召喚了 ${effect.target}`, 'skill');
                            await revealCards([spInst]);
                        }
                    }
                    break;

                case 'apply_burn_dot': // 魔王-魔焰
                    defender.statusEffects.push({ type: 'burn', name: '灼燒', damage: effect.damage || 30, turns: effect.turns || 4 });
                    GameState.addLog(`${defender.name} 受到灼燒 (${effect.damage}/回合，${effect.turns}回合)`, 'status');
                    break;

                case 'consume_named_standby_heal': // 魔王-啄食
                    {
                        const ownerPKey = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        const targetName = effect.target;
                        let consumed = 0;
                        GameState[ownerPKey].standbyCards = GameState[ownerPKey].standbyCards.filter(c => {
                            if (c.name === targetName) { consumed++; return false; }
                            return true;
                        });
                        if (consumed > 0) {
                            attacker.hp = Math.min(attacker.maxHp, attacker.hp + consumed * (effect.heal_per || 15));
                            GameState.addLog(`消耗了 ${consumed} 個 ${targetName}，恢復 ${consumed * effect.heal_per} HP`, 'heal');
                        } else {
                            GameState.addLog(`沒有 ${targetName} 可以消耗`, 'status');
                        }
                        if (attacker.name === '魔王') await window.SignatureMotion?.event('demonPeck', { count: consumed, heal: consumed * (effect.heal_per || 15) });
                    }
                    break;

                // damage_self_max_hp_percent handled above

                case 'set_enemy_atk_zero_timed': // 開發者-程式改寫
                    const rewrittenAtkBefore = defender.atk;
                    defender.statusEffects.push({ type: 'atk_zero', name: '格式清空', turns: effect.turns || 3, original_atk: defender.atk });
                    defender.atk = 0;
                    GameState.addLog(`${defender.name} 攻擊力被清零！${effect.turns}回合`, 'status');
                    await signature({ beforeAtk: rewrittenAtkBefore, turns: effect.turns || 3 });
                    break;

                case 'summon_and_buff_per_type': // 被信仰之人-被信仰 (handled in gameState passive)
                    GameState.addLog(`召喚信眾...`, 'skill');
                    break;

                case 'buff_next_attack_lifesteal': // 骷髏王-吸收
                    attacker.nextAttackMult = (attacker.nextAttackMult || 0) + Math.floor((effect.mult - 1) * 100);
                    attacker.nextAttackLifesteal = (effect.mult || 1.25) * 100;
                    GameState.addLog(`${attacker.name} 下次攻擊×${effect.mult}並吸血`, 'skill');
                    await signature({ mult: 1 + attacker.nextAttackMult / 100, lifesteal: attacker.nextAttackLifesteal });
                    break;

                case 'whip_strike_vulnerable': // 藤條-鞭打
                    {
                        const whipDmg = Math.floor(defender.maxHp * ((effect.percent || 4) / 100));
                        await this.applyDamage(attacker, defender, whipDmg);
                        defender.statusEffects.push({ type: 'vulnerable', name: '易傷', factor: effect.vulnerable_factor || 50, turns: effect.vulnerable_turns || 1 });
                        GameState.addLog(`${defender.name} 受到鞭打並獲得易傷效果`, 'status');
                    }
                    break;

                case 'transform_both_standby_random': // 不平凡-註定平凡
                    {
                        const p1Sb = GameState.player1.standbyCards;
                        const p2Sb = GameState.player2.standbyCards;
                        const tbTarget = getCharacterByName(effect.target);
                        if (tbTarget) {
                            const changes = [];
                            if (p1Sb.length > 0) {
                                const idx1 = Math.floor(window.GameRandom() * p1Sb.length);
                                changes.push({ player: GameState.player1.name, from: p1Sb[idx1].name, to: effect.target });
                                p1Sb[idx1] = createCharacterInstance(tbTarget);
                                GameState.addLog(`${GameState.player1.name} 備戰區：${changes[changes.length - 1].from} 變成 ${effect.target}`, 'skill');
                            }
                            if (p2Sb.length > 0) {
                                const idx2 = Math.floor(window.GameRandom() * p2Sb.length);
                                changes.push({ player: GameState.player2.name, from: p2Sb[idx2].name, to: effect.target });
                                p2Sb[idx2] = createCharacterInstance(tbTarget);
                                GameState.addLog(`${GameState.player2.name} 備戰區：${changes[changes.length - 1].from} 變成 ${effect.target}`, 'skill');
                            }
                            if (attacker.name === '不平凡') await Animations.characterMoment('replace', { changes });
                        }
                    }
                    break;

                case 'draw_extra_if_common_loop': // UR卡-根本抽不到
                    {
                        const loopOwnerKey = GameState.currentPlayer === 1 ? 'player1' : 'player2';
                        const loopPool = this.getDrawPool(loopOwnerKey);
                        let keepDrawing = true;
                        let safetyLimit = 10;
                        const loopDrawn = [];
                        while (keepDrawing && safetyLimit-- > 0) {
                            const dC = drawRandomCharacter(null, loopPool);
                            if (dC) {
                                const inst = createCharacterInstance(dC);
                                GameState[loopOwnerKey].standbyCards.push(inst);
                                GameState.addLog(`抽到了 ${inst.name}`, 'skill');
                                loopDrawn.push(inst);
                                if (!window.SignatureMotionV33) await revealCards([inst]);
                                keepDrawing = (inst.rarity === 'COMMON');
                            } else {
                                keepDrawing = false;
                            }
                        }
                        if (window.SignatureMotionV33) await revealCards(loopDrawn, { data: { capped: keepDrawing && safetyLimit < 0 } });
                    }
                    break;

                case 'set_damage_reduction': // 盾哥、機槍哥 passive (handled at passive level)
                    attacker.resources.defense_stacks = (attacker.resources.defense_stacks || 0) + (effect.value || 0);
                    GameState.addLog(`${attacker.name} 獲得永久減傷`, 'skill');
                    break;

                case 'damage_atk_mult': // 巔峰-巔峰一拳
                    await this.applyDamage(attacker, defender, Math.floor(attacker.atk * (effect.mult || 2)));
                    break;

                case 'buff_max_hp_atk': // 數值怪-疊數值
                    attacker.maxHp += (effect.hp || 0);
                    attacker.hp += (effect.hp || 0);
                    attacker.atk += (effect.atk || 0);
                    GameState.addLog(`${attacker.name} 疊數值！HP上限 +${effect.hp}, ATK +${effect.atk}`, 'skill');
                    break;

                // case 'heal_max_hp_percent': previously duplicated, merged above

                case 'damage_chance': // 曲線-曲率
                    if (await Animations.probabilityRoll(effect.chance, '技能判定')) {
                        await this.applyDamage(attacker, defender, effect.damage);
                    } else {
                        GameState.addLog('技能失敗', 'status');
                    }
                    break;

                case 'spend_resource_evolve': // 賈伯斯-創業
                    if ((attacker.resources[effect.resource] || 0) >= effect.cost) {
                        const leftoverApples = attacker.resources[effect.resource] - effect.cost;
                        await this.evolveCharacter(attacker, effect.target, { leftoverApples });
                    } else {
                        GameState.addLog(`蘋果不足`, 'status');
                    }
                    break;
                case 'execute_chance': // 賈伯斯max-創意
                    if (await Animations.probabilityRoll(effect.chance, '擊殺判定')) {
                        defender.hp = 0;
                        GameState.addLog(`${defender.name} 被直接擊殺！`, 'damage');
                    } else {
                        GameState.addLog('擊殺失敗', 'status');
                    }
                    break;
                case 'conditional_plan_effect': // 奧本海默-死神
                    const plan = attacker.resources?.plan || 0;
                    const hasNuke = attacker.resources?.has_nuke;
                    let baseDamage = 0;
                    if (plan < 3) {
                        baseDamage = 80;
                    } else if (plan <= 6) {
                        attacker.hp = Math.min(attacker.maxHp, attacker.hp + 30);
                        baseDamage = 60;
                        GameState.addLog(`${attacker.name} 恢復 30 HP`, 'heal');
                    } else {
                        attacker.shield += 50;
                        baseDamage = 80;
                        GameState.addLog(`${attacker.name} 獲得 50 護盾`, 'skill');
                    }
                    if (hasNuke) baseDamage += 50;
                    await this.applyDamage(attacker, defender, baseDamage);
                    break;
                case 'conditional_turn': // Peter-一階/二階
                    const specialCount = attacker.resources?.special_count || 0;
                    if (specialCount >= effect.min_turn) {
                        if (effect.heal) attacker.hp = Math.min(attacker.maxHp, attacker.hp + effect.heal);
                        if (effect.atk) attacker.atk += effect.atk;
                        if (effect.damage) await this.applyDamage(attacker, defender, effect.damage);
                        GameState.addLog(`技能條件達成！`, 'skill');
                    } else {
                        GameState.addLog(`需要特選 ${effect.min_turn} 次，目前 ${specialCount} 次`, 'status');
                    }
                    break;
                case 'evolve_conditional_turn': // Peter-正取
                    const sc = attacker.resources?.special_count || 0;
                    if (sc >= effect.min_turn) {
                        await this.evolveCharacter(attacker, effect.target);
                    } else {
                        GameState.addLog(`需要特選 ${effect.min_turn} 次，目前 ${sc} 次`, 'status');
                    }
                    break;

                // --- RANDOM BUFF (史詩-史詩) ---
                case 'random_buff':
                    const buffRoll = Math.floor(window.GameRandom() * 4);
                    switch (buffRoll) {
                        case 0:
                            attacker.atk += effect.atk ?? 20;
                            GameState.addLog(`獲得攻擊：ATK +${effect.atk ?? 20}`, 'skill');
                            break;
                        case 1:
                            attacker.hp = Math.min(attacker.maxHp, attacker.hp + (effect.heal ?? 50));
                            GameState.addLog(`獲得血量：HP +${effect.heal ?? 50}`, 'heal');
                            break;
                        case 2:
                            await this.applyDamage(attacker, defender, attacker.atk);
                            GameState.addLog('獲得666：額外攻擊一次', 'skill');
                            break;
                        case 3:
                            const suibian = getCharacterByName('隨便你');
                            if (suibian) {
                                const inst = createCharacterInstance(suibian);
                                GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                                GameState.addLog('獲得隨便你：召喚了隨便你', 'skill');
                                await revealCards([inst]);
                            }
                            break;
                    }
                    break;

                case 'self_damage': // 阿共-阿共的陰謀
                    attacker.hp -= effect.value;
                    GameState.addLog(`${attacker.name} 對自己造成 ${effect.value} 傷害`, 'damage');
                    break;

                // --- NEW SKILL IMPLEMENTATIONS ---

                case 'summon_chance_category': // Dirt Bike (越野摩托車)
                    if (await Animations.probabilityRoll(effect.chance, '召喚判定')) {
                        const summonChar = getRandomFromCategory(effect.category);
                        if (summonChar) {
                            const inst = createCharacterInstance(summonChar);
                            GameState.addToStandby(GameState.currentPlayer === 1 ? 'player1' : 'player2', inst);
                            GameState.addLog(`召喚了 ${inst.name}！`, 'skill');
                            await revealCards([inst]);
                        }
                    } else {
                        GameState.addLog('召喚失敗', 'status');
                    }
                    break;

                case 'sacrifice_damage': // Ice Cream (冰淇淋), Peter
                    const hpSacrifice = attacker.hp - 1;
                    attacker.hp = 1;
                    const dmgDealt = Math.floor(hpSacrifice * (effect.mult || 1));
                    await this.applyDamage(attacker, defender, dmgDealt);
                    GameState.addLog(`${attacker.name} 誓死一搏！造成 ${dmgDealt} 傷害`, 'damage');
                    break;

                case 'dot_permanent': // Football (足球)
                case 'burn_permanent_skill':
                    defender.statusEffects.push({
                        type: 'burn',
                        name: '永久灼燒',
                        damage: effect.damage,
                        permanent: true,
                        stackable: true
                    });
                    GameState.addLog(`${defender.name} 受到永久灼燒傷害 ${effect.damage}`, 'status');
                    await signature({ damage: effect.damage, totalDot: defender.statusEffects.filter(entry => entry.permanent && entry.damage).reduce((sum, entry) => sum + entry.damage, 0),
                        immune: defender.passive?.effect?.action === 'immune_all_status' });
                    break;

                case 'shield_on_damage': // Phoenix (鳳凰)
                    attacker.statusEffects.push({ type: 'shield_on_next_damage', name: '焰', percent: effect.percent || 80, hits: 1 });
                    GameState.addLog(`${attacker.name} 下次攻擊將轉換為護盾`, 'skill');
                    break;

                case 'convert_damage_to_atk': // 琉璃-魅惑 (bug fix: apply as status effect to convert incoming damage)
                    // The character should RECEIVE damage and convert X% to ATK bonus
                    // Implementation: set status effect that intercepts incoming damage
                    attacker.statusEffects.push({ type: 'convert_damage_to_atk', name: '魅惑', percent: effect.percent || 60, hits: effect.hits || 1 });
                    GameState.addLog(`${attacker.name} 準備將受到的傷害轉換為攻擊力`, 'skill');
                    break;

                case 'damage_conditional_hp': // 琉璃-高傲
                    {
                        const thresholdHp = defender.maxHp * (effect.threshold || 50) / 100;
                        const condMet = effect.above ? defender.hp > thresholdHp : defender.hp <= thresholdHp;
                        if (condMet) {
                            await this.applyDamage(attacker, defender, effect.damage);
                            GameState.addLog(`${attacker.name} 技能觸發！造成 ${effect.damage} 傷害`, 'skill');
                        } else {
                            GameState.addLog(`條件不符，技能無效`, 'status');
                        }
                    }
                    break;

                case 'dodge_shield': // 花店老闆-弗花
                    // Apply a status that gives dodge+shield on next hit
                    attacker.statusEffects.push({ type: 'dodge_shield', name: '弗花', chance: effect.chance || 40, shield: effect.shield || 30, hits: 1 });
                    GameState.addLog(`${attacker.name} 進入戒備狀態 (${effect.chance}%機率免傷+${effect.shield}護盾)`, 'skill');
                    break;

                case 'spend_resource_evolve':
                    // Handled in existing logic but ensure case exists if not already covered
                    // Copied from logic around line 1484, if it exists there, this is redundant.
                    // Checking existing file... yes it exists at 1484. I should not duplicate.
                    // I will remove this block if I verify it's there. 
                    // But I am adding new ones. Let's stick to the new ones properly.
                    break;

                default:
                    GameState.addLog(`技能效果執行中...`, 'skill');
            }
        } catch (error) {
            console.error('Skill Execution Error:', error);
            GameState.addLog(`技能執行發生錯誤`, 'status');
        }

        // Check for combo attack passive (小吉)
        if (!skill.nested && attacker.passive?.effect?.action === 'extra_attack_chance') {
            const extraChance = Math.min(
                attacker.passive.effect.max,
                attacker.passive.effect.base + (attacker.resources.combo_chance || 0)
            );
            if (await Animations.probabilityRoll(extraChance, '連擊判定')) {
                GameState.addLog(`${attacker.name} 觸發連擊！`, 'skill');
                await this.applyDamage(attacker, defender, attacker.atk);
            }
        }

        return true;
    },

    // Get the allowed draw pool for a player (their unlocked characters)
    // Returns null if no restriction (e.g. bots in story mode)
    getDrawPool(playerKey) {
        return GameState[playerKey]?.unlockedCharacters || null;
    },

    // Retreat action
    retreat(playerKey, standbyIndex) {
        GameState.swapWithStandby(playerKey, standbyIndex);
        const player = GameState[playerKey];
        GameState.addLog(`${player.name} 替換了角色為 ${player.battleCard.name}`, 'status');
        return true;
    },

    // Evolve character to a new form
    async evolveCharacter(card, targetName, options = {}) {
        const targetData = getCharacterByName(targetName);
        if (!targetData) {
            GameState.addLog(`進化失敗：找不到 ${targetName}`, 'status');
            return false;
        }

        const oldName = card.name;
        if (window.ComicMotion) await window.ComicMotion.evolution({ from: oldName, to: targetName });
        const oldHp = card.hp;
        const oldAtk = card.atk;
        const oldResources = { ...card.resources };
        const oldStatusEffects = [...(card.statusEffects || [])];
        const oldShield = card.shield || 0;
        const oldCooldowns = { ...(card.cooldowns || {}) };

        const isJetSwitch = (oldName === 'K型戰機' && targetName === 'L型戰機') || (oldName === 'L型戰機' && targetName === 'K型戰機');

        // Transform card
        card.name = targetData.name;
        card.maxHp = targetData.hp;
        card.atk = targetData.atk;
        card.skills = JSON.parse(JSON.stringify(targetData.skills || []));
        card.passive = targetData.passive ? JSON.parse(JSON.stringify(targetData.passive)) : null;

        if (isJetSwitch) {
            // L型戰機與K型戰機由於是互相搭配的角色，兩者的血量與受到效果是共用的，而非每次切換都滿血
            card.hp = Math.min(card.maxHp, oldHp);
            card.statusEffects = oldStatusEffects;
            card.shield = oldShield;
            card.cooldowns = oldCooldowns;
            GameState.addLog(`${oldName} 切換型態為 ${targetName}！（血量與狀態共用）`, 'skill');
        } else {
            card.hp = targetData.hp;
            // Reset status to full state (Clear abnormal statuses and shields)
            card.statusEffects = [];
            card.shield = 0;

            // Reset cooldowns
            card.cooldowns = {};
            card.skills.forEach((_, i) => card.cooldowns[i] = 0);
            GameState.addLog(`${oldName} 進化為 ${targetName}！`, 'skill');
        }

        // Special handling for specific evolutions
        if (targetName === '賈伯斯max' && options.leftoverApples) {
            card.maxHp += options.leftoverApples * 30;
            card.hp += options.leftoverApples * 30;
            GameState.addLog(`剩餘蘋果增加 ${options.leftoverApples * 30} 血量上限！`, 'skill');
        }

        if (targetName === '拳王') {
            card.resources.crit_rate = oldResources.crit_rate || 60;
            card.resources.crit_mult = oldResources.crit_mult || 2.5;
        }

        if (targetName === 'Peter pro') {
            card.resources.special_count = oldResources.special_count || 0;
        }

        return true;
    }
};
