import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { loadConfig } from '../config/providers.js';
import { ExperienceVault } from '../storage/vault.js';
import { recordMcpUsage } from './installer.js';

export async function startMcpServer(vaultDirOverride?: string): Promise<void> {
  const config = loadConfig();
  const vault = new ExperienceVault(vaultDirOverride || config.vaultDir);

  const server = new Server(
    {
      name: 'mindpack',
      version: '0.1.0',
    },
    {
      capabilities: {
        tools: {},
      },
    },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'search_experiences',
        description:
          'Search the user local MindPack experience vault for past troubleshooting cases, architecture decisions, playbooks, and reusable skills.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Error message, technology keyword, or problem description' },
            type: {
              type: 'string',
              enum: ['troubleshooting', 'decision', 'playbook', 'workflow'],
              description: 'Optional filter by experience type',
            },
            limit: { type: 'number', description: 'Max results (default 8)' },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_experience_detail',
        description:
          'Read the full Experience Card (Markdown), reusable Agent Skill, and human correction pairs for a specific unit_id.',
        inputSchema: {
          type: 'object',
          properties: {
            unit_id: { type: 'string', description: 'The unit_id returned by search_experiences' },
          },
          required: ['unit_id'],
        },
      },
      {
        name: 'list_skills',
        description: 'List all distilled reusable Agent Skills in the local MindPack vault.',
        inputSchema: {
          type: 'object',
          properties: {
            only_approved: { type: 'boolean', description: 'Only return user-approved units (default false)' },
          },
        },
      },
      {
        name: 'get_correction_rules',
        description:
          'Retrieve high-value human correction pairs (mistakes AI previously made and how the user corrected them) matching a topic.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Optional topic or technology filter' },
            limit: { type: 'number', description: 'Max correction pairs to return (default 10)' },
          },
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const params = (args ?? {}) as Record<string, unknown>;

    if (name === 'search_experiences') {
      const query = String(params.query ?? '');
      const type = typeof params.type === 'string' ? params.type : undefined;
      const limit = typeof params.limit === 'number' ? params.limit : 8;
      const hits = vault.search(query, { type, limit });
      recordMcpUsage({
        tool: 'search_experiences',
        query,
        matchedCount: hits.length,
        topTitle: hits[0]?.unit.title,
      });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              hits.map((h) => ({
                unit_id: h.unit.unit_id,
                type: h.unit.type,
                title: h.unit.title,
                score: h.score,
                tags: h.unit.public_preview.tags,
                verified: h.unit.quality.verified,
                correction_pairs_count: h.unit.public_preview.correction_pairs_count,
                summary: h.snippet,
              })),
              null,
              2,
            ),
          },
        ],
      };
    }

    if (name === 'get_experience_detail') {
      const unitId = String(params.unit_id ?? '');
      const bundle = vault.getUnitBundle(unitId);
      if (!bundle) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Unit not found: ${unitId}` }],
        };
      }
      const text = [
        `# Experience Card (${unitId})`,
        bundle.experienceMarkdown,
        '\n---\n# Reusable Agent Skill\n',
        bundle.skillMarkdown,
        '\n---\n# Human Correction Pairs\n',
        JSON.stringify(bundle.trajectory.correction_pairs, null, 2),
      ].join('\n');
      recordMcpUsage({
        tool: 'get_experience_detail',
        query: unitId,
        matchedCount: 1,
        topTitle: bundle.metadata.title,
      });
      return { content: [{ type: 'text', text }] };
    }

    if (name === 'list_skills') {
      const onlyApproved = Boolean(params.only_approved);
      const units = vault.listUnits().filter((u) => !onlyApproved || u.review_status === 'approved');
      recordMcpUsage({
        tool: 'list_skills',
        query: onlyApproved ? 'approved' : 'all',
        matchedCount: units.length,
        topTitle: units[0]?.title,
      });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              units.map((u) => ({
                unit_id: u.unit_id,
                title: u.title,
                tags: u.public_preview.tags,
                review_status: u.review_status,
                summary: u.public_preview.summary,
              })),
              null,
              2,
            ),
          },
        ],
      };
    }

    if (name === 'get_correction_rules') {
      const query = String(params.query ?? '');
      const limit = typeof params.limit === 'number' ? params.limit : 10;
      const units = query ? vault.search(query, { limit: 20 }).map((h) => h.unit) : vault.listUnits();
      const pairs: Array<Record<string, unknown>> = [];
      for (const u of units) {
        const bundle = vault.getUnitBundle(u.unit_id);
        if (!bundle) continue;
        for (const p of bundle.trajectory.correction_pairs) {
          pairs.push({
            unit_id: u.unit_id,
            title: u.title,
            category: p.category,
            avoid: p.rejected_action.summary,
            human_critique: p.human_intervention.critique,
            do_instead: p.chosen_action.summary,
            value_score: p.value_score,
          });
          if (pairs.length >= limit) break;
        }
        if (pairs.length >= limit) break;
      }
      recordMcpUsage({
        tool: 'get_correction_rules',
        query: query || '*',
        matchedCount: pairs.length,
        topTitle: pairs[0]?.title ? String(pairs[0].title) : undefined,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(pairs, null, 2) }],
      };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
