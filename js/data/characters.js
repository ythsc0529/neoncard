// ========== NEON CARD GAME - CHARACTER DATABASE MASTER ==========
// Loads and combines all character parts

// Combine all character arrays
const ALL_CHARACTERS = [
    ...CHARACTERS_PART1,
    ...CHARACTERS_PART2,
    ...CHARACTERS_PART3,
    ...CHARACTERS_PART4,
    ...CHARACTERS_PART5,
    ...CHARACTERS_PART6
];

// Create lookup maps
const CHARACTER_BY_ID = {};
const CHARACTER_BY_NAME = {};
// Old saved collections/decks continue to resolve to the same stable character IDs.
const CHARACTER_NAME_ALIASES = {
    '奧沙利文':'奧沙利文字', '科比布萊恩特':'牢大', '小米':'小米酒',
    '變身茄子':'變變變', '轟狼':'孤狼', '老黑':'放羊的孩子', '綠褲子':'瘋伊',
    '勾造的小麥':'小麥', '勞賽':'烙賽', '傳奇肘擊王':'喇叭詹',
    '老太':'改造人', '監獄王子':'獨眼人', '托你使坦克':'m1a2T', '煌園':'會跟斯'
};

function canonicalCharacterName(name) {
    return CHARACTER_NAME_ALIASES[name] || name;
}

function normalizeCharacterProfile(profile) {
    if (!profile) return profile;
    if (Array.isArray(profile.unlockedCharacters)) profile.unlockedCharacters = [...new Set(profile.unlockedCharacters.map(canonicalCharacterName))];
    return profile;
}

ALL_CHARACTERS.forEach(char => {
    CHARACTER_BY_ID[char.id] = char;
    CHARACTER_BY_NAME[char.name] = char;
});

// Get characters by rarity (excluding SPECIAL which can only be summoned)
function getDrawableCharacters() {
    return ALL_CHARACTERS.filter(c => c.rarity !== 'SPECIAL');
}

// Draw a random character based on rarity probabilities
function drawRandomCharacter(targetRarity = null, allowedPool = null) {
    let rarity = targetRarity;

    if (!rarity) {
        const roll = window.GameRandom() * 100;
        if (roll < 5) rarity = 'MYTHIC';           // 5%
        else if (roll < 17) rarity = 'LEGENDARY';  // 12%
        else if (roll < 35) rarity = 'EPIC';       // 18%
        else if (roll < 60) rarity = 'RARE';       // 25%
        else rarity = 'COMMON';                     // 40%
    }

    let candidates = getDrawableCharacters();
    if (allowedPool) {
        candidates = candidates.filter(c => allowedPool.some(name => canonicalCharacterName(name) === c.name));
    }

    let rarityCandidates = candidates.filter(c => c.rarity === rarity);
    
    if (rarityCandidates.length === 0) {
        // Fallback to lower rarity if no characters of that rarity in the pool
        const fallbackRarities = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];
        for (const r of fallbackRarities) {
            rarityCandidates = candidates.filter(c => c.rarity === r);
            if (rarityCandidates.length > 0) break;
        }
    }
    
    if (rarityCandidates.length === 0) {
        // Absolute fallback if pool is completely broken/empty
        const commons = getDrawableCharacters().filter(c => c.rarity === 'COMMON');
        return commons[Math.floor(window.GameRandom() * commons.length)];
    }
    
    return rarityCandidates[Math.floor(window.GameRandom() * rarityCandidates.length)];
}

// Get a specific character by name
function getCharacterByName(name) {
    return CHARACTER_BY_NAME[canonicalCharacterName(name)] || null;
}

// Get characters by category/tag
function getCharactersByTag(tag) {
    return ALL_CHARACTERS.filter(c => c.tags && c.tags.includes(tag));
}

