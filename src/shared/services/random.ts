// Mulberry32 algorithm for seeded random number generation
// This allows us to have deterministic gameplay given a specific seed string.

class SeededRNG {
  private state: number;

  constructor(seedStr: string = Date.now().toString()) {
    this.state = this.hashString(seedStr);
  }

  // MurmurHash3 mix function to turn a string into a 32-bit integer state
  private hashString(str: string): number {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return (function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    })();
  }

  // Reset the RNG with a new seed
  public seed(seedStr: string) {
    this.state = this.hashString(seedStr);
  }

  // Returns a float between 0 and 1 (inclusive of 0, exclusive of 1)
  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Helper for array shuffling
  public shuffle<T>(array: T[]): T[] {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  }
}

// Export a singleton instance
export const rng = new SeededRNG();
