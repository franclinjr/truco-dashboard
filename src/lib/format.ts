export const DAY = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTH = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// Datas no fuso de Brasília: uma partida às 21h não pode aparecer no dia seguinte (UTC).
export const fmtDate = (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day: `${get("day")} ${MONTH[Number(get("month")) - 1]}`, wd: DAY[wd].toLowerCase() };
};

export const joinNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`);

/** Data sem hora (`AAAA-MM-DD`) como "03 fev 2026". Não passa por Date, para o fuso não mudar o dia. */
export const fmtDay = (ymd: string | null) => {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} ${MONTH[Number(m[2]) - 1]} ${m[1]}` : null;
};