// Categories
const BALLS = ['籃球', '足球', '排球', '羽球', '高爾夫球', '撞球'];
const PLANETS = ['冥王星', '水星', '金星', '地球', '火星', '木星', '土星', '天王星', '海王星', '北極星', '太陽'];
const TEAS = ['梅子綠茶', '檸檬紅茶', '水果茶', '台茶18號', '多多綠茶', '烏龍茶', '採茶員'];
const MOTORCYCLES = ['越野摩托車', '重型摩托車', '水上摩托車', '狗狗肉摩托車'];
const VEHICLES = ['捷運', '火箭', '輪胎', '單車', '火車', '越野摩托車', '重型摩托車', '水上摩托車', '狗狗肉摩托車', '高鐵', 'm1a2T', '虎式坦克', 'K型戰機', '超級坦克'];

function getRandomFromCategory(category, rarity = null) {
    let list;
    switch (category) {
        case 'ball': list = BALLS; break;
        case 'planet': list = PLANETS; break;
        case 'tea': list = TEAS; break;
        case 'motorcycle': list = MOTORCYCLES; break;
        case 'vehicle': list = VEHICLES; break;
        default:
            const tagged = getCharactersByTag(category);
            if (tagged.length > 0) {
                return tagged[Math.floor(window.GameRandom() * tagged.length)];
            }
            return null;
    }
    if (rarity) list = list.filter(name => getCharacterByName(name)?.rarity === rarity);
    const name = list[Math.floor(window.GameRandom() * list.length)];
    return getCharacterByName(name);
}

// Create a character instance (with resolved random stats)
function createCharacterInstance(character) {
    const instance = JSON.parse(JSON.stringify(character));

    // Resolve random HP
    if (typeof instance.hp === 'object') {
        instance.hp = Math.floor(window.GameRandom() * (instance.hp.max - instance.hp.min + 1)) + instance.hp.min;
    }
    instance.maxHp = instance.hp;

    // Resolve random ATK
    if (typeof instance.atk === 'object') {
        instance.baseAtkMin = instance.atk.min;
        instance.baseAtkMax = instance.atk.max;
        instance.atk = Math.floor(window.GameRandom() * (instance.atk.max - instance.atk.min + 1)) + instance.atk.min;
    }
    instance.baseAtk = instance.atk;

    // Initialize cooldowns
    instance.cooldowns = {};
    if (instance.skills) {
        instance.skills.forEach((skill, idx) => {
            instance.cooldowns[idx] = 0;
        });
    }

    // Initialize resources if any
    if (!instance.resources) instance.resources = {};
    if (instance.attackResource) {
        instance.atk = (instance.resources[instance.attackResource.resource] || 0) * instance.attackResource.mult;
        instance.baseAtk = instance.atk;
    }

    // Initial passive initializations (like Genius Boy's initial_dodge or Shield Bro's defense stacks)
    if (instance.passive && instance.passive.effect) {
        const pEff = instance.passive.effect;
        if (pEff.initial_dodge !== undefined) {
            instance.resources.dodge = pEff.initial_dodge;
            instance.resources.dodge_inited = true;
        }
        if (pEff.action === 'set_damage_reduction') {
            instance.resources.defense_stacks = (instance.resources.defense_stacks || 0) + (pEff.value || 0);
        }
        if (pEff.action === 'tower_shield_player_passive') {
            instance.resources.dodge = pEff.initial_dodge || 10;
            instance.resources.dodge_inited = true;
        }
    }

    // Status effects
    instance.statusEffects = [];
    instance.shield = 0;
    instance.buffs = [];
    instance.debuffs = [];

    // Tracking
    instance.deathCount = 0;
    instance.hasAttacked = false;

    return instance;
}

// Rarity display helpers
function getRarityClass(rarity) {
    switch (rarity) {
        case 'COMMON': return 'rarity-common';
        case 'RARE': return 'rarity-rare';
        case 'EPIC': return 'rarity-epic';
        case 'LEGENDARY': return 'rarity-legendary';
        case 'MYTHIC': return 'rarity-mythic';
        case 'SPECIAL': return 'rarity-special';
        default: return '';
    }
}

function getRarityName(rarity) {
    return RARITY[rarity]?.name || rarity;
}

console.log(`Neon Card Game: Loaded ${ALL_CHARACTERS.length} characters`);
