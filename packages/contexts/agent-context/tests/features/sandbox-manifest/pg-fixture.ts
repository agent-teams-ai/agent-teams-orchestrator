import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { MikroORM, PostgreSqlDriver } from "@mikro-orm/postgresql";
import { Pool, type PoolConfig } from "pg";
import { sandboxManifestEntities } from "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js";

type MikroOrmPoolConfig = PoolConfig & {
  onPoolCreated?: (pool: Pool) => unknown;
};
type MikroOrmDebugNamespace = "query" | "query-params" | "schema" | "discovery" | "info" | "deprecated" | "slow-query";
type MikroOrmDebug = boolean | MikroOrmDebugNamespace[];

// One connection owner is reused for native lifecycle and borrowed TEST clients.
function postgresConnections(socket: string) {
  const connectionEnds = new Map<Pool, Set<Promise<null>>>();
  const orms = new Set<MikroORM>();
  const trackPool = (pool: Pool) => {
    const ends = new Set<Promise<null>>();
    connectionEnds.set(pool, ends);
    pool.on("connect", (client) => {
      const ended = Promise.withResolvers<null>();
      ends.add(ended.promise);
      client.once("end", () => {
        ends.delete(ended.promise);
        ended.resolve(null);
      });
    });
    return pool;
  };
  const createPool = (options: PoolConfig) => trackPool(new Pool(options));
  const drain = async (pool: Pool) => {
    const ends = connectionEnds.get(pool);
    if (!ends) {
      throw new Error("TEST pool is not owned by this PostgreSQL fixture");
    }
    if (!pool.ended) {
      await pool.end();
    }
    // Pool.end() can resolve before its clients finish disconnecting; include
    // connections that were still being established when shutdown began.
    while (ends.size > 0) {
      await Promise.all(ends);
    }
  };
  const closeOrms = async () => {
    const current = [...orms];
    orms.clear();
    const results = await Promise.allSettled(
      current.map(async (orm) => {
        const pool = await orm.em.getConnection().getNativeClient();
        if (pool.ended) {
          // The Host-owned pool has already ended; operation-scoped forks clear
          // themselves, and touching the global EntityManager is forbidden.
          return;
        }
        try {
          await orm.close(true);
        } finally {
          // Pool.end() can resolve before checked-out clients finish disconnecting.
          await drain(pool);
        }
      }),
    );
    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length > 0) {
      throw new AggregateError(
        failures.map((failure) => failure.reason),
        "TEST MikroORM cleanup failed",
      );
    }
  };
  const createRuntimeOrm = async (
    driverOptions: MikroOrmPoolConfig = {},
    debug: MikroOrmDebug = false,
    poolMax = 5,
  ) => {
    const userOnPoolCreated = driverOptions.onPoolCreated;
    const orm = await MikroORM.init({
      driver: PostgreSqlDriver,
      entities: sandboxManifestEntities,
      dbName: "postgres",
      host: socket,
      user: "test_runtime",
      sessionContext: "transaction",
      implicitTransactions: true,
      pool: { max: poolMax },
      driverOptions: {
        ...driverOptions,
        onPoolCreated: (pool: Pool) => {
          trackPool(pool);
          userOnPoolCreated?.(pool);
        },
      } as PoolConfig,
      debug,
    });
    orms.add(orm);
    return orm;
  };
  const close = async () => {
    try {
      await closeOrms();
    } finally {
      await Promise.all([...connectionEnds.keys()].map(drain));
    }
  };
  return { createPool, createRuntimeOrm, close };
}

/** A joined child borrows a disposable server. It cannot start, restart or stop it. */
export function borrowedPostgres(socket: string) {
  if (!socket.startsWith("/") || !socket.includes("/TEST-co-pg-") || !socket.endsWith("/socket")) {
    throw new Error("TEST PostgreSQL socket must belong to the owned disposable fixture");
  }
  const connections = postgresConnections(socket);
  return {
    owner: connections.createPool({ host: socket, user: "TEST_owner", database: "postgres", max: 5 }),
    createDirectPool: () => connections.createPool({ host: socket, user: "test_runtime", database: "postgres", max: 5 }),
    createRuntimeOrm: connections.createRuntimeOrm,
    stop: connections.close,
  };
}

export async function ownedPostgres() {

  const root = await mkdtemp(
    join(process.platform === "darwin" ? "/private/tmp" : tmpdir(), "TEST-co-pg-"),
  );
  const data = join(root, "data");
  const socket = join(root, "socket");
  await mkdir(socket, { mode: 0o700 });
  const bin = process.env.TEST_POSTGRES_BIN ?? "/opt/homebrew/bin";
  const { createPool, createRuntimeOrm, close } = postgresConnections(socket);
  const control = (...args: string[]) =>
    execFileSync(join(bin, "pg_ctl"), ["-D", data, ...args], {
      encoding: "utf8",
      timeout: 60000,
      stdio: "pipe",
    });
  let started = false;
  try {
    execFileSync(
      join(bin, "initdb"),
      ["-D", data, "-A", "trust", "-U", "TEST_owner", "--no-locale", "--encoding=UTF8"],
      { encoding: "utf8", timeout: 60000, stdio: "pipe" },
    );
    control(
      "-l",
      join(root, "postgres.log"),
      "-o",
      `-k ${socket} -c listen_addresses='' -c fsync=on`,
      "-w",
      "start",
    );
    started = true;
    let owner = createPool({ host: socket, user: "TEST_owner", database: "postgres", max: 5 });
    await owner.query("CREATE ROLE test_runtime LOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT");
    return {
      root,
      owner,
      /** Direct PostgreSQL pool for independent TEST cohorts; Manifest IO uses MikroORM. */
      createDirectPool: () =>
        createPool({ host: socket, user: "test_runtime", database: "postgres", max: 5 }),
      createRuntimeOrm,
      async restart() {
        await close();
        control("-l", join(root, "postgres.log"), "-m", "fast", "-w", "restart");
        owner = createPool({ host: socket, user: "TEST_owner", database: "postgres" });
        return { owner };
      },
      async stop() {
        try {
          await close();
        } finally {
          // Never remove the only data-directory custody if pg_ctl cannot stop it.
          if (started) {
            control("-m", "fast", "-w", "stop");
            started = false;
          }
          await rm(root, { recursive: true, force: true });
        }
      },
    };
  } catch (error) {
    try {
      await close();
    } catch {
      // Preserve the setup failure while still attempting server teardown.
    }
    if (started) {
      control("-m", "fast", "-w", "stop");
    }
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
