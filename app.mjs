import { createApi, normalizeServer, serverKey } from "./api.mjs";

const connection = document.querySelector("#connection");
const serverInput = connection.elements.server;
const connectionStatus = document.querySelector("#connection-status");
const actionStatus = document.querySelector("#action-status");
const proposal = document.querySelector("#proposal");
const ballot = document.querySelector("#vote");
const filmsSelect = ballot.elements.film;
const refreshButton = document.querySelector("#refresh");
const results = document.querySelector("#results");
const empty = document.querySelector("#empty");
let api;
let busy = false;

function setBusy(value) {
  busy = value;
  connection.querySelector("button").disabled = busy;
  proposal.querySelector("fieldset").disabled = busy || !api;
  ballot.querySelector("fieldset").disabled = busy || !api || !filmsSelect.options.length;
  refreshButton.disabled = busy || !api;
}

function renderFilms(films) {
  const selected = filmsSelect.value;
  filmsSelect.replaceChildren(...films.map(film => new Option(film.title, film.id)));
  if (films.some(film => String(film.id) === selected)) filmsSelect.value = selected;
  empty.hidden = films.length > 0;
  empty.textContent = "Предложений пока нет. Добавьте первый фильм.";
  results.replaceChildren(...films.map(film => {
    const item = document.createElement("li");
    const count = document.createElement("strong");
    count.textContent = String(film.votes);
    count.setAttribute("aria-label", "Голосов: " + film.votes);
    item.append(film.title, count);
    return item;
  }));
}

async function connect() {
  if (busy) return;
  setBusy(true);
  connectionStatus.textContent = "Подключаемся…";
  actionStatus.textContent = "";
  try {
    const address = normalizeServer(serverInput.value);
    const candidate = createApi(address);
    await candidate.health();
    const films = await candidate.films();
    api = candidate;
    serverInput.value = address;
    renderFilms(films);
    try {
      localStorage.setItem(serverKey, address);
      connectionStatus.textContent = "Подключено к " + address;
    } catch {
      connectionStatus.textContent = "Подключено к " + address + ". Браузер заблокировал сохранение адреса.";
    }
  } catch (error) {
    api = undefined;
    filmsSelect.replaceChildren();
    results.replaceChildren();
    empty.hidden = false;
    empty.textContent = "Подключитесь к серверу, чтобы увидеть рейтинг.";
    connectionStatus.textContent = error.message;
  } finally {
    setBusy(false);
  }
}

async function runAction(action, form, message) {
  if (busy || !api) return;
  setBusy(true);
  actionStatus.textContent = "";
  try {
    if (action) {
      await action();
      form.reset();
    }
    try {
      renderFilms(await api.films());
      actionStatus.textContent = message;
    } catch (error) {
      actionStatus.textContent = [action ? message : "", error.message].filter(Boolean).join(" ");
    }
  } catch (error) {
    actionStatus.textContent = error.message;
  } finally {
    setBusy(false);
  }
}

connection.addEventListener("submit", event => {
  event.preventDefault();
  void connect();
});
proposal.addEventListener("submit", event => {
  event.preventDefault();
  void runAction(() => api.add(proposal.elements.title.value.trim()), proposal, "Фильм добавлен.");
});
ballot.addEventListener("submit", event => {
  event.preventDefault();
  void runAction(() => api.vote(filmsSelect.value, ballot.elements.voter.value.trim()), ballot, "Голос принят.");
});
refreshButton.addEventListener("click", () => void runAction(null, null, "Рейтинг обновлён."));

try {
  const saved = localStorage.getItem(serverKey);
  if (saved) {
    serverInput.value = saved;
    void connect();
  }
} catch {
  connectionStatus.textContent = "Введите адрес. Браузер заблокировал доступ к сохранённым данным.";
}
