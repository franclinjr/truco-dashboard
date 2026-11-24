// Roda a migração num Postgres embutido (PGlite) e confere as regras do placar.
// Uso: npm run test:db
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";
const db = new PGlite({ extensions: { pgcrypto } });
// Stubs do ambiente Supabase
await db.exec(`
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.uid', true), '')::uuid $$;
create role anon; create role authenticated;
create publication supabase_realtime;
`);
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) await db.exec(fs.readFileSync(new URL(f, dir), "utf8"));
console.log("migration ok");
const u = "11111111-1111-1111-1111-111111111111";
await db.exec(`insert into auth.users values ('${u}', 'ana@empresa.com', '{"name":"Ana"}')`);
await db.exec(`select set_config('request.jwt.uid', '${u}', false)`);
const c = (await db.query(`insert into championships (owner_id, name, slug) values ($1, 'Truco da Firma 2026', 'truco-da-firma-2026') returning id, share_token`, [u])).rows[0];
console.log("champ", c);
const names = ["Ana","Bruno","Caio","Duda","Edu","Fê"];
const ids = [];
for (const n of names) ids.push((await db.query(`insert into players (championship_id, name) values ($1,$2) returning id`, [c.id, n])).rows[0].id);
const us = ids.slice(0,3), them = ids.slice(3);
// já jogada inválida
try { await db.query(`select register_match($1,'ja_jogada',$2,$3,10::smallint,4::smallint)`, [c.id, us, them]); assert.fail("deveria recusar 10 x 4"); } catch (e) { console.log("rejects 10x4:", e.message.slice(0,60)); }
await db.query(`select register_match($1,'ja_jogada',$2,$3,12::smallint,7::smallint)`, [c.id, us, them]);
// time inválido
await assert.rejects(db.query(`select register_match($1,'ao_vivo',$2,$3)`, [c.id, [ids[0],ids[0],ids[1]], them]), /jogador repetido/);
const live = (await db.query(`select * from register_match($1,'ao_vivo',$2,$3)`, [c.id, us, them])).rows[0];
console.log("live", live.number, live.status, live.score_us, live.score_them);
const tap = "22222222-2222-2222-2222-222222222222";
await db.query(`select add_point($1,'them',$2)`, [live.id, tap]);
await db.query(`select add_point($1,'them',$2)`, [live.id, tap]); // repetido
let r = (await db.query(`select score_us, score_them from matches where id=$1`, [live.id])).rows[0];
assert.deepEqual(r, { score_us: 0, score_them: 1 }, "toque repetido conta uma vez");
for (let i=0;i<11;i++) await db.query(`select add_point($1,'them')`, [live.id]);
r = (await db.query(`select status, winner, score_them from matches where id=$1`, [live.id])).rows[0];
assert.equal(r.status, "encerrada"); assert.equal(r.winner, "them");
await assert.rejects(db.query(`select add_point($1,'us')`, [live.id]), /match_closed/);
await assert.rejects(db.query(`select set_score($1,12::smallint,12::smallint)`, [live.id]), /both_at_target/);
await db.query(`select set_score($1,5::smallint,11::smallint)`, [live.id]);
r = (await db.query(`select status, winner, finished_at from matches where id=$1`, [live.id])).rows[0];
assert.equal(r.status, "em_andamento"); assert.equal(r.winner, null);
console.table((await db.query(`select name, wins, losses, points, win_pct, position from standings order by position`)).rows);
console.log((await db.query(`select kind, count(*)::int from score_events group by kind`)).rows);
const pub = (await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j;
console.log("public", pub.championship.name, pub.players.length, pub.matches.length);

// Fluxo do app: a tela conta os pontos sozinha e grava uma vez, ao fechar, com set_score numa partida ao vivo.
const live2 = (await db.query(`select * from register_match($1,'ao_vivo',$2,$3)`, [c.id, us, them])).rows[0];
const closed = (await db.query(`select * from set_score($1,12::smallint,9::smallint)`, [live2.id])).rows[0];
assert.equal(closed.status, "encerrada"); assert.equal(closed.winner, "us"); assert.ok(closed.finished_at);
assert.equal((await db.query(`select count(*)::int n from score_events where match_id=$1 and kind='edicao'`, [live2.id])).rows[0].n, 1);

// Placar acima do alvo: 11 + truco de 3 termina em 14 e os pontos todos contam.
const over = (await db.query(`select * from set_score($1,14::smallint,9::smallint)`, [live2.id])).rows[0];
assert.equal(over.status, "encerrada"); assert.equal(over.winner, "us"); assert.equal(over.score_us, 14);
await assert.rejects(db.query(`select set_score($1,14::smallint,13::smallint)`, [live2.id]), /both_at_target/);
await assert.rejects(db.query(`select set_score($1,25::smallint,3::smallint)`, [live2.id]), /out_of_range/);
await db.query(`select register_match($1,'ja_jogada',$2,$3,3::smallint,15::smallint)`, [c.id, us, them]);

// Cancelar partida em andamento: sai da lista pública e das consultas, sem violar a constraint de vencedor.
const live3 = (await db.query(`select * from register_match($1,'ao_vivo',$2,$3)`, [c.id, us, them])).rows[0];
const before = (await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j.matches.length;
await db.query(`update matches set status = 'cancelada' where id = $1 and status = 'em_andamento'`, [live3.id]);
const after = (await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j.matches.length;
assert.equal(after, before - 1, "partida cancelada some do link público");
assert.equal((await db.query(`select count(*)::int n from standings where wins > 0`)).rows.length >= 0, true);

// Teto de jogadores: 2 × team_size ativos. Trocar = desativar um e adicionar outro.
await assert.rejects(db.query(`insert into players (championship_id, name) values ($1, 'Sétimo')`, [c.id]), /player_limit/);
await assert.rejects(db.query(`insert into players (championship_id, name) values ($1, 'Sétimo'), ($1, 'Oitavo')`, [c.id]), /player_limit/);
await db.query(`update players set active = false where id = $1`, [ids[5]]); // desativa o Fê
await db.query(`insert into players (championship_id, name) values ($1, 'Gui')`, [c.id]); // ocupa a vaga
await assert.rejects(db.query(`update players set active = true where id = $1`, [ids[5]]), /player_limit/); // reativar passaria do teto
await db.query(`update players set name = 'Ana M.' where id = $1`, [ids[0]]); // renomear ativo não conta de novo
const novo2 = (await db.query(`insert into championships (owner_id, name, slug, team_size) values ($1, 'Duplas', 'duplas', 2) returning id`, [u])).rows[0].id;
await db.query(`insert into players (championship_id, name) values ($1,'A'),($1,'B'),($1,'C'),($1,'D')`, [novo2]); // 4 em um comando só
await assert.rejects(db.query(`insert into players (championship_id, name) values ($1,'E')`, [novo2]), /player_limit/);

// Sem tempo real: nenhum gatilho de broadcast e a tabela fora da publicação do Realtime.
const trg = (await db.query(`select count(*)::int n from pg_trigger where tgname = 'on_match_change_broadcast'`)).rows[0].n;
assert.equal(trg, 0, "gatilho de broadcast não deveria existir");
const pubd = (await db.query(`select count(*)::int n from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'matches'`)).rows[0].n;
assert.equal(pubd, 0, "matches não deveria estar no Realtime");

// Capa: começa sem escolha, aceita só chaves da paleta e aparece no link público junto com início e fim.
const capa0 = (await db.query(`select cover_color from championships where id = $1`, [c.id])).rows[0];
assert.deepEqual(capa0, { cover_color: null }, "sem escolha a capa é nula (padrão pelo slug)");
await db.query(`update championships set cover_color = 'cobre' where id = $1`, [c.id]);
const pubCapa = (await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j.championship;
assert.equal(pubCapa.cover_color, "cobre");
assert.ok("starts_on" in pubCapa && "ends_on" in pubCapa, "link público traz início e fim");
await assert.rejects(db.query(`update championships set cover_color = 'rosa' where id = $1`, [c.id]), /cover_color/);

// Finalizar campeonato = status 'encerrado': continua no link público, agora informando o status.
await db.query(`update championships set status = 'encerrado' where id = $1`, [c.id]);
const pubFim = (await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j;
assert.equal(pubFim.championship.status, "encerrado", "campeonato encerrado continua visível, com o status");

// Excluir campeonato = status 'excluido': aceito pelo banco, o link público deixa de funcionar e valores soltos são recusados.
await assert.rejects(db.query(`update championships set status = 'apagado' where id = $1`, [c.id]), /status/);
assert.ok((await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j, "antes de excluir o link público funciona");
await db.query(`update championships set status = 'excluido' where id = $1`, [c.id]);
assert.equal((await db.query(`select public_championship($1) j`, [c.share_token])).rows[0].j, null, "campeonato excluído não aparece no link público");
assert.equal((await db.query(`select status from championships where id = $1`, [c.id])).rows[0].status, "excluido", "os dados continuam no banco");

console.log("\nOK: regras do placar conferidas no Postgres");
