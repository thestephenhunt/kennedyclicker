import { j } from '@/jinaga-config';
import { computeKennedyState, KennedyState } from '@/utils/ticTacToe';
import { Game, model, Click, PlayerName, Playground, Player } from '@model/model';
import { Jinaga } from 'jinaga';
import { useSpecification } from 'jinaga-react';

// Type for the game projection returned by gameSpec
type GameProjection = {
    gameId: string;
    game: Game;
    opponentPlayerId: string;
    opponentNames: string[];
    challengerPlayerId: string;
    challengerNames: string[];
    challengerStarts: boolean;
};

export type PlayerRole = '1' | '2' | 'observer';
export type GameResult = 'won' | 'lost' | 'drawn' | 'ongoing' | 'completed';

export interface GameData {
    game: Game;
    gameId: string;
    challengerName: string | null;
    opponentName: string | null;
    challengerStarts: boolean;
    currentPlayerRole: PlayerRole;
    //isCurrentPlayerTurn: boolean;
    // gameResult: GameResult;
    createdAt: Date;
    clicks: Click[];
    kennedyClickerState: KennedyState;
    makeMove: (position: number) => Promise<{ success: boolean; error?: string }>;
    //endGame: (onSuccess?: () => void) => Promise<{ success: boolean; error?: string }>;
}

export interface GameViewModel {
    data: GameData | null;
    isLoading: boolean;
    error: string | null;
}

const gameSpec = model.given(Playground).match((playground) => Game.in(playground)
    .selectMany(game => game.challenge.predecessor()
        .selectMany(challenge => challenge.opponentJoin.player.predecessor()
            .selectMany(opponentPlayer => challenge.challengerJoin.player.predecessor()
                .select(challengerPlayer => ({
                    gameId: j.hash(game),
                    game,
                    opponentPlayerId: j.hash(opponentPlayer),
                    opponentNames: PlayerName.current(opponentPlayer).select(name => name.name),
                    challengerPlayerId: j.hash(challengerPlayer),
                    challengerNames: PlayerName.current(challengerPlayer).select(name => name.name),
                    challengerStarts: challenge.challengerStarts,
                }))
            ))
    )
);

const clicksSpec = model.given(Game).match((game) => Click.in(game)
    .select(click => ({
        clickId: j.hash(click),
        click,
    }))
);

// Helper function to create default game state
function createDefaultGameState(error: string | null = null): GameViewModel {
    return {
        data: null,
        isLoading: false,
        error,
    };
}

// Helper function to compute game result from current player's perspective
// function computeGameResult(
//     currentPlayerRole: PlayerRole,
//     ticTacToeState: TicTacToeState
// ): GameResult {
//     if (!ticTacToeState.isGameOver) {
//         return 'ongoing';
//     }

//     if (ticTacToeState.winner === 'draw') {
//         return 'drawn';
//     }

//     if (currentPlayerRole === 'observer') {
//         return 'completed';
//     }

//     // Check if current player won
//     if (ticTacToeState.winner === currentPlayerRole) {
//         return 'won';
//     }

//     // Current player lost
//     return 'lost';
// }

// Helper function to compute player role
export function computePlayerRole(
    currentPlayerId: string | null,
    challengerPlayerId: string,
    opponentPlayerId: string,
): PlayerRole {
    if (!currentPlayerId) return 'observer';

    if (currentPlayerId === challengerPlayerId) return '1';
    if (currentPlayerId === opponentPlayerId) return '2';
    return 'observer';
}

// Helper function to create move validation and execution
function createMakeMoveFunction(
    player: Player,
    gameProjection: GameProjection,
    jinaga: Jinaga
) {
    return async (position: number) => {
        if (!player) {
            return { success: false, error: 'You are not logged in' };
        }

        if (!gameProjection?.game) {
            return { success: false, error: 'Game not found' };
        }

        // Validate if it's your side of the screen
        if (position < 0 || position > 8) {
            return { success: false, error: 'That\'s not your side!' };
        }

        let click = Date.now().toString();

        try {
            // Create the Move fact
            await jinaga.fact(new Click(
                gameProjection.game,
                player,
                click
            ));
            return { success: true };
        } catch (e) {
            console.error('Error making move:', e);
            return { success: false, error: 'Failed to make move' };
        }
    };
}

// Helper function to create game ending function
// function createEndGameFunction(
//     currentPlayerId: string | null,
//     gameProjection: GameProjection,
//     ticTacToeState: TicTacToeState,
//     jinaga: Jinaga
// ) {
//     return async (onSuccess?: () => void) => {
//         if (!currentPlayerId) {
//             return { success: false, error: 'You are not logged in' };
//         }

