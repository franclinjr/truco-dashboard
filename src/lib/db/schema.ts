/**
 * Schema do Drizzle — espelho tipado de supabase/migrations/*.sql.
 * A fonte da verdade do banco são as migrações SQL (funções, RLS e view moram lá).
 * Ao mudar o banco: crie uma nova migração SQL e ajuste este arquivo.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  pgView,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const matchMode = pgEnum("match_mode", ["ao_vivo", "ja_jogada"]);
export const matchStatus = pgEnum("match_status", ["em_andamento", "encerrada", "cancelada"]);
export const teamSide = pgEnum("team_side", ["us", "them"]);
export const adminRole = pgEnum("admin_role", ["owner", "admin"]);
export const scoreEventKind = pgEnum("score_event_kind", ["registro", "ponto", "edicao"]);

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const championships = pgTable("championships", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").notNull().references(() => profiles.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  teamSize: smallint("team_size").notNull().default(3),
  targetPoints: smallint("target_points").notNull().default(12),
  pointsPerWin: smallint("points_per_win").notNull().default(1),
  relegationCount: smallint("relegation_count").notNull().default(3),
  playDays: smallint("play_days").array().notNull().default(sql`'{2,4}'`),
  startsOn: date("starts_on"),
  endsOn: date("ends_on"),
  shareToken: text("share_token").notNull().unique(),
  coverColor: text("cover_color", { enum: ["verde", "vinho", "grafite", "azul", "cobre", "ameixa"] }),
  status: text("status", { enum: ["ativo", "encerrado", "excluido"] }).notNull().default("ativo"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const championshipAdmins = pgTable(
  "championship_admins",
  {
    championshipId: uuid("championship_id").notNull().references(() => championships.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    role: adminRole("role").notNull().default("admin"),
  },
  (t) => [primaryKey({ columns: [t.championshipId, t.profileId] })],
);

export const players = pgTable("players", {
  id: uuid("id").primaryKey().defaultRandom(),
  championshipId: uuid("championship_id").notNull().references(() => championships.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nickname: text("nickname"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matches = pgTable("matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  championshipId: uuid("championship_id").notNull().references(() => championships.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  mode: matchMode("mode").notNull(),
  status: matchStatus("status").notNull().default("em_andamento"),
  scoreUs: smallint("score_us").notNull().default(0),
  scoreThem: smallint("score_them").notNull().default(0),
  winner: teamSide("winner"),
  playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matchPlayers = pgTable(
  "match_players",
  {
    matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    playerId: uuid("player_id").notNull().references(() => players.id),
    side: teamSide("side").notNull(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.playerId] })],
);

export const scoreEvents = pgTable("score_events", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  kind: scoreEventKind("kind").notNull(),
  side: teamSide("side"),
  tapId: uuid("tap_id"),
  scoreUsAfter: smallint("score_us_after").notNull(),
  scoreThemAfter: smallint("score_them_after").notNull(),
  createdBy: uuid("created_by").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const standings = pgView("standings", {
  playerId: uuid("player_id").notNull(),
  championshipId: uuid("championship_id").notNull(),
  name: text("name").notNull(),
  wins: integer("wins").notNull(),
  losses: integer("losses").notNull(),
  points: integer("points").notNull(),
  winPct: integer("win_pct").notNull(),
  position: integer("position").notNull(),
}).existing();

export type Championship = typeof championships.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Match = typeof matches.$inferSelect;
