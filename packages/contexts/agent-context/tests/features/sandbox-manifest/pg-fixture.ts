import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { MikroORM, PostgreSqlDriver } from "@mikro-orm/postgresql";
import { Pool, type PoolConfig } from "pg";

type MikroOrmPoolConfig = PoolConfig & {
  onPoolCreated?: (pool: Pool) => unknown;
};
type MikroOrmDebugNamespace = "query" | "query-params" | "schema" | "discovery" | "info" | "deprecated" | "slow-query";
type MikroOrmDebug = boolean | MikroOrmDebugNamespace[];

export async function ownedPostgres() {
  // Resolve the built feature only when the real PostgreSQL fixture runs.
  // The literal require keeps source-only architecture fixtures independent of dist/.
  const require = createRequire(import.meta.url);
  const { sandboxManifestEntities } = require(
    "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js",
  ) as {
    readonly sandboxManifestEntities: NonNullable<Parameters<typeof MikroORM.init>[0]["entities"]>[number][];
  };
  const root = await mkdtemp(
    join(process.platform === "darwin" ? "/private/tmp" : tmpdir(), "TEST-co-pg-"),
  );
  const data = join(root, "data");
  const socket = join(root, "socket");
  await mkdir(socket, { mode: 0o700 });
  const bin = process.env.TEST_POSTGRES_BIN ?? "/opt/homebrew/bin";
  const connectionEnds = new Map<Pool, Set<Promise<null>>>();
  const orms = new Set<MikroORM>();
  const createPool = (options: PoolConfig) => {
    const pool = new Pool(options);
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
  const drain = async (pool: Pool) => {
    const ends = connectionEnds.get(pool);
    if (!ends) {
      throw new Error("TEST pool is not owned by this PostgreSQL fixture");
    }
    if (!pool.ended) {
      await pool.end();
    }
    // Pool.end() can resolve before its clients finish disconnecting.
    await Promise.all(ends);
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
        await orm.close(true);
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
  const createRuntimeOrm = async (driverOptions: MikroOrmPoolConfig = {}, debug: MikroOrmDebug = false) => {
    const orm = await MikroORM.init({
      driver: PostgreSqlDriver,
      entities: sandboxManifestEntities,
      dbName: "postgres",
      host: socket,
      user: "test_runtime",
      sessionContext: "transaction",
      implicitTransactions: true,
      pool: { max: 5 },
      driverOptions: driverOptions as PoolConfig,
      debug,
    });
    orms.add(orm);
    return orm;
  };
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
    let runtime = createPool({ host: socket, user: "test_runtime", database: "postgres", max: 5 });
    return {
      root,
      owner,
      runtime,
      createRuntimeOrm,
      async restart() {
        await closeOrms();
        await drain(runtime);
        await drain(owner);
        control("-l", join(root, "postgres.log"), "-m", "fast", "-w", "restart");
        owner = createPool({ host: socket, user: "TEST_owner", database: "postgres" });
        runtime = createPool({ host: socket, user: "test_runtime", database: "postgres" });
        return { owner, runtime };
      },
      async stop(pools: readonly Pool[]) {
        try {
          await closeOrms();
        } finally {
          try {
            await Promise.all(pools.map(drain));
          } finally {
            try {
              if (started) {
                control("-m", "fast", "-w", "stop");
              }
            } finally {
              started = false;
              await rm(root, { recursive: true, force: true });
            }
          }
        }
      },
    };
  } catch (error) {
    try {
      await closeOrms();
    } catch {
      // Continue releasing pools and the owned server after a failed ORM close.
    }
    try {
      await Promise.all([...connectionEnds.keys()].map(drain));
    } catch {
      // Preserve the setup failure while still attempting server teardown.
    }
    try {
      if (started) {
        control("-m", "fast", "-w", "stop");
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
    throw error;
  }
}
