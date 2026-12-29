/**
 * Game state management for Glacier Bellows.
 * Centralizes transitions between MENU, PLAYING, PAUSED,
 * LEVEL_COMPLETE, and GAME_COMPLETE.
 */
(function (global) {
  const { GameStates } = global.GlacierConstants;

  class StateManager {
    constructor(initialState = GameStates.MENU) {
      this.currentState = initialState;
      this.listeners = new Set();
    }

    get() {
      return this.currentState;
    }

    is(state) {
      return this.currentState === state;
    }

    set(nextState, meta = {}) {
      if (this.currentState === nextState && !meta.force) {
        return;
      }
      const prevState = this.currentState;
      this.currentState = nextState;
      for (const listener of this.listeners) {
        listener(nextState, prevState, meta);
      }
    }

    onChange(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }
  }

  global.StateManager = StateManager;
})(window);
