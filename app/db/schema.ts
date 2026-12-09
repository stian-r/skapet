// Drizzle-skjema. Kolonnenavn blir snake_case via `casing` i drizzle.config.ts og db-klienten.
// All husstandsdata skal ha householdId og hentes via app/db/queries/*.
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { BASE_UNITS, UNITS } from "../domain/units";

const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// --- Better Auth ---------------------------------------------------------
// Speiler tabellene i @better-auth/core (db/get-tables) for versjon 1.7.
// Navnene på eksportene må være user, session, account og verification.

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index().on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.identifier)],
);

// --- Husstand ------------------------------------------------------------

export const households = pgTable("households", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  createdAt: createdAt(),
});

// En bruker hører til nøyaktig én husstand, derfor er userId primærnøkkel.
export const householdMembers = pgTable(
  "household_members",
  {
    userId: text()
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    householdId: uuid()
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.householdId)],
);

// Invitasjonslenker kan brukes én gang. Bare SHA-256 av tokenet lagres.
export const invitations = pgTable(
  "invitations",
  {
    id: uuid().primaryKey().defaultRandom(),
    householdId: uuid()
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    tokenHash: text().notNull().unique(),
    createdByUserId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    usedAt: timestamp({ withTimezone: true }),
    usedByUserId: text().references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.householdId)],
);

// --- Ingredienser og oppskrifter -------------------------------------------
// Barnetabeller peker på (id, householdId) i foreldretabellen med sammensatte
// fremmednøkler. Da kan databasen aldri koble en oppskrift til en annen husstands
// ingrediens, selv om applikasjonskoden skulle ha en feil.

export const baseUnitEnum = pgEnum("base_unit", BASE_UNITS);
export const unitEnum = pgEnum("unit", UNITS);

export const ingredients = pgTable(
  "ingredients",
  {
    id: uuid().primaryKey().defaultRandom(),
    householdId: uuid()
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: text().notNull(),
    baseUnit: baseUnitEnum().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique().on(t.id, t.householdId),
    uniqueIndex("ingredients_household_name_unique").on(
      t.householdId,
      sql`lower(${t.name})`,
    ),
  ],
);

export const recipes = pgTable(
  "recipes",
  {
    id: uuid().primaryKey().defaultRandom(),
    householdId: uuid()
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: text().notNull(),
    servings: integer().notNull(),
    instructions: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.id, t.householdId), index().on(t.householdId)],
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: uuid().primaryKey().defaultRandom(),
    householdId: uuid().notNull(),
    recipeId: uuid().notNull(),
    ingredientId: uuid().notNull(),
    // Mengde i ingrediensens basisenhet. Null betyr «etter smak».
    quantity: numeric({ precision: 12, scale: 3, mode: "number" }),
    // Enheten mengden ble skrevet i, brukes til visning.
    unit: unitEnum().notNull(),
    position: integer().notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.recipeId, t.householdId],
      foreignColumns: [recipes.id, recipes.householdId],
    }).onDelete("cascade"),
    // Cascade, fordi Postgres ellers stopper sletting av en hel husstand: kaskadene
    // kjøres hver for seg, og ingrediensene slettes før oppskriftslinjene.
    // NB: sletting av en ingrediens fjerner den fra oppskriftene. Sjekk bruk i appen
    // før en slik funksjon lages.
    foreignKey({
      columns: [t.ingredientId, t.householdId],
      foreignColumns: [ingredients.id, ingredients.householdId],
    }).onDelete("cascade"),
    unique().on(t.recipeId, t.ingredientId),
    index().on(t.ingredientId),
  ],
);

// --- Ukeplan ---------------------------------------------------------------

// Én middag per dag. Porsjoner kopieres fra oppskriften og kan justeres per dag.
export const mealPlanEntries = pgTable(
  "meal_plan_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    householdId: uuid()
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    date: date({ mode: "string" }).notNull(),
    recipeId: uuid().notNull(),
    servings: integer().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // Cascade av samme grunn som for oppskriftslinjene: ellers stopper sletting
    // av husstanden. Sletter man en oppskrift, forsvinner den fra ukeplanen.
    foreignKey({
      columns: [t.recipeId, t.householdId],
      foreignColumns: [recipes.id, recipes.householdId],
    }).onDelete("cascade"),
    unique().on(t.householdId, t.date),
    index().on(t.recipeId),
  ],
);
