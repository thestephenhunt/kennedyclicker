import { Click } from '@model/model';

export type BoardState = {
    challengerClicks: Click[];
    opponentClicks: Click[];
}

export interface KennedyState {
    board: BoardState;
    challengerPlayerId: string | null;
    opponentPlayerId: string | null;
    //winnerPlayerId: string | null;
    //isGameOver: boolean;
}

/**
 * Computes the current state of a tic-tac-toe board from moves
 * @param moves - Array of moves sorted by index (chronological order)
 * @param challengerPlayerId - ID of the challenger, or null if unknown
 * @param opponentPlayerId - ID of the opponent, or null if unknown
 * @param challengerStarts - Whether the challenger starts (plays X)
 * @returns TicTacToeState with board, current player, winner, and game status
 */
export function computeKennedyState(
    clicks: Click[],
    challengerPlayerId: string | null,
    opponentPlayerId: string | null,
): KennedyState {
    // Initialize empty board (9 positions: 0-8)
    const board: BoardState = {
        challengerClicks: [],
        opponentClicks: [],
    };

    // Sort clicks by index to ensure chronological order
    const sortedClicks = [...clicks].sort((a: Click, b: Click) => Number(a.clickId) - Number(b.clickId));

    // Apply clicks to board
    sortedClicks.forEach(click => {
        const playerClick = click.player;
        if (playerClick.user.publicKey === challengerPlayerId) {
            // Even indexes are X, odd indexes are O
            board.challengerClicks.push(click);
        }
        if (playerClick.user.publicKey === opponentPlayerId) {
            // Even indexes are X, odd indexes are O
            board.opponentClicks.push(click);
        }
    });

    // Determine current player (next move)
    // const xPlayerId = challengerStarts ? challengerPlayerId : opponentPlayerId;
    // const oPlayerId = challengerStarts ? opponentPlayerId : challengerPlayerId;

    // Check for winner
    //const winner = checkWinner(board);

    // Game is over if there's a winner or board is full
    //const isGameOver = winner !== null || board.every(cell => cell !== null);

    // Determine winner player ID (only if player IDs are provided)
    // let winnerPlayerId: string | null = null;
    // if (winner === 'X') {
    //     winnerPlayerId = xPlayerId;
    // } else if (winner === 'O') {
    //     winnerPlayerId = oPlayerId;
    // }

    return {
        board,
        challengerPlayerId,
        opponentPlayerId,
        //winnerPlayerId,
        //isGameOver,
    };
}

/**
 * Checks if there's a winner on the board
 * @param board - Current board state
 * @returns 'X', 'O', 'draw', or null
 */
// function checkWinner(board: BoardState): 'X' | 'O' | 'draw' | null {
//     // Winning combinations (rows, columns, diagonals)
//     const winCombinations = [
//         [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
//         [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
//         [0, 4, 8], [2, 4, 6], // Diagonals
//     ];

//     // Check for winner
//     for (const combination of winCombinations) {
//         const [a, b, c] = combination;
//         if (board[a] && board[a] === board[b] && board[a] === board[c]) {
//             return board[a];
//         }
//     }

//     // Check for draw (board full)
//     if (board.every(cell => cell !== null)) {
//         return 'draw';
//     }

//     return null;
// }

/**
 * Gets the position description for debugging
 * @param position - Board position (0-8)
 * @returns Human-readable position description
 */
// export function getPositionDescription(position: number): string {
//     const positions = [
//         'top-left', 'top-center', 'top-right',
//         'middle-left', 'center', 'middle-right',
//         'bottom-left', 'bottom-center', 'bottom-right'
//     ];
//     return positions[position] || `position-${position}`;
// }

/**
 * Formats board for display
 * @param board - Board state
 * @returns Formatted string representation
 */
// export function formatBoard(board: BoardState): string {
//     const formatCell = (cell: BoardCell) => cell || ' ';
//     return [
//         `${formatCell(board[0])} | ${formatCell(board[1])} | ${formatCell(board[2])}`,
//         '---------',
//         `${formatCell(board[3])} | ${formatCell(board[4])} | ${formatCell(board[5])}`,
//         '---------',
//         `${formatCell(board[6])} | ${formatCell(board[7])} | ${formatCell(board[8])}`
//     ].join('\n');
// } 