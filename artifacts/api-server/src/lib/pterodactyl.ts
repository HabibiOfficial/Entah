import { logger } from "./logger";

const PTERODACTYL_URL = process.env.PTERODACTYL_URL!;
const PTERODACTYL_API_KEY = process.env.PTERODACTYL_API_KEY!;

async function pterodactylRequest(path: string, options: RequestInit = {}) {
  const url = `${PTERODACTYL_URL}/api/application${path}`;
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

export async function listUsers() {
  const data = await pterodactylRequest("/users");
  return data.data || [];
}

export async function createUser(email: string, username: string, firstName: string, lastName: string) {
  const data = await pterodactylRequest("/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      username,
      first_name: firstName,
      last_name: lastName,
    }),
  });
  return data.attributes;
}

export async function getOrCreateUser(email: string, customerName: string) {
  const users = await listUsers();
  const existing = users.find((u: any) => u.attributes.email === email);
  if (existing) return existing.attributes;

  const nameParts = customerName.split(" ");
  const firstName = nameParts[0] || customerName;
  const lastName = nameParts.slice(1).join(" ") || "User";
  const username = email.split("@")[0].replace(/[^a-z0-9_\-]/gi, "_").toLowerCase();

  return createUser(email, username, firstName, lastName);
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

  const egg = await pterodactylRequest(`/eggs/${params.eggId}?include=variables`);
  const dockerImage = egg.attributes.docker_image;
  const startup = egg.attributes.startup;

  const envVariables: Record<string, string> = {};
  for (const v of egg.attributes.relationships?.variables?.data || []) {
    envVariables[v.attributes.env_variable] = v.attributes.default_value;
  }

  const data = await pterodactylRequest("/servers", {
    method: "POST",
    body: JSON.stringify({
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
        default: null,
      },
      deploy: {
        locations: [params.nodeId ? undefined : 1].filter(Boolean),
        dedicated_ip: false,
        port_range: [],
      },
      ...(params.nodeId
        ? {
            node_id: params.nodeId,
          }
        : {}),
    }),
  });

  return data?.attributes;
}
