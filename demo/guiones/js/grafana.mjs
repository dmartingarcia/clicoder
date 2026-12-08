export default async (v) => {
  const url = process.env.GRAFANA_URL ?? 'http://host.docker.internal:3030';
  const r = await v.page.context().request.post(`${url}/login`, {
    data: { user: process.env.GRAFANA_USER ?? 'admin', password: process.env.GRAFANA_PASSWORD ?? 'changeme' },
  });
  if (!r.ok()) throw new Error(`Grafana: login ${r.status()}`);
};
