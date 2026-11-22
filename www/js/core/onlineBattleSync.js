// The player who performed a turn sends its resolved state. Replaying the action
// on the other device is only for the animation; this snapshot is authoritative.
const OnlineBattleSync = {
    capture(game, rng, revision) {
        const player = key => {
            const { allCards, ...battleFields } = game[key];
            return JSON.parse(JSON.stringify(battleFields));
        };
        return {
            revision,
            turnCount: game.turnCount,
            currentPlayer: game.currentPlayer,
            firstPlayer: game.firstPlayer,
            phase: game.phase,
            winner: game.winner,
            rngSeed: rng?.seed ?? null,
            didSwapOrDie: JSON.parse(JSON.stringify(game.didSwapOrDie || {})),
            battleLog: JSON.parse(JSON.stringify(game.battleLog || [])),
            player1: player('player1'),
            player2: player('player2')
        };
    },

    apply(game, rng, snapshot, currentRevision) {
        if (!snapshot || !Number.isSafeInteger(snapshot.revision) || snapshot.revision <= currentRevision ||
            !Number.isSafeInteger(snapshot.turnCount) || ![1, 2].includes(snapshot.currentPlayer) ||
            ![1, 2].includes(snapshot.firstPlayer) ||
            !['battle', 'game_over'].includes(snapshot.phase) ||
            !snapshot.player1 || !snapshot.player2 ||
            !Array.isArray(snapshot.player1.standbyCards) || !Array.isArray(snapshot.player2.standbyCards) ||
            !Array.isArray(snapshot.battleLog)) return false;

        for (const key of ['player1', 'player2']) {
            const target = game[key];
            for (const field of Object.keys(target)) {
                if (field !== 'allCards') delete target[field];
            }
            Object.assign(target, JSON.parse(JSON.stringify(snapshot[key])));
        }
        game.turnCount = snapshot.turnCount;
        game.currentPlayer = snapshot.currentPlayer;
        game.firstPlayer = snapshot.firstPlayer;
        game.phase = snapshot.phase;
        game.winner = snapshot.winner;
        game.didSwapOrDie = JSON.parse(JSON.stringify(snapshot.didSwapOrDie || {}));
        game.battleLog = JSON.parse(JSON.stringify(snapshot.battleLog));
        if (rng && Number.isFinite(snapshot.rngSeed)) rng.seed = snapshot.rngSeed;
        return true;
    }
};

window.OnlineBattleSync = OnlineBattleSync;
