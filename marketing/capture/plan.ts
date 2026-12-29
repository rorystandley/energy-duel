// Marketing film only. Picks the moves the scripted player presses, using the game's own rules: the rival's
// plan never depends on the player's queue, so every queue can be tried against it before filming.
import { MOVES } from "../../src/game/constants";
import { lockRoundQueues } from "../../src/game/match-flow";
import { resolveNextStep } from "../../src/game/round-resolution";
import type { Move, RoundState } from "../../src/game/types";

export type Goal = "sweep" | "clash" | "stunned";

export interface Plan {
  moves: Move[];
  round: RoundState;
  player: number;
  rival: number;
  won: number;
  lost: number;
  value: number;
}

export function plan(start: RoundState, goal: Goal): Plan {
  const locked = lockRoundQueues({ ...start, playerQueue: [] });
  let states: Plan[] = [{ moves: [], round: locked, player: 0, rival: 0, won: 0, lost: 0, value: 0 }];

  for (let i = 0; i < locked.maxSteps; i++) {
    const best = new Map<string, Plan>();

    for (const state of states) {
      for (const move of MOVES) {
        const playerQueue = [...state.moves, move];
        const { round, step } = resolveNextStep({ ...state.round, playerQueue });
        const blocked = move !== "wait" && !step.playerWasStunned &&
          step.playerTile.row === state.round.player.tile.row && step.playerTile.col === state.round.player.tile.col;

        // Running into a wall reads as a mistake on screen.
        if (blocked && !step.collision) continue;

        const next: Plan = {
          moves: playerQueue,
          round,
          player: state.player + step.playerScoreDelta,
          rival: state.rival + step.rivalScoreDelta,
          won: state.won + (step.collisionWinner === "player" ? 1 : 0),
          lost: state.lost + (step.collisionWinner === "rival" ? 1 : 0),
          value: 0,
        };
        // Waiting and doubling back make a dull route.
        const previous = state.moves[state.moves.length - 1];
        const reverse = { up: "down", down: "up", left: "right", right: "left", wait: "" }[move];
        const dull = (move === "wait" ? 0.3 : 0) + (previous === reverse ? 0.2 : 0);
        const margin = next.player - next.rival;
        const gain = step.playerScoreDelta - step.rivalScoreDelta;
        next.value = state.value - dull + gain * 10 + (locked.maxSteps - i) * step.playerScoreDelta * 0.1;
        // Three clashes at most: more pins both robots to one spot and overflows the round summary.
        if (goal === "clash" && step.collisionWinner === "player") next.value += next.won <= 3 ? 60 : -60;
        if (goal === "stunned" && step.collisionWinner === "rival") next.value += 200 - margin;

        const key = JSON.stringify([round.player.tile, round.pickups.map((p) => p.id), round.stun,
          Math.min(next.won, 4), Math.min(next.lost, 3)]);
        const other = best.get(key);
        if (!other || next.value > other.value) best.set(key, next);
      }
    }

    states = [...best.values()];
  }

  return states.reduce((a, b) => (b.value > a.value ? b : a));
}
