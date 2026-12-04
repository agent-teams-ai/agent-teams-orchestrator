import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Pool, type PoolConfig } from "pg";
export async function ownedPostgres() {
  const root = await mkdtemp(
    join(process.platform === "darwin" ? "/private/tmp" : tmpdir(), "TEST-co-pg-"),
  );
  const data = join(root, "data");
  const socket = join(root, "socket");
  await mkdir(socket, { mode: 0o700 });
  const bin = process.env.TEST_POSTGRES_BIN ?? "/opt/homebrew/bin";
  const connectionEnds = new Map<Pool, Set<Promise<null>>>();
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
      async restart() {
        await drain(runtime);
        await drain(owner);
        control("-l", join(root, "postgres.log"), "-m", "fast", "-w", "restart");
        owner = createPool({ host: socket, user: "TEST_owner", database: "postgres" });
        runtime = createPool({ host: socket, user: "test_runtime", database: "postgres" });
        return { owner, runtime };
      },
      async stop(pools: readonly Pool[]) {
        await Promise.all(pools.map(drain));
        control("-m", "fast", "-w", "stop");
        started = false;
        await rm(root, { recursive: true, force: true });
      },
    };
  } catch (error) {
    await Promise.all([...connectionEnds.keys()].map(drain));
    if (started) {
      control("-m", "fast", "-w", "stop");
    }
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
