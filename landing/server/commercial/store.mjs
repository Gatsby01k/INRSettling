import postgres from 'postgres';
import { canDiscussIntroduction, intakeNotice } from '../../public/commercial-model.js';
import { transitions } from './input.mjs';

let cached;
export function commercialStore(env = process.env) {
  const address = env.COMMERCIAL_DATABASE_URL;
  if (!address) return null;
  if (cached?.address === address) return cached.store;
  const url = new URL(address);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Invalid commercial database URL');
  const local = !env.VERCEL && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  url.searchParams.delete('sslmode');
  const sql = postgres(url.href, { ssl: local ? false : { rejectUnauthorized: true }, prepare: false,
    max: 3, connect_timeout: 4, idle_timeout: 15, connection: { statement_timeout: 5000 } });
  const store = createStore(sql);
  cached = { address, store };
  return store;
}

export function createStore(sql) {
  return {
    async ready() {
      await sql`select o.completed_count from commercial.opportunity o
        cross join commercial.session s cross join commercial.event e cross join commercial.rate_window r limit 0`;
    },
    async submit({ id, fingerprint, data, review, sourceKey }) {
      return sql.begin(async tx => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`inrsettle.commercial:${id}`}, 0))`;
        const [existing] = await tx`select fingerprint from commercial.opportunity where id = ${id}`;
        if (existing) return existing.fingerprint === fingerprint ? 'received' : 'conflict';
        const [rate] = await tx`insert into commercial.rate_window (bucket, source_key, count)
          values (floor(extract(epoch from now()) / 600), ${sourceKey}, 1)
          on conflict (bucket, source_key) do update set count = commercial.rate_window.count + 1
          where commercial.rate_window.count < 8 returning count`;
        if (!rate) return 'limited';
        await tx`insert into commercial.opportunity (id, fingerprint, payload, review, notice_version)
          values (${id}, ${fingerprint}, ${tx.json(data)}, ${review}, ${intakeNotice})`;
        await tx`insert into commercial.event (opportunity_id, actor, action, changes)
          values (${id}, 'public', 'received', ${tx.json({ notice: intakeNotice, introduction: data.introduction })})`;
        return 'received';
      });
    },
    async signIn(actor, digest) {
      await sql.begin(async tx => {
        await tx`delete from commercial.session where expires_at <= now()`;
        await tx`insert into commercial.session (actor, digest, expires_at) values (${actor}, ${digest}, now() + interval '8 hours')`;
      });
    },
    async session(digest, actor) {
      const [row] = await sql`select actor from commercial.session where digest = ${digest} and actor = ${actor} and expires_at > now()`;
      return row?.actor;
    },
    async signOut(digest) { await sql`delete from commercial.session where digest = ${digest}`; },
    async queue({ stage, audience, offset }) {
      const [totals, rows] = await Promise.all([
        sql`select stage, payload->>'audience' as audience, count(*)::int as count, sum(revenue_minor)::text as total, sum(completed_count)::text as completed
          from commercial.opportunity group by stage, payload->>'audience'`,
        sql`select id, payload->>'company' as company, payload->>'audience' as audience, payload->>'jurisdiction' as jurisdiction,
          payload->>'source' as source, review, stage, next_action, due_on::text, created_at
          from commercial.opportunity where (${stage}::text is null or stage = ${stage})
          and (${audience}::text is null or payload->>'audience' = ${audience})
          order by case when stage in ('active', 'declined') then 1 else 0 end, due_on asc nulls last,
          case stage when 'new' then 0 when 'reviewing' then 1 else 2 end, created_at desc, id limit 41 offset ${offset}`,
      ]);
      return { totals, rows };
    },
    async get(id) {
      const [row] = await sql`select *, due_on::text as due_on from commercial.opportunity where id = ${id}`;
      if (!row) return null;
      const events = await sql`select actor, action, changes, recorded_at from commercial.event
        where opportunity_id = ${id} order by id desc limit 30`;
      return { row, events };
    },
    async update(id, actor, change, introductionsEnabled) {
      return sql.begin(async tx => {
        const [row] = await tx`select * from commercial.opportunity where id = ${id} for update`;
        if (!row) return 'missing';
        if (row.version !== change.version) return 'stale';
        if (change.stage !== row.stage && !transitions[row.stage].includes(change.stage)) return 'invalid_transition';
        const introductionChanged = change.intro !== row.introduction;
        const financialChanged = String(change.revenueMinor) !== row.revenue_minor;
        const activityChanged = change.completed !== row.completed_count;
        const stageChanged = change.stage !== row.stage;
        if (row.introduction === 'withdrawn' && introductionChanged) return 'introduction_blocked';
        if (introductionChanged && ['considering', 'introduced'].includes(change.intro) &&
          (!row.payload.introduction || !canDiscussIntroduction(row.payload) ||
          (change.intro === 'introduced' && (!introductionsEnabled || !['qualified', 'accepted', 'active'].includes(change.stage))))) return 'introduction_blocked';
        if ((stageChanged && ['qualified', 'accepted', 'active'].includes(change.stage) || financialChanged || activityChanged ||
          introductionChanged && change.intro === 'introduced') && (!change.evidence || change.evidence === row.evidence)) return 'evidence_required';
        if (((financialChanged && change.revenueMinor > 0n) || (activityChanged && change.completed > 0)) && change.stage !== 'active') return 'activation_required';
        await tx`update commercial.opportunity set stage = ${change.stage}, integration = ${change.integration}, introduction = ${change.intro},
          next_action = ${change.next}, due_on = ${change.due}, evidence = ${change.evidence}, revenue_minor = ${String(change.revenueMinor)},
          completed_count = ${change.completed}, updated_at = now(), version = version + 1 where id = ${id}`;
        await tx`insert into commercial.event (opportunity_id, actor, action, changes) values (${id}, ${actor}, 'updated',
          ${tx.json({ stage: [row.stage, change.stage], integration: [row.integration, change.integration], introduction: [row.introduction, change.intro],
            revenueMinor: [row.revenue_minor, String(change.revenueMinor)], completed: [row.completed_count, change.completed], evidence: change.evidence !== row.evidence ? change.evidence : null })})`;
        return 'updated';
      });
    },
    async erase(id, version) {
      const rows = await sql`delete from commercial.opportunity where id = ${id} and version = ${version} returning id`;
      return Boolean(rows.length);
    },
    async housekeeping() {
      return sql.begin(async tx => {
        const purged = await tx`delete from commercial.opportunity where stage in ('new', 'declined') and updated_at < now() - interval '180 days'`;
        await tx`delete from commercial.session where expires_at <= now()`;
        await tx`delete from commercial.rate_window where bucket < floor(extract(epoch from now()) / 600) - 144`;
        return purged.count;
      });
    },
  };
}
