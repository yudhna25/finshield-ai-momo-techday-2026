import type { EntityGraphEdge, EntityGraphNode, EntityGraphPayload, ScamAlertRecord } from '@/shared/types';

interface Entity {
  key: string;
  type: 'MULE_ACCOUNT' | 'PHISHING_DOMAIN' | 'DEVICE_FP';
  label: string;
  relation: EntityGraphEdge['relation'];
}

function entitiesOf(alert: ScamAlertRecord): Entity[] {
  const entities: Entity[] = [];
  const account = alert.recipientAccountHash?.trim().toLowerCase();
  if (account) {
    const mask = alert.maskedAccount ?? '';
    entities.push({
      key: 'account:' + account, type: 'MULE_ACCOUNT', relation: 'TRANSFERRED_TO',
      label: /^(?:\*+|•+)\d{1,4}$/.test(mask) ? 'Tài khoản ' + mask : 'Tài khoản đã ẩn',
    });
  }
  const domain = alert.domainNormalized?.trim().toLowerCase().replace(/\.$/, '');
  if (domain && /^(?:[a-z0-9-]+\.)+[a-z0-9-]+$/.test(domain)) {
    entities.push({ key: 'domain:' + domain, type: 'PHISHING_DOMAIN', relation: 'LINKED_CAMPAIGN', label: domain });
  }
  const device = alert.deviceHash?.trim().toLowerCase();
  if (device) {
    entities.push({ key: 'device:' + device, type: 'DEVICE_FP', relation: 'SHARED_DEVICE', label: 'Thiết bị đã ẩn' });
  }
  return entities;
}

/** Two alerts are one hop apart when they share an account, domain or device. */
export function buildMuleEntityGraph(targetAlert: ScamAlertRecord, recentAlerts: ScamAlertRecord[]) {
  const records = new Map(recentAlerts.map(alert => [alert.id, alert]));
  records.set(targetAlert.id, targetAlert);
  const entities = new Map<string, Entity[]>();
  const byEntity = new Map<string, string[]>();
  for (const alert of records.values()) {
    const items = entitiesOf(alert);
    entities.set(alert.id, items);
    for (const { key } of items) {
      const ids = byEntity.get(key);
      if (ids) ids.push(alert.id);
      else byEntity.set(key, [alert.id]);
    }
  }

  const cluster = new Set([targetAlert.id]);
  let frontier = [targetAlert.id];
  for (let hop = 0; hop < 2 && frontier.length; hop++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const { key } of entities.get(id)!) {
        for (const neighbor of byEntity.get(key) ?? []) {
          if (cluster.has(neighbor)) continue;
          cluster.add(neighbor);
          next.push(neighbor);
        }
        byEntity.delete(key); // All alerts with this key have now been visited.
      }
    }
    frontier = next;
  }

  const graph: EntityGraphPayload = { caseId: 'case-' + targetAlert.id, nodes: [], edges: [] };
  const entityNodes = new Map<string, EntityGraphNode>();
  const recentAccounts = new Map<string, { count: number; maxAge: number }>();
  const now = Date.now();
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;
  let totalExposedVnd = 0;
  let sequence = 0;
  for (const id of cluster) {
    const alert = records.get(id)!;
    const source = 'alert:' + id;
    graph.nodes.push({ id: source, type: 'VICTIM_SIM', label: 'Cảnh báo #' + (++sequence), riskScore: alert.riskScore });
    totalExposedVnd += alert.amountVnd ?? 0;
    const timestamp = Date.parse(alert.createdAt);
    for (const entity of entities.get(id)!) {
      let node = entityNodes.get(entity.key);
      if (!node) {
        node = { id: 'entity:' + entityNodes.size, type: entity.type, label: entity.label, riskScore: alert.riskScore };
        entityNodes.set(entity.key, node);
        graph.nodes.push(node);
      }
      node.riskScore = Math.max(node.riskScore, alert.riskScore);
      const edge: EntityGraphEdge = { source, target: node.id, relation: entity.relation };
      if (entity.type === 'MULE_ACCOUNT') {
        edge.amountVnd = alert.amountVnd;
        if (timestamp >= weekStart && timestamp <= now) {
          const stats = recentAccounts.get(entity.key) ?? { count: 0, maxAge: 0 };
          stats.count++;
          stats.maxAge = Math.max(stats.maxAge, alert.accountAgeDays ?? 0);
          recentAccounts.set(entity.key, stats);
        }
      }
      graph.edges.push(edge);
    }
  }
  const dormantMuleDetected = [...recentAccounts.values()].some(({ count, maxAge }) => count >= 2 && maxAge >= 90);
  return { graph, linkedAlertIds: [...cluster].filter(id => id !== targetAlert.id), totalExposedVnd, dormantMuleDetected };
}