//         if (!gameProjection?.game) {
//             return { success: false, error: 'Game not found' };
//         }

//         // Check if game is already over
//         if (!ticTacToeState.isGameOver) {
//             return { success: false, error: 'Game is not over yet' };
//         }

//         try {
//             if (ticTacToeState.winner === 'draw') {
//                 // Create Draw fact
//                 await jinaga.fact(new Draw(gameProjection.game));

//                 // Call success callback if provided
//                 onSuccess?.();
//             } else if (ticTacToeState.winner === 'X' || ticTacToeState.winner === 'O') {
//                 // Determine the winning player
//                 const challengerPlayer = gameProjection.game.challenge.challengerJoin.player;
//                 const opponentPlayer = gameProjection.game.challenge.opponentJoin.player;
//                 const xPlayer = gameProjection.challengerStarts ? challengerPlayer : opponentPlayer;
//                 const yPlayer = gameProjection.challengerStarts ? opponentPlayer : challengerPlayer;

//                 // X is the winner if challenger starts, otherwise O is the winner
//                 const winningPlayer = ticTacToeState.winner === 'X'
//                     ? xPlayer
//                     : yPlayer;

//                 // Create Win fact
//                 await jinaga.fact(new Win(gameProjection.game, winningPlayer));
//             } else {
//                 return { success: false, error: 'Game state is invalid' };
//             }

//             // Call success callback if provided
//             onSuccess?.();

//             return { success: true };
//         } catch (e) {
//             console.error('Error ending game:', e);
//             return { success: false, error: 'Failed to end game' };
//         }
//     };
// }

/**
 * Hook for retrieving a specific game by ID within a playground
 * @param jinaga - The Jinaga instance to use for queries and mutations
 * @param playground - The playground fact
 * @param gameId - The hash ID of the game to find
 * @param currentPlayerId - The ID of the current player viewing the game
 * @returns GameViewModel with game details and loading state
 */
export function useGame(
    jinaga: Jinaga,
    playground: Playground | null,
    gameId: string | null,
    player: Player
): GameViewModel {
    const { data: gameProjections, loading: gameLoading, error: gameError } = useSpecification(jinaga, gameSpec, playground);

    // Find the specific game by ID
    const gameProjection = gameProjections?.find(projection => projection.gameId === gameId);

    // Get clicks for the specific game if found
    const { data: clicksProjections, loading: clicksLoading, error: clicksError } = useSpecification(jinaga, clicksSpec, gameProjection?.game || null);

    // Early returns for error states
    if (!playground || !gameId) {
        return createDefaultGameState();
    }

    const isLoading = gameLoading || clicksLoading;
    const error = gameError || clicksError;

    if (isLoading) {
        return {
            data: null,
            isLoading: true,
            error: null,
        };
    }

    if (error) {
        return createDefaultGameState(error.message);
    }

    if (!gameProjection) {
        const errorMessage = `Game with ID ${gameId} not found in playground ${playground.code}. Available game IDs: ${gameProjections?.map(p => p.gameId).join(', ') || 'none'}`;
        return createDefaultGameState(errorMessage);
    }

    // Extract clicks from the clicks projections
    const clicks = clicksProjections?.map(projection => projection.click) || [];

    const kennedyClickerState = computeKennedyState(
        clicks,
        gameProjection.challengerPlayerId,
        gameProjection.opponentPlayerId,
    );

    const currentPlayerRole = computePlayerRole(
        player.user.publicKey,
        gameProjection.challengerPlayerId,
        gameProjection.opponentPlayerId,
    );

    const makeMove = createMakeMoveFunction(
        player,
        gameProjection,
        jinaga
    );

    // const endGame = createEndGameFunction(
    //     currentPlayerId,
    //     gameProjection,
    //     ticTacToeState,
    //     jinaga
    // );

    return {
        data: {
            game: gameProjection.game,
            gameId: gameProjection.gameId,
            challengerName: gameProjection.challengerNames[0] || null,
            opponentName: gameProjection.opponentNames[0] || null,
            challengerStarts: gameProjection.challengerStarts,
            currentPlayerRole,
            // gameResult: computeGameResult(currentPlayerRole, ticTacToeState),
            createdAt: typeof gameProjection.game.challenge.createdAt === 'string'
                ? new Date(gameProjection.game.challenge.createdAt)
                : gameProjection.game.challenge.createdAt,
            clicks: clicksProjections?.map(projection => projection.click) || [],
            kennedyClickerState,
            makeMove,
            // endGame,
        },
        isLoading: false,
        error: null,
    };
} 