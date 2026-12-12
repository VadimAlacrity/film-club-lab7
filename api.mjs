export const serverKey = "film-club-lab7.server";

export function normalizeServer(value) {
  const address = value.trim();
  if (!address || /\s/.test(address)) throw new Error("Введите адрес сервера.");
  let url;
  try {
    url = new URL(address.includes("://") ? address : "http://" + address);
  } catch {
    throw new Error("Введите корректный адрес сервера.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash) {
    throw new Error("Укажите HTTP(S)-адрес без логина, параметров и фрагмента.");
  }
  return url.origin + url.pathname.replace(/\/+$/, "");
}

export function createApi(server, fetcher = fetch) {
  async function request(path, body) {
    const options = { signal: AbortSignal.timeout(8000), cache: "no-store" };
    if (body !== undefined) {
      options.method = "POST";
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetcher(server + path, options);
    } catch {
      throw new Error("Нет связи с сервером. Проверьте адрес, запуск контейнера и доступ браузера к локальной сети.");
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      const detail = payload?.detail;
      throw new Error(typeof detail === "string" ? detail : "Ошибка сервера (HTTP " + response.status + ").");
    }
    if (response.status === 204) return;
    try {
      return await response.json();
    } catch {
      throw new Error("Сервер вернул ответ в неожиданном формате.");
    }
  }
  return {
    health: async () => {
      const result = await request("/health");
      if (result?.status !== "ok") throw new Error("Ответ /health не соответствует API киноклуба.");
    },
    films: async () => {
      const records = await request("/api/films");
      if (!Array.isArray(records) || records.some(film => !Number.isInteger(film?.id) ||
          typeof film.title !== "string" || !Number.isInteger(film.votes) || film.votes < 0)) {
        throw new Error("Сервер вернул некорректный список фильмов.");
      }
      return records;
    },
    add: title => request("/api/films", { title }),
    vote: (id, voter) => request("/api/films/" + encodeURIComponent(id) + "/votes", { voter }),
  };
}
