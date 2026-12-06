(() => {
  const format = new Intl.NumberFormat('ru-RU');
  const sort = document.getElementById('sort');
  const board = document.getElementById('board');
  const empty = document.getElementById('empty');
  const columns = ['runs', 'finishes', 'coins', 'best'];
  const labels = Array.from(board.tHead.rows[0].cells, cell => cell.textContent);

  function render() {
    let profiles;
    try {
      profiles = OrbitStats.all().map(profile => ({
        ...profile,
        best: Object.values(profile.scores).reduce((max, score) => Math.max(max, score), 0),
      }));
    } catch {
      board.hidden = true;
      empty.hidden = false;
      empty.textContent = 'Хранилище браузера недоступно.';
      return;
    }
    for (const key of ['runs', 'finishes', 'coins']) {
      document.getElementById(key).textContent = format.format(profiles.reduce((sum, p) => sum + p[key], 0));
    }
    const key = sort.value;
    profiles.sort((a, b) => {
      const difference = key === 'name' ? 0 : b[key] - a[key];
      return difference || a.name.localeCompare(b.name, 'ru');
    });
    const rows = profiles.map(profile => {
      const row = document.createElement('tr');
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = profile.name;
      row.append(name);
      columns.forEach((column, i) => {
        const cell = row.insertCell();
        cell.dataset.label = labels[i + 1];
        cell.textContent = format.format(profile[column]);
      });
      return row;
    });
    board.tBodies[0].replaceChildren(...rows);
    board.hidden = rows.length === 0;
    empty.hidden = rows.length > 0;
    sort.disabled = rows.length < 2;
  }

  sort.addEventListener('change', render);
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', render);
  render();
})();
