const OrbitStats = (() => {
  const prefix = 'vector-roll:';
  const profilePrefix = prefix + 'profile:';

  function readStorage(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      // A run can still be played when browser storage is unavailable.
    }
  }

  function profileKey(name) {
    return name ? 'profile:' + name.toLowerCase() : 'guest-stats';
  }

  function count(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }

  function load(name) {
    const saved = readStorage(profileKey(name), {});
    const scores = saved.scores ?? (name ? {} : readStorage('scores', {}));
    return {
      name: typeof saved.name === 'string' && saved.name ? saved.name : name,
      runs: count(saved.runs),
      finishes: count(saved.finishes),
      coins: count(saved.coins),
      scores: Object.fromEntries(Object.entries(scores).map(([key, value]) => [key, count(value)])),
    };
  }

  function save(name, stats) {
    writeStorage(profileKey(name), { ...stats, name });
  }

  function all() {
    const names = new Map();
    const current = readStorage('player', '');
    if (typeof current === 'string' && current) names.set(current.toLowerCase(), current);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(profilePrefix)) {
        const name = key.slice(profilePrefix.length);
        if (name && !names.has(name)) names.set(name, name);
      }
    }
    const profiles = Array.from(names.values(), load);
    const guest = load('');
    if (guest.runs || guest.finishes || guest.coins || Object.values(guest.scores).some(Boolean)) {
      profiles.push({ ...guest, name: 'Гостевые заезды' });
    }
    return profiles;
  }

  return { readStorage, writeStorage, load, save, all };
})();
