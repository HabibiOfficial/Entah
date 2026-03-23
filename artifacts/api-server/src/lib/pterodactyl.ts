import { logger } from "./logger";
import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const PTERODACTYL_API_KEY = process.env.PTERODACTYL_API_KEY!;

async function getSetting(key: string): Promise<string | null> {
  try {
    const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, key)).limit(1);
    return row?.value ?? null;
  } catch {
    return null;
  }
}

async function getPterodactylUrl(): Promise<string> {
  const fromDb = await getSetting("pterodactyl_url");
  return (fromDb || process.env.PTERODACTYL_URL || "").replace(/\/$/, "");
}

export async function getDefaultEggId(): Promise<number> {
  const fromDb = await getSetting("default_egg_id");
  return fromDb ? parseInt(fromDb) : 15;
}

export async function getDefaultNodeId(): Promise<number> {
  const fromDb = await getSetting("default_node_id");
  return fromDb ? parseInt(fromDb) : 2;
}

async function pterodactylRequest(path: string, options: RequestInit = {}) {
  const baseUrl = await getPterodactylUrl();
  const url = `${baseUrl}/api/application${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${PTERODACTYL_API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error({ status: response.status, url, body: text }, "Pterodactyl API error");
    throw new Error(`Pterodactyl API error: ${response.status} - ${text}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function generatePassword(length = 14): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "@#$!";
  const all = upper + lower + digits + special;
  let pwd = upper[Math.floor(Math.random() * upper.length)]
    + lower[Math.floor(Math.random() * lower.length)]
    + digits[Math.floor(Math.random() * digits.length)]
    + special[Math.floor(Math.random() * special.length)];
  for (let i = pwd.length; i < length; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }
  return pwd.split("").sort(() => Math.random() - 0.5).join("");
}

export async function listNodes() {
  const data = await pterodactylRequest("/nodes");
  return (data.data || []).map((n: any) => ({
    id: n.attributes.id,
    name: n.attributes.name,
    fqdn: n.attributes.fqdn,
    memoryTotal: n.attributes.memory,
    diskTotal: n.attributes.disk,
  }));
}

export async function listNests() {
  const data = await pterodactylRequest("/nests");
  return data.data || [];
}

export async function listEggs(nestId: number) {
  const data = await pterodactylRequest(`/nests/${nestId}/eggs`);
  return (data.data || []).map((e: any) => ({
    id: e.attributes.id,
    name: e.attributes.name,
    nestId,
  }));
}

export async function listAllEggs() {
  const nests = await listNests();
  const eggs: any[] = [];
  for (const nest of nests) {
    const nestEggs = await listEggs(nest.attributes.id);
    eggs.push(...nestEggs);
  }
  return eggs;
}

/** Find which nest an egg belongs to, then fetch full egg data with variables */
async function getEggWithVariables(eggId: number) {
  const nests = await listNests();
  for (const nest of nests) {
    const nestId = nest.attributes.id;
    try {
      const data = await pterodactylRequest(`/nests/${nestId}/eggs/${eggId}?include=variables`);
      if (data?.attributes) {
        return { egg: data.attributes, nestId };
      }
    } catch {
      // Egg not in this nest, try next
    }
  }
  throw new Error(`Egg dengan ID ${eggId} tidak ditemukan di panel Pterodactyl`);
}

/** Get the first available (unassigned) allocation from a node */
async function getNodeAllocation(nodeId: number): Promise<number> {
  const data = await pterodactylRequest(`/nodes/${nodeId}/allocations`);
  const allocations = data.data || [];
  const free = allocations.find((a: any) => !a.attributes.assigned);
  if (!free) {
    throw new Error(`Tidak ada alokasi port tersedia di node ${nodeId}. Tambahkan allocation di panel Pterodactyl.`);
  }
  return free.attributes.id;
}

export async function listUsers() {
  const data = await pterodactylRequest("/users");
  return data.data || [];
}

export async function createUser(email: string, username: string, firstName: string, lastName: string, password: string) {
  const data = await pterodactylRequest("/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      username,
      first_name: firstName,
      last_name: lastName,
      password,
    }),
  });
  return data.attributes;
}

export async function updateUserPassword(userId: number, password: string) {
  const data = await pterodactylRequest(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ password }),
  });
  return data.attributes;
}

/** Get or create a user; always generates a new password and updates it */
export async function getOrCreateUser(email: string, customerName: string): Promise<{ user: any; password: string }> {
  const password = generatePassword();
  const users = await listUsers();
  const existing = users.find((u: any) => u.attributes.email === email);

  if (existing) {
    await updateUserPassword(existing.attributes.id, password);
    return { user: existing.attributes, password };
  }

  const nameParts = customerName.split(" ");
  const firstName = nameParts[0] || customerName;
  const lastName = nameParts.slice(1).join(" ") || "User";
  const username = email.split("@")[0].replace(/[^a-z0-9_\-]/gi, "_").toLowerCase();

  const user = await createUser(email, username, firstName, lastName, password);
  return { user, password };
}

export async function createServer(params: {
  name: string;
  userId: number;
  eggId: number;
  nodeId: number;
  ramMb: number;
  diskMb: number;
  cpuPercent: number;
  isUnlimited: boolean;
}) {
  const memory = params.isUnlimited ? 0 : params.ramMb;
  const disk = params.diskMb;
  const cpu = params.cpuPercent;

  const { egg } = await getEggWithVariables(params.eggId);

  const dockerImage = egg.docker_image;
  const startup = egg.startup;

  const envVariables: Record<string, string> = {};
  for (const v of egg.relationships?.variables?.data || []) {
    envVariables[v.attributes.env_variable] = v.attributes.default_value ?? "";
  }

  const allocationId = await getNodeAllocation(params.nodeId);

  const serverPayload: Record<string, any> = {
    name: params.name,
    user: params.userId,
    egg: params.eggId,
    docker_image: dockerImage,
    startup,
    environment: envVariables,
    limits: {
      memory,
      swap: 0,
      disk,
      io: 500,
      cpu,
    },
    feature_limits: {
      databases: 1,
      allocations: 1,
      backups: 1,
    },
    allocation: {
      default: allocationId,
    },
  };

  const data = await pterodactylRequest("/servers", {
    method: "POST",
    body: JSON.stringify(serverPayload),
  });

  return data?.attributes;
}
