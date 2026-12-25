// All state of the worker, in one SQLite Durable Object. One object keeps every
// change atomic, which login limits and usage counters need.
//
// Its methods are split by topic, each file building on the one before:
// base > key-tokens > keys > accounts > account-changes > usage > usage-report > logins > sessions > public-tools.
// RPC drops error classes, so methods return null or a word instead of throwing.
import { PublicTools } from "./public-tools.ts";

export class Store extends PublicTools {}
